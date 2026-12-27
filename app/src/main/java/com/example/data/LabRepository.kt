package com.example.data

import android.content.Context
import com.example.data.local.ActivityLogEntity
import com.example.data.local.DoctorEntity
import com.example.data.local.LabDatabase
import com.example.data.local.LabOrderEntity
import com.example.data.local.LabSettingsEntity
import com.example.data.local.LicenseKeyEntity
import com.example.data.local.OrderResultEntity
import com.example.data.local.SeedDataProvider
import com.example.data.local.TestCatalogEntity
import com.example.data.local.TestParameterEntity
import com.example.data.local.UserEntity
import com.example.data.model.AuthUser
import com.example.data.model.AutoFlagger
import com.example.data.model.CategoryCount
import com.example.data.model.DashboardMetrics
import com.example.data.model.DiagnosticsInfo
import com.example.data.model.DoctorStat
import com.example.data.model.GlobalSearchResult
import com.example.data.model.LabSettingsModel
import com.example.data.model.LabSigner
import com.example.data.model.LicenseKeyDisplay
import com.example.data.model.LicenseStatus
import com.example.data.model.NotificationAlert
import com.example.data.model.PatientSummary
import com.example.data.model.SelectedTestDraft
import com.example.data.model.TestWithParams
import com.example.data.model.TopTestStat
import com.example.data.model.TrendPoint
import com.example.data.security.LabFormats
import com.example.data.security.SecurityUtils
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.map
import kotlinx.serialization.decodeFromString
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import kotlin.math.max
import kotlin.math.roundToInt

class LabRepository(
    private val context: Context,
    private val db: LabDatabase
) {
    private val json = Json { ignoreUnknownKeys = true }

    val settingsFlow: Flow<LabSettingsModel> = db.labSettingsDao().observeSettings().map { raw ->
        val entity = raw ?: LabSettingsEntity()
        val signers = runCatching { json.decodeFromString<List<LabSigner>>(entity.signersJson) }
            .getOrDefault(emptyList())
        LabSettingsModel(entity = entity, signers = signers)
    }

    val testsFlow: Flow<List<TestWithParams>> = combine(
        db.testCatalogDao().observeAllTests(),
        db.testCatalogDao().observeAllParameters()
    ) { tests, params ->
        val grouped = params.groupBy { it.testId }
        tests.map { t -> TestWithParams(test = t, parameters = grouped[t.id].orEmpty()) }
    }

    val doctorsFlow: Flow<List<DoctorEntity>> = db.doctorDao().observeAll()
    val ordersFlow: Flow<List<LabOrderEntity>> = db.labOrderDao().observeAllOrders()
    val resultsFlow: Flow<List<OrderResultEntity>> = db.labOrderDao().observeAllResults()
    val usersFlow: Flow<List<UserEntity>> = db.userDao().observeAll()
    val activitiesFlow: Flow<List<ActivityLogEntity>> = db.activityLogDao().observeRecent()

    val licenseKeysFlow: Flow<List<LicenseKeyDisplay>> = db.licenseKeyDao().observeAll().map { list ->
        list.map { item ->
            val expired = LabFormats.isTimestampExpired(item.expiresAt)
            val status = when {
                item.isActive == 0 -> "Disabled"
                expired -> "Expired"
                else -> "Active"
            }
            LicenseKeyDisplay(entity = item, status = status)
        }
    }

    val licenseStatusFlow: Flow<LicenseStatus> = combine(
        settingsFlow,
        licenseKeysFlow
    ) { settings, keys ->
        val activeKey = settings.entity.activeLicenseKey.trim()
        if (activeKey.isEmpty()) {
            LicenseStatus(
                activated = false,
                key = "",
                message = "Demo Mode — No key activated",
                totalKeys = keys.size
            )
        } else {
            val match = keys.firstOrNull { it.entity.licenseKey.equals(activeKey, ignoreCase = true) }
            when {
                match == null -> LicenseStatus(false, activeKey, "Saved key not found", keys.size)
                match.status == "Disabled" -> LicenseStatus(false, activeKey, "Key is disabled by Admin", keys.size)
                match.status == "Expired" -> LicenseStatus(false, activeKey, "Key expired on ${match.entity.expiresAt}", keys.size)
                else -> LicenseStatus(true, activeKey, "Active until ${match.entity.expiresAt.take(10)}", keys.size)
            }
        }
    }

    val doctorStatsFlow: Flow<List<DoctorStat>> = combine(
        doctorsFlow,
        ordersFlow
    ) { doctors, orders ->
        doctors.map { doc ->
            val docOrders = orders.filter { it.refBy.equals(doc.name, ignoreCase = true) }
            val billed = docOrders.sumOf { max(0.0, it.totalFee - it.discount) }
            val paid = docOrders.sumOf { max(0.0, it.paidAmount) }
            val comm = billed * (doc.commissionPct / 100.0)
            DoctorStat(
                doctor = doc,
                referralCount = docOrders.size,
                totalBilled = billed,
                totalPaid = paid,
                commissionEarned = comm
            )
        }
    }

    val patientsFlow: Flow<List<PatientSummary>> = ordersFlow.map { orders ->
        val grouped = orders.groupBy {
            "${it.patientName.trim().lowercase()}::${it.phone.trim()}"
        }
        grouped.values.map { list ->
            val sorted = list.sortedByDescending { it.id }
            val latest = sorted.first()
            val billed = sorted.sumOf { max(0.0, it.totalFee - it.discount) }
            val paid = sorted.sumOf { max(0.0, it.paidAmount) }
            PatientSummary(
                patientName = latest.patientName,
                phone = latest.phone.ifBlank { "-" },
                ageText = latest.ageText,
                gender = latest.gender,
                visits = sorted.size,
                lastVisit = latest.reportingDate.ifBlank { latest.collectionDate },
                latestLabNo = latest.labNo,
                latestOrderId = latest.id,
                refBy = latest.refBy.ifBlank { "Self" },
                totalBilled = billed,
                totalPaid = paid,
                pendingDue = max(0.0, billed - paid),
                orders = sorted
            )
        }.sortedByDescending { it.latestOrderId }
    }

    val notificationsFlow: Flow<List<NotificationAlert>> = combine(
        ordersFlow,
        resultsFlow
    ) { orders, results ->
        val alerts = mutableListOf<NotificationAlert>()
        val flaggedByOrder = results
            .filter { it.flag in setOf("HIGH", "LOW", "ABNORMAL") }
            .groupBy { it.orderId }

        flaggedByOrder.forEach { (orderId, rows) ->
            val order = orders.firstOrNull { it.id == orderId } ?: return@forEach
            alerts.add(
                NotificationAlert(
                    level = "critical",
                    targetScreen = "results",
                    orderId = orderId,
                    title = "Abnormal Flag · ${order.labNo}",
                    detail = "${order.patientName}: ${rows.size} parameter(s) flagged (${rows.joinToString { it.paramName }.take(48)})"
                )
            )
        }

        orders.filter { it.status == "Pending" }.take(20).forEach { order ->
            alerts.add(
                NotificationAlert(
                    level = "warning",
                    targetScreen = "results",
                    orderId = order.id,
                    title = "Pending Results · ${order.labNo}",
                    detail = "${order.patientName} · Ref: ${order.refBy.ifBlank { "Self" }}"
                )
            )
        }

        orders.filter {
            val due = max(0.0, it.totalFee - it.discount - it.paidAmount)
            due > 0.5
        }.take(20).forEach { order ->
            val due = max(0.0, order.totalFee - order.discount - order.paidAmount)
            alerts.add(
                NotificationAlert(
                    level = "info",
                    targetScreen = "patients",
                    orderId = order.id,
                    title = "Balance Due · ${order.labNo}",
                    detail = "${order.patientName} owes ${LabFormats.formatRs(due)}"
                )
            )
        }

        alerts
    }

    val dashboardMetricsFlow: Flow<DashboardMetrics> = combine(
        ordersFlow,
        resultsFlow,
        testsFlow,
        doctorStatsFlow,
        licenseKeysFlow,
        settingsFlow,
        activitiesFlow
    ) { args ->
        @Suppress("UNCHECKED_CAST")
        val orders = args[0] as List<LabOrderEntity>
        @Suppress("UNCHECKED_CAST")
        val results = args[1] as List<OrderResultEntity>
        @Suppress("UNCHECKED_CAST")
        val tests = args[2] as List<TestWithParams>
        @Suppress("UNCHECKED_CAST")
        val doctorStats = args[3] as List<DoctorStat>
        @Suppress("UNCHECKED_CAST")
        val keys = args[4] as List<LicenseKeyDisplay>
        val settings = args[5] as LabSettingsModel
        @Suppress("UNCHECKED_CAST")
        val activities = args[6] as List<ActivityLogEntity>

        val gross = orders.sumOf { it.totalFee }
        val discount = orders.sumOf { it.discount }
        val net = orders.sumOf { max(0.0, it.totalFee - it.discount) }
        val collected = orders.sumOf { max(0.0, it.paidAmount) }
        val due = max(0.0, net - collected)
        val completed = orders.count { it.status == "Completed" }
        val pending = orders.count { it.status != "Completed" }
        val deliveredPct = if (orders.isEmpty()) 0 else ((completed * 100.0) / orders.size).roundToInt()
        val abnormalFlags = results.count { it.flag in setOf("HIGH", "LOW", "ABNORMAL") }
        val uniquePatients = orders.map { "${it.patientName.trim().lowercase()}::${it.phone.trim()}" }.toSet().size
        val target = max(1.0, settings.entity.monthlyTarget)
        val targetPct = ((net / target) * 100.0).roundToInt().coerceIn(0, 100)

        // 10-day revenue trend + 3-point moving avg
        val byDate = orders.groupBy { it.reportingDate.ifBlank { it.collectionDate }.ifBlank { LabFormats.todayDdMmYyyy() } }
        val sortedDates = byDate.keys.sorted().takeLast(10)
        val rawTrend = sortedDates.map { date ->
            val dayOrders = byDate[date].orEmpty()
            Triple(
                date,
                dayOrders.sumOf { max(0.0, it.totalFee - it.discount) },
                Pair(dayOrders.sumOf { max(0.0, it.paidAmount) }, dayOrders.size)
            )
        }
        val trend = rawTrend.mapIndexed { idx, entry ->
            val start = max(0, idx - 2)
            val slice = rawTrend.subList(start, idx + 1)
            val ma = slice.sumOf { it.second } / slice.size
            TrendPoint(
                date = entry.first,
                net = entry.second,
                collected = entry.third.first,
                movingAvg = ma,
                orders = entry.third.second
            )
        }

        val testCatById = tests.associate { it.test.id to it.test.category }
        val testFeeById = tests.associate { it.test.id to it.test.fee }

        // Unique (orderId, testId) ordered panels
        val orderedTests = results.distinctBy { it.orderId to it.testId }
        val categoryBreakdown = orderedTests
            .groupBy { testCatById[it.testId] ?: "General" }
            .map { (cat, list) -> CategoryCount(cat, list.size) }
            .sortedByDescending { it.count }

        val topTests = orderedTests
            .groupBy { it.testName }
            .map { (name, list) ->
                val sample = list.first()
                TopTestStat(
                    testName = name,
                    orderCount = list.size,
                    category = testCatById[sample.testId] ?: "General",
                    fee = if (sample.testFee > 0) sample.testFee else (testFeeById[sample.testId] ?: 0.0)
                )
            }
            .sortedByDescending { it.orderCount }
            .take(5)

        val datesWithOrders = orders
            .map { it.reportingDate.ifBlank { it.collectionDate } }
            .filter { it.isNotBlank() }
            .groupingBy { it }
            .eachCount()

        DashboardMetrics(
            totalOrders = orders.size,
            uniquePatients = uniquePatients,
            completedOrders = completed,
            pendingOrders = pending,
            deliveredPct = deliveredPct,
            abnormalFlags = abnormalFlags,
            totalTestsCatalog = tests.size,
            totalDoctors = doctorStats.size,
            activeDoctors = doctorStats.count { it.doctor.status != "On Leave" },
            activeKeys = keys.count { it.status == "Active" },
            grossRevenue = gross,
            totalDiscount = discount,
            netBilling = net,
            totalCollected = collected,
            pendingDue = due,
            monthlyTarget = target,
            targetProgressPct = targetPct,
            revenueTrend = trend,
            categoryBreakdown = categoryBreakdown,
            topDoctors = doctorStats.sortedByDescending { it.totalBilled }.take(5),
            topTests = topTests,
            recentOrders = orders.take(10),
            activities = activities.take(12),
            datesWithOrders = datesWithOrders
        )
    }

    suspend fun initialize() {
        SeedDataProvider.ensureSeeded(db)
    }

    suspend fun logActivity(actionType: String, title: String, detail: String, actor: String) {
        db.activityLogDao().insert(
            ActivityLogEntity(
                actionType = actionType,
                title = title,
                detail = detail,
                actor = actor.ifBlank { "system" },
                createdAt = LabFormats.nowTimestamp()
            )
        )
    }

    // --- Authentication & Users ---

    suspend fun signIn(username: String, password: String): Result<AuthUser> {
        val clean = username.trim()
        if (clean.isEmpty() || password.isEmpty()) {
            return Result.failure(IllegalArgumentException("User ID and Password are required."))
        }
        val row = db.userDao().findByUsername(clean)
            ?: return Result.failure(IllegalArgumentException("Invalid User ID or Password."))
        if (!SecurityUtils.verifyPassword(password, row.passwordHash)) {
            return Result.failure(IllegalArgumentException("Invalid User ID or Password."))
        }
        if (row.isActive == 0) {
            return Result.failure(IllegalStateException("Account is awaiting Admin approval or disabled."))
        }
        logActivity("auth", "Signed In: ${row.username}", "Role: ${row.role}", row.username)
        return Result.success(
            AuthUser(
                id = row.id,
                username = row.username,
                fullName = row.fullName,
                role = row.role,
                mustChangePassword = row.mustChangePassword == 1
            )
        )
    }

    suspend fun registerOperator(fullName: String, username: String, password: String): Result<String> {
        val cleanName = fullName.trim()
        val cleanUser = username.trim().lowercase()
        if (cleanName.isEmpty() || cleanUser.isEmpty() || password.isEmpty()) {
            return Result.failure(IllegalArgumentException("Full Name, Username, and Password are required."))
        }
        if (!Regex("^[a-z0-9._-]{3,32}$").matches(cleanUser)) {
            return Result.failure(IllegalArgumentException("Username must be 3-32 characters (letters, numbers, dot, underscore, dash)."))
        }
        if (password.length < 6) {
            return Result.failure(IllegalArgumentException("Password must be at least 6 characters."))
        }
        if (db.userDao().findByUsername(cleanUser) != null) {
            return Result.failure(IllegalStateException("This username is already taken."))
        }
        db.userDao().insert(
            UserEntity(
                username = cleanUser,
                fullName = cleanName,
                passwordHash = SecurityUtils.hashPassword(password),
                role = "Operator",
                isActive = 0,
                mustChangePassword = 0,
                createdAt = LabFormats.nowTimestamp()
            )
        )
        logActivity("user", "Registration Pending: $cleanUser", "Awaiting Admin approval ($cleanName)", cleanUser)
        return Result.success("Account request submitted. An Administrator must approve it in Keys & Staff before sign-in.")
    }

    suspend fun createOrUpdateUser(username: String, fullName: String, password: String, role: String, actor: String): Result<Unit> {
        val cleanUser = username.trim().lowercase()
        val cleanName = fullName.trim()
        if (cleanUser.length < 3 || cleanName.isEmpty() || password.length < 6) {
            return Result.failure(IllegalArgumentException("Username (3+ chars), full name, and password (6+ chars) are required."))
        }
        val existing = db.userDao().findByUsername(cleanUser)
        if (existing != null) {
            db.userDao().update(
                existing.copy(
                    fullName = cleanName,
                    passwordHash = SecurityUtils.hashPassword(password),
                    role = role,
                    isActive = 1
                )
            )
        } else {
            db.userDao().insert(
                UserEntity(
                    username = cleanUser,
                    fullName = cleanName,
                    passwordHash = SecurityUtils.hashPassword(password),
                    role = role,
                    isActive = 1,
                    mustChangePassword = 0,
                    createdAt = LabFormats.nowTimestamp()
                )
            )
        }
        logActivity("user", "Staff Saved: $cleanUser", "Role: $role", actor)
        return Result.success(Unit)
    }

    suspend fun setUserActive(userId: Long, active: Boolean, actor: String) {
        db.userDao().setActive(userId, if (active) 1 else 0)
        val user = db.userDao().findById(userId)
        if (user != null) {
            logActivity("user", if (active) "Approved/Enabled: ${user.username}" else "Disabled: ${user.username}", user.fullName, actor)
        }
    }

    suspend fun deleteUser(userId: Long, actor: String): Result<Unit> {
        val user = db.userDao().findById(userId) ?: return Result.failure(IllegalArgumentException("User not found."))
        if (user.username.equals("admin", ignoreCase = true)) {
            return Result.failure(IllegalStateException("Primary admin account cannot be deleted."))
        }
        db.userDao().deleteById(userId)
        logActivity("user", "Deleted Staff: ${user.username}", user.fullName, actor)
        return Result.success(Unit)
    }

    // --- Orders & Results ---

    suspend fun nextLabNo(): String {
        val maxId = (db.labOrderDao().maxOrderId() ?: 0L) + 1L
        val yy = LabFormats.currentYearTwoDigits()
        return "%02d/%s".format(maxId, yy)
    }

    suspend fun createOrder(
        labNo: String,
        patientName: String,
        ageText: String,
        gender: String,
        phone: String,
        refBy: String,
        specimen: String,
        collectionDate: String,
        reportingDate: String,
        selectedTests: List<SelectedTestDraft>,
        discount: Double,
        paidAmount: Double,
        actor: String
    ): Result<Long> {
        if (patientName.isBlank() || selectedTests.isEmpty()) {
            return Result.failure(IllegalArgumentException("Patient name and at least 1 selected test are required."))
        }
        val gross = selectedTests.sumOf { max(0.0, it.fee) }
        val disc = max(0.0, discount)
        val paid = max(0.0, paidAmount)
        val finalLabNo = labNo.ifBlank { nextLabNo() }
        val now = LabFormats.nowTimestamp()

        val orderId = db.labOrderDao().insertOrder(
            LabOrderEntity(
                labNo = finalLabNo,
                patientName = patientName.trim(),
                ageText = ageText.trim().ifBlank { "-" },
                gender = gender,
                phone = phone.trim(),
                refBy = refBy.trim().ifBlank { "Self" },
                specimen = specimen.ifBlank { "Blood" },
                collectionDate = collectionDate.ifBlank { LabFormats.todayDdMmYyyy() },
                reportingDate = reportingDate.ifBlank { LabFormats.todayDdMmYyyy() },
                totalFee = gross,
                discount = disc,
                paidAmount = paid,
                status = "Pending",
                createdBy = actor,
                createdAt = now
            )
        )

        val resultRows = mutableListOf<OrderResultEntity>()
        selectedTests.forEach { st ->
            val params = db.testCatalogDao().getParametersForTest(st.testId)
            if (params.isEmpty()) {
                resultRows.add(
                    OrderResultEntity(
                        orderId = orderId,
                        testId = st.testId,
                        testName = st.testName,
                        testFee = st.fee,
                        paramName = st.testName,
                        sortOrder = 1
                    )
                )
            } else {
                params.forEachIndexed { idx, p ->
                    resultRows.add(
                        OrderResultEntity(
                            orderId = orderId,
                            testId = st.testId,
                            testName = st.testName,
                            testFee = st.fee,
                            paramName = p.paramName,
                            unit = p.unit,
                            normalRange = p.normalRange,
                            minVal = p.minVal,
                            maxVal = p.maxVal,
                            sortOrder = idx + 1
                        )
                    )
                }
            }
        }
        db.labOrderDao().insertResults(resultRows)
        logActivity(
            "booking",
            "Booked $finalLabNo — ${patientName.trim()}",
            "${selectedTests.size} test(s) · Net ${LabFormats.formatRs(max(0.0, gross - disc))}",
            actor
        )
        return Result.success(orderId)
    }

    suspend fun getOrderById(orderId: Long): LabOrderEntity? = db.labOrderDao().findOrderById(orderId)
    suspend fun getResultsForOrder(orderId: Long): List<OrderResultEntity> = db.labOrderDao().getResultsForOrder(orderId)

    suspend fun saveOrderResults(
        orderId: Long,
        rows: List<OrderResultEntity>,
        targetStatus: String,
        actor: String
    ) {
        rows.forEach { row ->
            db.labOrderDao().updateResultValue(row.id, row.resultValue.trim(), row.flag)
        }
        db.labOrderDao().updateOrderStatus(orderId, targetStatus)
        val order = db.labOrderDao().findOrderById(orderId)
        val flaggedCount = rows.count { it.flag in setOf("HIGH", "LOW", "ABNORMAL") }
        if (order != null) {
            logActivity(
                "result",
                "${if (targetStatus == "Completed") "Completed" else "Draft Saved"} · ${order.labNo}",
                "${order.patientName} · $flaggedCount flag(s)",
                actor
            )
        }
    }

    suspend fun recordPayment(orderId: Long, addPaid: Double, newDiscount: Double?, actor: String): Result<Unit> {
        val order = db.labOrderDao().findOrderById(orderId)
            ?: return Result.failure(IllegalArgumentException("Order not found."))
        val updatedDisc = newDiscount?.coerceAtLeast(0.0) ?: order.discount
        val updatedPaid = (order.paidAmount + max(0.0, addPaid)).coerceAtLeast(0.0)
        db.labOrderDao().updateOrder(order.copy(discount = updatedDisc, paidAmount = updatedPaid))
        logActivity(
            "payment",
            "Payment Received · ${order.labNo}",
            "${order.patientName} +${LabFormats.formatRs(addPaid)}",
            actor
        )
        return Result.success(Unit)
    }

    suspend fun deleteOrder(orderId: Long, actor: String) {
        val order = db.labOrderDao().findOrderById(orderId)
        db.labOrderDao().deleteOrderById(orderId)
        if (order != null) {
            logActivity("order", "Deleted Order · ${order.labNo}", order.patientName, actor)
        }
    }

    // --- Test Catalog ---

    suspend fun saveTest(
        id: Long?,
        code: String,
        name: String,
        category: String,
        fee: Double,
        defaultNote: String,
        parameters: List<TestParameterEntity>,
        actor: String
    ): Result<Long> {
        val cleanCode = code.trim().uppercase()
        val cleanName = name.trim()
        if (cleanCode.isEmpty() || cleanName.isEmpty()) {
            return Result.failure(IllegalArgumentException("Test Code and Test Name are required."))
        }
        val testId = runCatching {
            if (id != null && id > 0L) {
                db.testCatalogDao().updateTest(
                    TestCatalogEntity(
                        id = id,
                        testCode = cleanCode,
                        testName = cleanName,
                        category = category.trim().ifBlank { "General" },
                        fee = max(0.0, fee),
                        defaultNote = defaultNote.trim()
                    )
                )
                id
            } else {
                db.testCatalogDao().insertTest(
                    TestCatalogEntity(
                        testCode = cleanCode,
                        testName = cleanName,
                        category = category.trim().ifBlank { "General" },
                        fee = max(0.0, fee),
                        defaultNote = defaultNote.trim()
                    )
                )
            }
        }.getOrElse {
            return Result.failure(IllegalStateException("Test code '$cleanCode' already exists."))
        }

        db.testCatalogDao().deleteParametersForTest(testId)
        if (parameters.isNotEmpty()) {
            db.testCatalogDao().insertParameters(
                parameters.mapIndexed { idx, p ->
                    p.copy(id = 0, testId = testId, sortOrder = idx + 1)
                }
            )
        }
        logActivity("catalog", "Saved Test: $cleanCode", "$cleanName (${parameters.size} params)", actor)
        return Result.success(testId)
    }

    suspend fun deleteTest(id: Long, actor: String) {
        db.testCatalogDao().deleteTestById(id)
        logActivity("catalog", "Deleted Test #$id", "Removed from catalog", actor)
    }

    // --- Doctors CRM ---

    suspend fun saveDoctor(doctor: DoctorEntity, actor: String): Result<Long> {
        val cleanName = doctor.name.trim()
        if (cleanName.isEmpty()) {
            return Result.failure(IllegalArgumentException("Doctor name is required."))
        }
        return runCatching {
            val savedId = if (doctor.id > 0L) {
                val existing = db.doctorDao().findById(doctor.id)
                db.doctorDao().update(doctor.copy(name = cleanName))
                if (existing != null && existing.name != cleanName) {
                    db.labOrderDao().renameDoctorReference(existing.name, cleanName)
                }
                doctor.id
            } else {
                db.doctorDao().insert(doctor.copy(name = cleanName, createdAt = LabFormats.nowTimestamp()))
            }
            logActivity("doctor", "Saved Doctor: $cleanName", doctor.specialty.ifBlank { doctor.clinicName }, actor)
            savedId
        }.recoverCatching {
            throw IllegalStateException("Doctor '$cleanName' already exists.")
        }
    }

    suspend fun deleteDoctor(id: Long, actor: String): Result<Unit> {
        val doc = db.doctorDao().findById(id) ?: return Result.failure(IllegalArgumentException("Doctor not found."))
        if (doc.name.equals("Self", ignoreCase = true)) {
            return Result.failure(IllegalStateException("The 'Self' walk-in referral cannot be deleted."))
        }
        db.doctorDao().deleteById(id)
        logActivity("doctor", "Deleted Doctor: ${doc.name}", doc.clinicName, actor)
        return Result.success(Unit)
    }

    // --- Settings & Diagnostics ---

    suspend fun saveSettings(entity: LabSettingsEntity, signers: List<LabSigner>, actor: String) {
        val jsonSigners = json.encodeToString(signers.take(3))
        db.labSettingsDao().upsert(entity.copy(id = 1, signersJson = jsonSigners))
        logActivity("settings", "Updated Lab Settings", entity.labName, actor)
    }

    suspend fun setSoundEnabled(enabled: Boolean) {
        db.labSettingsDao().setSoundEnabled(if (enabled) 1 else 0)
    }

    suspend fun setVisualEffects(mode: String) {
        db.labSettingsDao().setVisualEffects(mode)
    }

    suspend fun getDiagnostics(): DiagnosticsInfo {
        val dbFile = context.getDatabasePath(LabDatabase.DB_NAME)
        val sizeKb = if (dbFile.exists()) max(1L, dbFile.length() / 1024L) else 0L
        val counts = linkedMapOf(
            "Orders" to db.labOrderDao().countOrders(),
            "Result Rows" to db.labOrderDao().countResults(),
            "Tests" to db.testCatalogDao().count(),
            "Parameters" to db.testCatalogDao().countParameters(),
            "Doctors" to db.doctorDao().count(),
            "Users" to db.userDao().count(),
            "License Keys" to db.licenseKeyDao().count(),
            "Activity Logs" to db.activityLogDao().count()
        )
        return DiagnosticsInfo(dbName = LabDatabase.DB_NAME, dbSizeKb = sizeKb, counts = counts)
    }

    // --- License Keys ---

    suspend fun generateLicenseKey(days: Int, hours: Int, label: String, actor: String): Result<LicenseKeyEntity> {
        val totalHours = max(0, days) * 24 + max(0, hours)
        if (totalHours <= 0) {
            return Result.failure(IllegalArgumentException("Validity must be at least 1 hour or 1 day."))
        }
        val key = SecurityUtils.generateLicenseKey(max(0, days), max(0, hours))
        val expiresAt = LabFormats.addTimeTimestamp(max(0, days), max(0, hours))
        val now = LabFormats.nowTimestamp()
        val id = db.licenseKeyDao().insert(
            LicenseKeyEntity(
                licenseKey = key,
                label = label.trim().ifBlank { "Terminal License" },
                daysValid = max(0, days),
                expiresAt = expiresAt,
                isActive = 1,
                createdBy = actor,
                createdAt = now
            )
        )
        logActivity("license", "Issued Key: $key", "Expires $expiresAt", actor)
        return Result.success(
            LicenseKeyEntity(id = id, licenseKey = key, label = label.trim(), daysValid = max(0, days), expiresAt = expiresAt, isActive = 1, createdBy = actor, createdAt = now)
        )
    }

    suspend fun validateLicenseKey(key: String): Pair<Boolean, String> {
        val clean = key.trim().uppercase()
        if (clean.isEmpty()) return false to "Please enter a license key."
        val record = db.licenseKeyDao().findByKey(clean) ?: return false to "License key not found."
        if (record.isActive == 0) return false to "This license key has been disabled by Admin."
        if (LabFormats.isTimestampExpired(record.expiresAt)) return false to "This license key expired on ${record.expiresAt}."
        return true to "Valid license key · Expires ${record.expiresAt}"
    }

    suspend fun activateLicenseKey(key: String, actor: String): Result<String> {
        val (ok, msg) = validateLicenseKey(key)
        if (!ok) return Result.failure(IllegalArgumentException(msg))
        val clean = key.trim().uppercase()
        db.labSettingsDao().setActiveLicenseKey(clean)
        logActivity("license", "Activated Key: $clean", msg, actor)
        return Result.success("Terminal activated successfully! $msg")
    }

    suspend fun deactivateLicense(actor: String) {
        db.labSettingsDao().setActiveLicenseKey("")
        logActivity("license", "Deactivated License", "Switched to Demo Mode", actor)
    }

    suspend fun toggleLicenseKey(id: Long, active: Boolean) {
        db.licenseKeyDao().setActive(id, if (active) 1 else 0)
    }

    suspend fun deleteLicenseKey(id: Long) {
        db.licenseKeyDao().deleteById(id)
    }

    // --- Global Search ---

    fun searchGlobal(
        query: String,
        orders: List<LabOrderEntity>,
        doctors: List<DoctorEntity>,
        tests: List<TestWithParams>
    ): GlobalSearchResult {
        val q = query.trim().lowercase()
        if (q.isEmpty()) return GlobalSearchResult()
        return GlobalSearchResult(
            orders = orders.filter {
                "${it.labNo} ${it.patientName} ${it.phone} ${it.refBy}".lowercase().contains(q)
            }.take(8),
            doctors = doctors.filter {
                "${it.name} ${it.specialty} ${it.clinicName} ${it.phone}".lowercase().contains(q)
            }.take(6),
            tests = tests.map { it.test }.filter {
                "${it.testCode} ${it.testName} ${it.category}".lowercase().contains(q)
            }.take(8)
        )
    }
}
