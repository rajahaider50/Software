package com.example.ui

import android.app.Application
import android.content.Context
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.HomigoCareApp
import com.example.data.local.DoctorEntity
import com.example.data.local.LabOrderEntity
import com.example.data.local.LabSettingsEntity
import com.example.data.local.OrderResultEntity
import com.example.data.local.TestParameterEntity
import com.example.data.local.UserEntity
import com.example.data.model.AuthUser
import com.example.data.model.BookingPrefill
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
import com.example.util.PdfReportGenerator
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

enum class LabDestination(val label: String, val adminOnly: Boolean = false) {
    Dashboard("Dashboard"),
    Booking("Booking"),
    Results("Results"),
    Patients("Patients"),
    History("History"),
    Catalog("Test Catalog"),
    Doctors("Doctors CRM"),
    Settings("Lab Setup"),
    Access("Keys & Staff", adminOnly = true)
}

class MainViewModel(application: Application) : AndroidViewModel(application) {
    private val app = application as HomigoCareApp
    private val repo = app.repository
    val sound = app.soundManager

    private val _showIntro = MutableStateFlow(true)
    val showIntro: StateFlow<Boolean> = _showIntro.asStateFlow()

    private val _currentUser = MutableStateFlow<AuthUser?>(null)
    val currentUser: StateFlow<AuthUser?> = _currentUser.asStateFlow()

    private val _destination = MutableStateFlow(LabDestination.Dashboard)
    val destination: StateFlow<LabDestination> = _destination.asStateFlow()

    private val _activeOrderId = MutableStateFlow<Long?>(null)
    val activeOrderId: StateFlow<Long?> = _activeOrderId.asStateFlow()

    private val _bookingPrefill = MutableStateFlow<BookingPrefill?>(null)
    val bookingPrefill: StateFlow<BookingPrefill?> = _bookingPrefill.asStateFlow()

    private val _nextLabNo = MutableStateFlow("01/26")
    val nextLabNo: StateFlow<String> = _nextLabNo.asStateFlow()

    private val _authError = MutableStateFlow<String?>(null)
    val authError: StateFlow<String?> = _authError.asStateFlow()

    private val _authNotice = MutableStateFlow<String?>(null)
    val authNotice: StateFlow<String?> = _authNotice.asStateFlow()

    private val _diagnostics = MutableStateFlow(DiagnosticsInfo())
    val diagnostics: StateFlow<DiagnosticsInfo> = _diagnostics.asStateFlow()

    private val _toastMessage = MutableStateFlow<Pair<String, Boolean>?>(null)
    val toastMessage: StateFlow<Pair<String, Boolean>?> = _toastMessage.asStateFlow()

    val settings: StateFlow<LabSettingsModel> = repo.settingsFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), LabSettingsModel(LabSettingsEntity(), emptyList()))

    val tests: StateFlow<List<TestWithParams>> = repo.testsFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val doctors: StateFlow<List<DoctorEntity>> = repo.doctorsFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val doctorStats: StateFlow<List<DoctorStat>> = repo.doctorStatsFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val orders: StateFlow<List<LabOrderEntity>> = repo.ordersFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val patients: StateFlow<List<PatientSummary>> = repo.patientsFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val users: StateFlow<List<UserEntity>> = repo.usersFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val licenseKeys: StateFlow<List<LicenseKeyDisplay>> = repo.licenseKeysFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val licenseStatus: StateFlow<LicenseStatus> = repo.licenseStatusFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), LicenseStatus())

    val notifications: StateFlow<List<NotificationAlert>> = repo.notificationsFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val dashboardMetrics: StateFlow<DashboardMetrics> = repo.dashboardMetricsFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), DashboardMetrics())

    init {
        viewModelScope.launch {
            repo.initialize()
            refreshNextLabNo()
            refreshDiagnostics()
        }
        viewModelScope.launch {
            settings.collect { s ->
                sound.setEnabled(s.entity.soundEnabled != 0)
            }
        }
    }

    fun dismissIntro() {
        _showIntro.value = false
    }

    fun clearToast() {
        _toastMessage.value = null
    }

    private fun showFeedback(msg: String, isError: Boolean = false) {
        _toastMessage.value = msg to isError
        if (isError) sound.playError() else sound.playSuccess()
    }

    fun navigateTo(dest: LabDestination) {
        if (dest.adminOnly && _currentUser.value?.isAdmin != true) return
        sound.playClick()
        _destination.value = dest
        if (dest == LabDestination.Booking) {
            refreshNextLabNo()
        } else if (dest == LabDestination.Settings) {
            refreshDiagnostics()
        }
    }

    fun openOrderResults(orderId: Long) {
        sound.playClick()
        _activeOrderId.value = orderId
        _destination.value = LabDestination.Results
    }

    fun rebookPatient(prefill: BookingPrefill) {
        sound.playClick()
        _bookingPrefill.value = prefill
        refreshNextLabNo()
        _destination.value = LabDestination.Booking
    }

    fun clearBookingPrefill() {
        _bookingPrefill.value = null
    }

    fun refreshNextLabNo() {
        viewModelScope.launch {
            _nextLabNo.value = repo.nextLabNo()
        }
    }

    fun refreshDiagnostics() {
        viewModelScope.launch {
            _diagnostics.value = withContext(Dispatchers.IO) { repo.getDiagnostics() }
        }
    }

    // --- Auth ---

    fun signIn(username: String, password: String) {
        _authError.value = null
        _authNotice.value = null
        viewModelScope.launch {
            val res = repo.signIn(username, password)
            res.onSuccess { user ->
                sound.playSuccess()
                _currentUser.value = user
                _destination.value = LabDestination.Dashboard
                refreshNextLabNo()
            }.onFailure { err ->
                sound.playError()
                _authError.value = err.message ?: "Sign in failed"
            }
        }
    }

    fun registerOperator(fullName: String, username: String, password: String, onSubmitted: () -> Unit) {
        _authError.value = null
        _authNotice.value = null
        viewModelScope.launch {
            val res = repo.registerOperator(fullName, username, password)
            res.onSuccess { msg ->
                sound.playSuccess()
                _authNotice.value = msg
                onSubmitted()
            }.onFailure { err ->
                sound.playError()
                _authError.value = err.message ?: "Registration failed"
            }
        }
    }

    fun clearAuthMessages() {
        _authError.value = null
        _authNotice.value = null
    }

    fun signOut() {
        sound.playClick()
        _currentUser.value = null
        _activeOrderId.value = null
        _destination.value = LabDestination.Dashboard
    }

    // --- Booking ---

    fun bookOrder(
        context: Context,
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
        openResultsAfter: Boolean,
        shareReceiptAfter: Boolean,
        onBooked: () -> Unit
    ) {
        val actor = _currentUser.value?.username ?: "admin"
        viewModelScope.launch {
            val res = repo.createOrder(
                labNo, patientName, ageText, gender, phone, refBy, specimen,
                collectionDate, reportingDate, selectedTests, discount, paidAmount, actor
            )
            res.onSuccess { orderId ->
                showFeedback("Order $labNo booked cleanly.")
                _bookingPrefill.value = null
                refreshNextLabNo()
                onBooked()
                if (shareReceiptAfter) {
                    val order = repo.getOrderById(orderId)
                    if (order != null) {
                        val file = withContext(Dispatchers.IO) {
                            PdfReportGenerator.generateReceiptPdf(
                                context,
                                order,
                                selectedTests.map { it.testName to it.fee },
                                settings.value
                            )
                        }
                        PdfReportGenerator.shareFile(context, file, "application/pdf", "Share 80mm Receipt")
                    }
                }
                if (openResultsAfter) {
                    _activeOrderId.value = orderId
                    _destination.value = LabDestination.Results
                }
            }.onFailure { err ->
                showFeedback(err.message ?: "Could not book order.", isError = true)
            }
        }
    }

    // --- Results & PDF ---

    suspend fun loadOrderDetails(orderId: Long): Pair<LabOrderEntity?, List<OrderResultEntity>> {
        return repo.getOrderById(orderId) to repo.getResultsForOrder(orderId)
    }

    fun saveResults(
        context: Context,
        order: LabOrderEntity,
        rows: List<OrderResultEntity>,
        targetStatus: String,
        exportPdf: Boolean,
        onDone: () -> Unit = {}
    ) {
        val actor = _currentUser.value?.username ?: "admin"
        viewModelScope.launch {
            repo.saveOrderResults(order.id, rows, targetStatus, actor)
            val updated = order.copy(status = targetStatus)
            showFeedback(if (targetStatus == "Completed") "Results finalized & saved." else "Draft results saved.")
            onDone()
            if (exportPdf) {
                val file = withContext(Dispatchers.IO) {
                    PdfReportGenerator.generateLabReportPdf(context, updated, rows, settings.value)
                }
                PdfReportGenerator.shareFile(context, file, "application/pdf", "Share A4 Lab Report PDF")
            }
        }
    }

    fun shareReportPdf(context: Context, orderId: Long) {
        viewModelScope.launch {
            val order = repo.getOrderById(orderId) ?: return@launch
            val rows = repo.getResultsForOrder(orderId)
            val file = withContext(Dispatchers.IO) {
                PdfReportGenerator.generateLabReportPdf(context, order, rows, settings.value)
            }
            PdfReportGenerator.shareFile(context, file, "application/pdf", "Share A4 Lab Report PDF")
        }
    }

    fun shareReceiptPdf(context: Context, orderId: Long) {
        viewModelScope.launch {
            val order = repo.getOrderById(orderId) ?: return@launch
            val rows = repo.getResultsForOrder(orderId)
            val items = rows.distinctBy { it.testId }.map { it.testName to it.testFee }
            val file = withContext(Dispatchers.IO) {
                PdfReportGenerator.generateReceiptPdf(context, order, items, settings.value)
            }
            PdfReportGenerator.shareFile(context, file, "application/pdf", "Share 80mm Receipt PDF")
        }
    }

    fun exportOrdersCsv(context: Context) {
        viewModelScope.launch {
            val file = withContext(Dispatchers.IO) {
                PdfReportGenerator.exportOrdersCsv(context, orders.value)
            }
            PdfReportGenerator.shareFile(context, file, "text/csv", "Export Orders CSV")
        }
    }

    fun exportDoctorsCsv(context: Context) {
        viewModelScope.launch {
            val file = withContext(Dispatchers.IO) {
                PdfReportGenerator.exportDoctorsCsv(context, doctors.value)
            }
            PdfReportGenerator.shareFile(context, file, "text/csv", "Export Doctors CRM CSV")
        }
    }

    fun recordPayment(orderId: Long, addPaid: Double, newDiscount: Double?) {
        val actor = _currentUser.value?.username ?: "admin"
        viewModelScope.launch {
            repo.recordPayment(orderId, addPaid, newDiscount, actor)
                .onSuccess { showFeedback("Payment recorded cleanly.") }
                .onFailure { showFeedback(it.message ?: "Payment failed.", isError = true) }
        }
    }

    fun deleteOrder(orderId: Long) {
        if (_currentUser.value?.isAdmin != true) return
        val actor = _currentUser.value?.username ?: "admin"
        viewModelScope.launch {
            repo.deleteOrder(orderId, actor)
            if (_activeOrderId.value == orderId) _activeOrderId.value = null
            showFeedback("Order deleted.")
        }
    }

    // --- Test Catalog ---

    fun saveTest(
        id: Long?,
        code: String,
        name: String,
        category: String,
        fee: Double,
        defaultNote: String,
        params: List<TestParameterEntity>,
        onSaved: (Long) -> Unit
    ) {
        if (_currentUser.value?.isAdmin != true) return
        val actor = _currentUser.value?.username ?: "admin"
        viewModelScope.launch {
            repo.saveTest(id, code, name, category, fee, defaultNote, params, actor)
                .onSuccess { tid ->
                    showFeedback("Test '$name' saved.")
                    onSaved(tid)
                }
                .onFailure { showFeedback(it.message ?: "Failed to save test.", isError = true) }
        }
    }

    fun deleteTest(id: Long, onDeleted: () -> Unit) {
        if (_currentUser.value?.isAdmin != true) return
        val actor = _currentUser.value?.username ?: "admin"
        viewModelScope.launch {
            repo.deleteTest(id, actor)
            showFeedback("Test removed from catalog.")
            onDeleted()
        }
    }

    // --- Doctors CRM ---

    fun saveDoctor(doctor: DoctorEntity, onSaved: (String) -> Unit = {}) {
        val actor = _currentUser.value?.username ?: "admin"
        viewModelScope.launch {
            repo.saveDoctor(doctor, actor)
                .onSuccess {
                    showFeedback("Doctor '${doctor.name}' saved.")
                    onSaved(doctor.name.trim())
                }
                .onFailure { showFeedback(it.message ?: "Failed to save doctor.", isError = true) }
        }
    }

    fun deleteDoctor(id: Long, onDeleted: () -> Unit = {}) {
        val actor = _currentUser.value?.username ?: "admin"
        viewModelScope.launch {
            repo.deleteDoctor(id, actor)
                .onSuccess {
                    showFeedback("Doctor deleted.")
                    onDeleted()
                }
                .onFailure { showFeedback(it.message ?: "Cannot delete doctor.", isError = true) }
        }
    }

    // --- Settings ---

    fun saveSettings(entity: LabSettingsEntity, signers: List<LabSigner>) {
        if (_currentUser.value?.isAdmin != true) return
        val actor = _currentUser.value?.username ?: "admin"
        viewModelScope.launch {
            repo.saveSettings(entity, signers, actor)
            showFeedback("Lab settings saved.")
            refreshDiagnostics()
        }
    }

    fun toggleSound() {
        val next = settings.value.entity.soundEnabled == 0
        sound.setEnabled(next)
        viewModelScope.launch {
            repo.setSoundEnabled(next)
        }
    }

    fun setVisualEffects(mode: String) {
        viewModelScope.launch {
            repo.setVisualEffects(mode)
        }
    }

    // --- Admin: License Keys & Users ---

    fun generateKey(days: Int, hours: Int, label: String, onCreated: (String) -> Unit) {
        val actor = _currentUser.value?.username ?: "admin"
        viewModelScope.launch {
            repo.generateLicenseKey(days, hours, label, actor)
                .onSuccess { entity ->
                    showFeedback("Key generated: ${entity.licenseKey}")
                    onCreated(entity.licenseKey)
                }
                .onFailure { showFeedback(it.message ?: "Invalid validity.", isError = true) }
        }
    }

    fun validateKey(key: String, onResult: (Boolean, String) -> Unit) {
        viewModelScope.launch {
            val (ok, msg) = repo.validateLicenseKey(key)
            if (ok) sound.playSuccess() else sound.playError()
            onResult(ok, msg)
        }
    }

    fun activateKey(key: String, onDone: (Boolean, String) -> Unit = { _, _ -> }) {
        val actor = _currentUser.value?.username ?: "admin"
        viewModelScope.launch {
            repo.activateLicenseKey(key, actor)
                .onSuccess { msg ->
                    showFeedback(msg)
                    onDone(true, msg)
                }
                .onFailure { err ->
                    val m = err.message ?: "Activation failed"
                    showFeedback(m, isError = true)
                    onDone(false, m)
                }
        }
    }

    fun deactivateLicense() {
        val actor = _currentUser.value?.username ?: "admin"
        viewModelScope.launch {
            repo.deactivateLicense(actor)
            showFeedback("Switched to Demo Mode.")
        }
    }

    fun toggleKey(id: Long, currentlyActive: Boolean) {
        viewModelScope.launch {
            repo.toggleLicenseKey(id, !currentlyActive)
        }
    }

    fun deleteKey(id: Long) {
        viewModelScope.launch {
            repo.deleteLicenseKey(id)
            showFeedback("License key deleted.")
        }
    }

    fun saveStaffUser(username: String, fullName: String, password: String, role: String, onDone: () -> Unit) {
        val actor = _currentUser.value?.username ?: "admin"
        viewModelScope.launch {
            repo.createOrUpdateUser(username, fullName, password, role, actor)
                .onSuccess {
                    showFeedback("Staff account saved.")
                    onDone()
                }
                .onFailure { showFeedback(it.message ?: "Could not save user.", isError = true) }
        }
    }

    fun setStaffActive(userId: Long, active: Boolean) {
        val actor = _currentUser.value?.username ?: "admin"
        viewModelScope.launch {
            repo.setUserActive(userId, active, actor)
            showFeedback(if (active) "Account approved / enabled." else "Account disabled.")
        }
    }

    fun deleteStaffUser(userId: Long) {
        val actor = _currentUser.value?.username ?: "admin"
        viewModelScope.launch {
            repo.deleteUser(userId, actor)
                .onSuccess { showFeedback("Staff user deleted.") }
                .onFailure { showFeedback(it.message ?: "Cannot delete user.", isError = true) }
        }
    }

    fun searchGlobal(query: String): GlobalSearchResult {
        return repo.searchGlobal(query, orders.value, doctors.value, tests.value)
    }
}
