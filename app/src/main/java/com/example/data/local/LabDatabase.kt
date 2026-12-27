package com.example.data.local

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import com.example.data.model.LabSigner
import com.example.data.security.LabFormats
import com.example.data.security.SecurityUtils
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json

@Database(
    entities = [
        UserEntity::class,
        LabSettingsEntity::class,
        DoctorEntity::class,
        TestCatalogEntity::class,
        TestParameterEntity::class,
        LabOrderEntity::class,
        OrderResultEntity::class,
        LicenseKeyEntity::class,
        ActivityLogEntity::class
    ],
    version = 1,
    exportSchema = false
)
abstract class LabDatabase : RoomDatabase() {
    abstract fun userDao(): UserDao
    abstract fun labSettingsDao(): LabSettingsDao
    abstract fun doctorDao(): DoctorDao
    abstract fun testCatalogDao(): TestCatalogDao
    abstract fun labOrderDao(): LabOrderDao
    abstract fun licenseKeyDao(): LicenseKeyDao
    abstract fun activityLogDao(): ActivityLogDao

    companion object {
        const val DB_NAME = "homigo_care_lab.db"

        @Volatile
        private var INSTANCE: LabDatabase? = null

        fun getInstance(context: Context): LabDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    LabDatabase::class.java,
                    DB_NAME
                ).build().also { INSTANCE = it }
            }
        }
    }
}

object SeedDataProvider {
    private val json = Json { ignoreUnknownKeys = true }

    private data class SeedParam(
        val name: String,
        val unit: String,
        val normalRange: String,
        val minVal: Double?,
        val maxVal: Double?
    )

    private data class SeedTest(
        val code: String,
        val name: String,
        val category: String,
        val fee: Double,
        val layoutType: String,
        val defaultNote: String,
        val params: List<SeedParam>
    )

    suspend fun ensureSeeded(db: LabDatabase) {
        val now = LabFormats.nowTimestamp()

        if (db.userDao().count() == 0) {
            db.userDao().insertIgnore(
                UserEntity(
                    username = "admin",
                    fullName = "Lab Administrator",
                    passwordHash = SecurityUtils.hashPassword("1234"),
                    role = "Admin",
                    isActive = 1,
                    mustChangePassword = 0,
                    createdAt = now
                )
            )
            db.userDao().insertIgnore(
                UserEntity(
                    username = "staff",
                    fullName = "Lab Operator",
                    passwordHash = SecurityUtils.hashPassword("1234"),
                    role = "Operator",
                    isActive = 1,
                    mustChangePassword = 0,
                    createdAt = now
                )
            )
        }

        if (db.labSettingsDao().getSettings() == null) {
            val defaultSigners = listOf(
                LabSigner(name = "Dr. Mahwish Nawaz", title = "MBBS (RMP)"),
                LabSigner(name = "Umar Shoukat", title = "D MLT & Bsc MLT\nMedical Lab Technologist"),
                LabSigner(name = "Muhammad Faisal", title = "B S (Hon) Biochem (Hu)\nBiochemist")
            )
            db.labSettingsDao().upsert(
                LabSettingsEntity(
                    id = 1,
                    labName = "HOMIGO CARE DIAGNOSTIC LABORATORY",
                    tagline = "Because Care Begins at Home",
                    address = "Main Hospital Road, City Center",
                    phone = "0300-0000000 | 0311-0000000",
                    footerNote = "Note: We offer family package, Home Collection facility, and blood Transfusion services and special discount for deserving patient in addition to all routine and specialized test.",
                    showHeader = 1,
                    topMarginMm = 12,
                    signersJson = json.encodeToString(defaultSigners),
                    monthlyTarget = 50000.0,
                    visualEffects = "Full",
                    soundEnabled = 1,
                    activeLicenseKey = ""
                )
            )
        }

        if (db.doctorDao().count() == 0) {
            val seedDoctors = listOf(
                DoctorEntity(name = "Self", specialty = "Walk-in / Direct Patient", clinicName = "Self Referral", commissionPct = 0.0, status = "Active", createdAt = now),
                DoctorEntity(name = "Dr, M Jahan Zaib Sb", specialty = "General Medicine", qualification = "MBBS, FCPS", clinicName = "City Medical Center", commissionPct = 10.0, status = "Active", createdAt = now),
                DoctorEntity(name = "Dr, Ashfaq Khan Sb", specialty = "Internal Medicine", qualification = "MBBS, MD", clinicName = "Ashfaq Clinic", commissionPct = 10.0, status = "Active", createdAt = now),
                DoctorEntity(name = "Dr, Shohab Sb", specialty = "Family Physician", qualification = "MBBS", clinicName = "Al-Shifa Clinic", commissionPct = 10.0, status = "Active", createdAt = now),
                DoctorEntity(name = "Dr, M Eijaz Sb", specialty = "General Physician", qualification = "MBBS, RMP", clinicName = "Main Bazar Clinic", commissionPct = 10.0, status = "Active", createdAt = now),
                DoctorEntity(name = "Dr, Maria Asif", specialty = "Gynecology & Obs", qualification = "MBBS, FCPS", clinicName = "Maternal Care Hospital", commissionPct = 12.0, status = "VIP", createdAt = now),
                DoctorEntity(name = "Dr, Abdul Mateen Sb", specialty = "Consultant Physician", qualification = "MBBS, MCPS", clinicName = "Mateen Health Hub", commissionPct = 10.0, status = "Active", createdAt = now),
                DoctorEntity(name = "Dr, M Arif Sb", specialty = "Pediatrics", qualification = "MBBS, DCH", clinicName = "Children Care Clinic", commissionPct = 10.0, status = "Active", createdAt = now),
                DoctorEntity(name = "Dr, M Aijaz Sb", specialty = "General Surgery", qualification = "MBBS, MS", clinicName = "Surgical Plaza", commissionPct = 10.0, status = "Active", createdAt = now),
                DoctorEntity(name = "Dr, Marwa Qazi", specialty = "Gynecology", qualification = "MBBS, MCPS", clinicName = "Women Health Wing", commissionPct = 12.0, status = "Active", createdAt = now)
            )
            seedDoctors.forEach { db.doctorDao().insertIgnore(it) }
        }

        if (db.testCatalogDao().count() == 0) {
            val seedTests = listOf(
                SeedTest("ALT", "S.G.P.T / ALT", "Biochemistry", 500.0, "standard", "Results were performed with Quality control.", listOf(
                    SeedParam("S.G.P.T (ALT)", "U/l", "Men: Up to 40 U/l | Women: Up to 32 U/l", 0.0, 40.0)
                )),
                SeedTest("CRP", "C-REACTIVE PROTEIN", "Serology", 800.0, "standard", "", listOf(
                    SeedParam("C-Reactive Protein", "mg/L", "Less than 6.0 mg/L (Negative)", 0.0, 6.0)
                )),
                SeedTest("BRUC_AG", "BRUCELLA", "Serology", 700.0, "standard", "", listOf(
                    SeedParam("Brucella Abortus", "", "1 / 40", null, null),
                    SeedParam("Brucella Mellitensis", "", "1 / 40", null, null)
                )),
                SeedTest("BRUC_IGGM", "Brucella IgG IgM", "ELISA / MEIA", 1800.0, "standard", "Test Performed By 3rd Generation MEIA", listOf(
                    SeedParam("Brucella IgG Antibodies (PIV)", "DU", "Cut-off: 10 DU | Neg: <9.00, Eq: 9-11, Pos: >11.00", 0.0, 9.0),
                    SeedParam("Brucella IgM Antibodies (PIV)", "DU", "Cut-off: 10 DU | Neg: <9.00, Eq: 9-11, Pos: >11.00", 0.0, 9.0)
                )),
                SeedTest("BT_CT", "Bt & CT", "Hematology", 300.0, "standard", "", listOf(
                    SeedParam("Bleeding Time", "", "Upto 09 Minutes", null, null),
                    SeedParam("Clotting Time", "", "Upto 19 Minutes", null, null)
                )),
                SeedTest("CHOL_TG", "CHOLESTEROL & TRIGLYCERIDE", "Lipid Profile", 900.0, "standard", "", listOf(
                    SeedParam("Cholesterol", "mg/dl", "Desirable: <200 | Borderline: 200-240 | V.High: >240", 0.0, 200.0),
                    SeedParam("S.Triglyceride", "mg/dl", "Male: 40-160 | Female: 35-135", 35.0, 160.0)
                )),
                SeedTest("CP_ESR", "BLOOD CP & ESR", "Hematology", 600.0, "standard", "", listOf(
                    SeedParam("WBC", "/cmm", "4000 - 10,000", 4000.0, 10000.0),
                    SeedParam("RBC", "Mil/cmm", "3.5 - 5.00", 3.5, 5.0),
                    SeedParam("Hemoglobin", "G/dl", "M (14 - 18) F (12 - 16)", 12.0, 18.0),
                    SeedParam("Hematocrit", "%", "32.0 - 54", 32.0, 54.0),
                    SeedParam("MCV", "Fl", "76 - 96", 76.0, 96.0),
                    SeedParam("MCH", "Pg", "27 - 32", 27.0, 32.0),
                    SeedParam("MCHC", "G/dl", "30 - 35", 30.0, 35.0),
                    SeedParam("Platelets", "/cmm", "1,50,000 - 4,50,000", 150000.0, 450000.0),
                    SeedParam("Neutrophils", "%", "40 - 70", 40.0, 70.0),
                    SeedParam("Lymphocytes", "%", "20 - 50", 20.0, 50.0),
                    SeedParam("Monocytes", "%", "0 - 9", 0.0, 9.0),
                    SeedParam("Eosinophils", "%", "0 - 6", 0.0, 6.0),
                    SeedParam("ESR", "mm / 30Min", "M (0 - 10) F (0 - 20)", 0.0, 20.0),
                    SeedParam("Blood Group", "", "A / B / AB / O", null, null),
                    SeedParam("RH Factor", "", "POSITIVE / NEGATIVE", null, null)
                )),
                SeedTest("ESR", "BLOOD FOR ESR LEVEL", "Hematology", 200.0, "compact", "", listOf(
                    SeedParam("ESR Level", "mm / 30 min", "M: 0 - 10 | F: 0 - 20", 0.0, 20.0)
                )),
                SeedTest("GLUCOSE", "GLUCOSE", "Biochemistry", 250.0, "standard", "Results were performed with Quality control.", listOf(
                    SeedParam("Glucose Fasting", "Mg/dl", "Adults: 70-110 | Child: 70-127 | Newborn: 36-158", 70.0, 110.0),
                    SeedParam("Glucose Random", "Mg/dl", "Adults: 75-160 | Diabetic Target: 80-180", 75.0, 160.0)
                )),
                SeedTest("BLOOD_GRP", "BLOOD GROUP & RH FACTOR", "Blood Bank", 250.0, "compact", "", listOf(
                    SeedParam("Blood Group", "", "A / B / AB / O", null, null),
                    SeedParam("R.h Factor", "", "POSITIVE / NEGATIVE", null, null)
                )),
                SeedTest("HB", "HAEMOGLOBIN (HB%)", "Hematology", 250.0, "standard", "", listOf(
                    SeedParam("Hemoglobin", "g/dl", "Men: 13.5-18.0 | Women: 11.5-16.5 | Child (14y): 11.5-14.8", 11.5, 18.0)
                )),
                SeedTest("HBSAG_HCV", "SEROLOGY (HBsAg & HCV)", "Serology", 800.0, "standard", "NOTE: If Positive Result Please confirm by ELISA Method.", listOf(
                    SeedParam("HBsAg", "", "Negative", null, null),
                    SeedParam("H.C.V", "", "Negative", null, null)
                )),
                SeedTest("HPYLORI", "SEROLOGY (H. PYLORI)", "Serology", 900.0, "standard", "", listOf(
                    SeedParam("H. Pylori", "", "Negative", null, null)
                )),
                SeedTest("ICT_TB", "ICT FOR TB (IgG & IgM)", "Serology", 1200.0, "standard", "INTERPRETATION (If Positive): IgM: Acute stage | IgG & IgM: Middle stage", listOf(
                    SeedParam("ICT FOR TB (IgG)", "", "Negative", null, null),
                    SeedParam("ICT FOR TB (IgM)", "", "Negative", null, null)
                )),
                SeedTest("ICT_MP", "ICT FOR MP (MALARIA)", "Serology", 500.0, "standard", "", listOf(
                    SeedParam("ICT Malaria (Plasmodium Falciparum)", "", "Negative", null, null),
                    SeedParam("ICT Malaria (Plasmodium Vivax)", "", "Negative", null, null)
                )),
                SeedTest("LFTS", "LIVER FUNCTION TEST (LFTs)", "Biochemistry", 1200.0, "standard", "NOTE: Results were performed with Quality Controls*", listOf(
                    SeedParam("T. Bilirubin", "Mg/dl", "0.1 - 1.0", 0.1, 1.0),
                    SeedParam("D. Bilirubin", "Mg/dl", "Up to 0.25", 0.0, 0.25),
                    SeedParam("I.D Bilirubine", "Mg/dl", "0.1 - 0.75", 0.1, 0.75),
                    SeedParam("S.G.P.T (ALT)", "U/l", "Women: Up to 32 U/l | Men: Up to 40 U/l", 0.0, 40.0),
                    SeedParam("Alkaline Phosphatases", "U/l", "Children: 35 - 450 U/l | Adults: 98 - 279 U/l", 35.0, 450.0)
                )),
                SeedTest("PREGNANCY", "URINE PREGNANCY TEST", "Clinical Pathology", 300.0, "standard", "", listOf(
                    SeedParam("Urine Pregnancy Test", "", "Negative / Positive", null, null)
                )),
                SeedTest("RFTS", "RENAL FUNCTION TEST (RFT)", "Biochemistry", 1000.0, "standard", "* Tests are performed with quality control.", listOf(
                    SeedParam("Urea", "mg/dl", "15 - 45", 15.0, 45.0),
                    SeedParam("Creatinine", "mg/dl", "0.2 - 1.2", 0.2, 1.2)
                ))
            )

            seedTests.forEach { st ->
                val tid = db.testCatalogDao().insertTestIgnore(
                    TestCatalogEntity(
                        testCode = st.code,
                        testName = st.name,
                        category = st.category,
                        fee = st.fee,
                        layoutType = st.layoutType,
                        defaultNote = st.defaultNote
                    )
                )
                if (tid > 0L) {
                    val paramEntities = st.params.mapIndexed { idx, p ->
                        TestParameterEntity(
                            testId = tid,
                            paramName = p.name,
                            unit = p.unit,
                            normalRange = p.normalRange,
                            minVal = p.minVal,
                            maxVal = p.maxVal,
                            sortOrder = idx + 1
                        )
                    }
                    db.testCatalogDao().insertParameters(paramEntities)
                }
            }
        }
    }
}
