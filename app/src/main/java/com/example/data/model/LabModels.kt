package com.example.data.model

import com.example.data.local.ActivityLogEntity
import com.example.data.local.DoctorEntity
import com.example.data.local.LabOrderEntity
import com.example.data.local.LabSettingsEntity
import com.example.data.local.LicenseKeyEntity
import com.example.data.local.TestCatalogEntity
import com.example.data.local.TestParameterEntity
import kotlinx.serialization.Serializable

@Serializable
data class LabSigner(
    val name: String = "",
    val title: String = ""
)

data class AuthUser(
    val id: Long,
    val username: String,
    val fullName: String,
    val role: String, // "Admin" or "Operator"
    val mustChangePassword: Boolean = false
) {
    val isAdmin: Boolean get() = role.equals("Admin", ignoreCase = true)
}

data class TestWithParams(
    val test: TestCatalogEntity,
    val parameters: List<TestParameterEntity>
)

data class SelectedTestDraft(
    val testId: Long,
    val testName: String,
    val fee: Double
)

data class BookingPrefill(
    val patientName: String = "",
    val ageText: String = "25 Yrs",
    val gender: String = "Male",
    val phone: String = "",
    val refBy: String = "Self"
)

data class TrendPoint(
    val date: String,
    val net: Double,
    val collected: Double,
    val movingAvg: Double,
    val orders: Int
)

data class CategoryCount(
    val category: String,
    val count: Int
)

data class DoctorStat(
    val doctor: DoctorEntity,
    val referralCount: Int,
    val totalBilled: Double,
    val totalPaid: Double,
    val commissionEarned: Double
)

data class TopTestStat(
    val testName: String,
    val orderCount: Int,
    val category: String,
    val fee: Double
)

data class DashboardMetrics(
    val totalOrders: Int = 0,
    val uniquePatients: Int = 0,
    val completedOrders: Int = 0,
    val pendingOrders: Int = 0,
    val deliveredPct: Int = 0,
    val abnormalFlags: Int = 0,
    val totalTestsCatalog: Int = 0,
    val totalDoctors: Int = 0,
    val activeDoctors: Int = 0,
    val activeKeys: Int = 0,
    val grossRevenue: Double = 0.0,
    val totalDiscount: Double = 0.0,
    val netBilling: Double = 0.0,
    val totalCollected: Double = 0.0,
    val pendingDue: Double = 0.0,
    val monthlyTarget: Double = 50000.0,
    val targetProgressPct: Int = 0,
    val revenueTrend: List<TrendPoint> = emptyList(),
    val categoryBreakdown: List<CategoryCount> = emptyList(),
    val topDoctors: List<DoctorStat> = emptyList(),
    val topTests: List<TopTestStat> = emptyList(),
    val recentOrders: List<LabOrderEntity> = emptyList(),
    val activities: List<ActivityLogEntity> = emptyList(),
    val datesWithOrders: Map<String, Int> = emptyMap()
)

data class PatientSummary(
    val patientName: String,
    val phone: String,
    val ageText: String,
    val gender: String,
    val visits: Int,
    val lastVisit: String,
    val latestLabNo: String,
    val latestOrderId: Long,
    val refBy: String,
    val totalBilled: Double,
    val totalPaid: Double,
    val pendingDue: Double,
    val orders: List<LabOrderEntity>
)

data class NotificationAlert(
    val level: String, // "critical", "warning", "info"
    val targetScreen: String, // "results" or "patients"
    val orderId: Long,
    val title: String,
    val detail: String
)

data class GlobalSearchResult(
    val orders: List<LabOrderEntity> = emptyList(),
    val doctors: List<DoctorEntity> = emptyList(),
    val tests: List<TestCatalogEntity> = emptyList()
)

data class LicenseKeyDisplay(
    val entity: LicenseKeyEntity,
    val status: String // "Active", "Disabled", "Expired"
)

data class LicenseStatus(
    val activated: Boolean = false,
    val key: String = "",
    val message: String = "Demo Mode — No license key activated",
    val totalKeys: Int = 0
)

data class DiagnosticsInfo(
    val dbName: String = "homigo_care_lab.db",
    val dbSizeKb: Long = 0,
    val counts: Map<String, Int> = emptyMap()
)

data class LabSettingsModel(
    val entity: LabSettingsEntity,
    val signers: List<LabSigner>
)

object AutoFlagger {
    private val abnormalWords = listOf("positive", "reactive", "detected", "present", "high", "trace", "++")
    private val normalWords = listOf("negative", "non-reactive", "non reactive", "absent", "nil", "none")

    fun computeFlag(rawValue: String, minVal: Double?, maxVal: Double?, fallback: String = ""): String {
        val trimmed = rawValue.trim()
        if (trimmed.isEmpty()) return ""
        val cleanNum = trimmed.replace(",", "").toDoubleOrNull()
        if (cleanNum != null) {
            if (minVal != null && cleanNum < minVal) return "LOW"
            if (maxVal != null && cleanNum > maxVal) return "HIGH"
            if (minVal != null || maxVal != null) return "NORMAL"
            return fallback
        }
        val lower = trimmed.lowercase()
        if (normalWords.any { lower.contains(it) }) return "NORMAL"
        if (abnormalWords.any { lower.contains(it) }) return "ABNORMAL"
        return fallback
    }
}
