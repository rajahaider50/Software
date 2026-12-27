package com.example.data.local

import androidx.room.ColumnInfo
import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "users",
    indices = [Index(value = ["username"], unique = true)]
)
data class UserEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val username: String,
    @ColumnInfo(name = "full_name") val fullName: String,
    @ColumnInfo(name = "password_hash") val passwordHash: String,
    val role: String = "Operator", // "Admin" or "Operator"
    @ColumnInfo(name = "is_active") val isActive: Int = 1,
    @ColumnInfo(name = "must_change_password") val mustChangePassword: Int = 0,
    @ColumnInfo(name = "created_at") val createdAt: String = ""
)

@Entity(tableName = "lab_settings")
data class LabSettingsEntity(
    @PrimaryKey val id: Int = 1,
    @ColumnInfo(name = "lab_name") val labName: String = "HOMIGO CARE DIAGNOSTIC LABORATORY",
    val tagline: String = "Because Care Begins at Home",
    val address: String = "Main Hospital Road, City Center",
    val phone: String = "0300-0000000 | 0311-0000000",
    @ColumnInfo(name = "footer_note") val footerNote: String = "Note: We offer family package, Home Collection facility, and blood Transfusion services and special discount for deserving patient in addition to all routine and specialized test.",
    @ColumnInfo(name = "show_header") val showHeader: Int = 1,
    @ColumnInfo(name = "top_margin_mm") val topMarginMm: Int = 12,
    @ColumnInfo(name = "signers_json") val signersJson: String = "[]",
    @ColumnInfo(name = "monthly_target") val monthlyTarget: Double = 50000.0,
    @ColumnInfo(name = "visual_effects") val visualEffects: String = "Full",
    @ColumnInfo(name = "sound_enabled") val soundEnabled: Int = 1,
    @ColumnInfo(name = "active_license_key") val activeLicenseKey: String = ""
)

@Entity(
    tableName = "doctors",
    indices = [Index(value = ["name"], unique = true)]
)
data class DoctorEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val name: String,
    val specialty: String = "",
    val phone: String = "",
    val qualification: String = "",
    @ColumnInfo(name = "clinic_name") val clinicName: String = "",
    val city: String = "",
    val email: String = "",
    @ColumnInfo(name = "pmdc_no") val pmdcNo: String = "",
    @ColumnInfo(name = "commission_pct") val commissionPct: Double = 0.0,
    val status: String = "Active", // "Active", "VIP", "On Leave"
    val notes: String = "",
    @ColumnInfo(name = "created_at") val createdAt: String = ""
)

@Entity(
    tableName = "test_catalog",
    indices = [Index(value = ["test_code"], unique = true)]
)
data class TestCatalogEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    @ColumnInfo(name = "test_code") val testCode: String,
    @ColumnInfo(name = "test_name") val testName: String,
    val category: String = "General",
    val fee: Double = 0.0,
    @ColumnInfo(name = "layout_type") val layoutType: String = "standard",
    @ColumnInfo(name = "default_note") val defaultNote: String = ""
)

@Entity(
    tableName = "test_parameters",
    foreignKeys = [
        ForeignKey(
            entity = TestCatalogEntity::class,
            parentColumns = ["id"],
            childColumns = ["test_id"],
            onDelete = ForeignKey.CASCADE
        )
    ],
    indices = [Index(value = ["test_id"])]
)
data class TestParameterEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    @ColumnInfo(name = "test_id") val testId: Long,
    @ColumnInfo(name = "param_name") val paramName: String,
    val unit: String = "",
    @ColumnInfo(name = "normal_range") val normalRange: String = "",
    @ColumnInfo(name = "min_val") val minVal: Double? = null,
    @ColumnInfo(name = "max_val") val maxVal: Double? = null,
    @ColumnInfo(name = "sort_order") val sortOrder: Int = 1
)

@Entity(tableName = "lab_orders")
data class LabOrderEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    @ColumnInfo(name = "lab_no") val labNo: String,
    @ColumnInfo(name = "patient_name") val patientName: String,
    @ColumnInfo(name = "age_text") val ageText: String = "",
    val gender: String = "Male",
    val phone: String = "",
    @ColumnInfo(name = "ref_by") val refBy: String = "Self",
    val specimen: String = "Blood",
    @ColumnInfo(name = "collection_date") val collectionDate: String = "",
    @ColumnInfo(name = "reporting_date") val reportingDate: String = "",
    @ColumnInfo(name = "total_fee") val totalFee: Double = 0.0,
    val discount: Double = 0.0,
    @ColumnInfo(name = "paid_amount") val paidAmount: Double = 0.0,
    val status: String = "Pending", // "Pending" or "Completed"
    @ColumnInfo(name = "created_by") val createdBy: String = "admin",
    @ColumnInfo(name = "created_at") val createdAt: String = ""
)

@Entity(
    tableName = "order_results",
    foreignKeys = [
        ForeignKey(
            entity = LabOrderEntity::class,
            parentColumns = ["id"],
            childColumns = ["order_id"],
            onDelete = ForeignKey.CASCADE
        )
    ],
    indices = [Index(value = ["order_id"]), Index(value = ["test_id"])]
)
data class OrderResultEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    @ColumnInfo(name = "order_id") val orderId: Long,
    @ColumnInfo(name = "test_id") val testId: Long,
    @ColumnInfo(name = "test_name") val testName: String,
    @ColumnInfo(name = "test_fee") val testFee: Double = 0.0,
    @ColumnInfo(name = "layout_type") val layoutType: String = "standard",
    @ColumnInfo(name = "test_note") val testNote: String = "",
    @ColumnInfo(name = "param_name") val paramName: String,
    @ColumnInfo(name = "result_value") val resultValue: String = "",
    val unit: String = "",
    @ColumnInfo(name = "normal_range") val normalRange: String = "",
    @ColumnInfo(name = "min_val") val minVal: Double? = null,
    @ColumnInfo(name = "max_val") val maxVal: Double? = null,
    val flag: String = "", // "", "NORMAL", "HIGH", "LOW", "ABNORMAL"
    @ColumnInfo(name = "sort_order") val sortOrder: Int = 1
)

@Entity(
    tableName = "license_keys",
    indices = [Index(value = ["license_key"], unique = true)]
)
data class LicenseKeyEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    @ColumnInfo(name = "license_key") val licenseKey: String,
    val label: String = "",
    @ColumnInfo(name = "days_valid") val daysValid: Int = 30,
    @ColumnInfo(name = "expires_at") val expiresAt: String,
    @ColumnInfo(name = "is_active") val isActive: Int = 1,
    @ColumnInfo(name = "created_by") val createdBy: String = "admin",
    @ColumnInfo(name = "created_at") val createdAt: String = ""
)

@Entity(tableName = "activity_logs")
data class ActivityLogEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    @ColumnInfo(name = "action_type") val actionType: String,
    val title: String,
    val detail: String = "",
    val actor: String = "admin",
    @ColumnInfo(name = "created_at") val createdAt: String = ""
)
