package com.example.data.local

import androidx.room.Dao
import androidx.room.Delete
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
import kotlinx.coroutines.flow.Flow

@Dao
interface UserDao {
    @Query("SELECT * FROM users ORDER BY id ASC")
    fun observeAll(): Flow<List<UserEntity>>

    @Query("SELECT * FROM users WHERE LOWER(username) = LOWER(:username) LIMIT 1")
    suspend fun findByUsername(username: String): UserEntity?

    @Query("SELECT * FROM users WHERE id = :id LIMIT 1")
    suspend fun findById(id: Long): UserEntity?

    @Query("SELECT COUNT(*) FROM users")
    suspend fun count(): Int

    @Insert(onConflict = OnConflictStrategy.ABORT)
    suspend fun insert(user: UserEntity): Long

    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun insertIgnore(user: UserEntity): Long

    @Update
    suspend fun update(user: UserEntity)

    @Query("UPDATE users SET is_active = :active WHERE id = :id")
    suspend fun setActive(id: Long, active: Int)

    @Query("DELETE FROM users WHERE id = :id")
    suspend fun deleteById(id: Long)
}

@Dao
interface LabSettingsDao {
    @Query("SELECT * FROM lab_settings WHERE id = 1 LIMIT 1")
    fun observeSettings(): Flow<LabSettingsEntity?>

    @Query("SELECT * FROM lab_settings WHERE id = 1 LIMIT 1")
    suspend fun getSettings(): LabSettingsEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(settings: LabSettingsEntity)

    @Query("UPDATE lab_settings SET sound_enabled = :enabled WHERE id = 1")
    suspend fun setSoundEnabled(enabled: Int)

    @Query("UPDATE lab_settings SET visual_effects = :mode WHERE id = 1")
    suspend fun setVisualEffects(mode: String)

    @Query("UPDATE lab_settings SET active_license_key = :key WHERE id = 1")
    suspend fun setActiveLicenseKey(key: String)
}

@Dao
interface DoctorDao {
    @Query("SELECT * FROM doctors ORDER BY CASE WHEN name = 'Self' THEN 0 ELSE 1 END, name ASC")
    fun observeAll(): Flow<List<DoctorEntity>>

    @Query("SELECT * FROM doctors WHERE id = :id LIMIT 1")
    suspend fun findById(id: Long): DoctorEntity?

    @Query("SELECT COUNT(*) FROM doctors")
    suspend fun count(): Int

    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun insertIgnore(doctor: DoctorEntity): Long

    @Insert(onConflict = OnConflictStrategy.ABORT)
    suspend fun insert(doctor: DoctorEntity): Long

    @Update
    suspend fun update(doctor: DoctorEntity)

    @Query("DELETE FROM doctors WHERE id = :id")
    suspend fun deleteById(id: Long)
}

@Dao
interface TestCatalogDao {
    @Query("SELECT * FROM test_catalog ORDER BY category ASC, test_name ASC")
    fun observeAllTests(): Flow<List<TestCatalogEntity>>

    @Query("SELECT * FROM test_parameters ORDER BY test_id ASC, sort_order ASC, id ASC")
    fun observeAllParameters(): Flow<List<TestParameterEntity>>

    @Query("SELECT * FROM test_parameters WHERE test_id = :testId ORDER BY sort_order ASC, id ASC")
    suspend fun getParametersForTest(testId: Long): List<TestParameterEntity>

    @Query("SELECT COUNT(*) FROM test_catalog")
    suspend fun count(): Int

    @Query("SELECT COUNT(*) FROM test_parameters")
    suspend fun countParameters(): Int

    @Insert(onConflict = OnConflictStrategy.IGNORE)
    suspend fun insertTestIgnore(test: TestCatalogEntity): Long

    @Insert(onConflict = OnConflictStrategy.ABORT)
    suspend fun insertTest(test: TestCatalogEntity): Long

    @Update
    suspend fun updateTest(test: TestCatalogEntity)

    @Query("DELETE FROM test_catalog WHERE id = :id")
    suspend fun deleteTestById(id: Long)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertParameters(params: List<TestParameterEntity>)

    @Query("DELETE FROM test_parameters WHERE test_id = :testId")
    suspend fun deleteParametersForTest(testId: Long)
}

@Dao
interface LabOrderDao {
    @Query("SELECT * FROM lab_orders ORDER BY id DESC")
    fun observeAllOrders(): Flow<List<LabOrderEntity>>

    @Query("SELECT * FROM lab_orders WHERE id = :id LIMIT 1")
    suspend fun findOrderById(id: Long): LabOrderEntity?

    @Query("SELECT * FROM order_results ORDER BY order_id ASC, test_id ASC, sort_order ASC, id ASC")
    fun observeAllResults(): Flow<List<OrderResultEntity>>

    @Query("SELECT * FROM order_results WHERE order_id = :orderId ORDER BY test_id ASC, sort_order ASC, id ASC")
    suspend fun getResultsForOrder(orderId: Long): List<OrderResultEntity>

    @Query("SELECT COUNT(*) FROM lab_orders")
    suspend fun countOrders(): Int

    @Query("SELECT COUNT(*) FROM order_results")
    suspend fun countResults(): Int

    @Query("SELECT MAX(id) FROM lab_orders")
    suspend fun maxOrderId(): Long?

    @Insert(onConflict = OnConflictStrategy.ABORT)
    suspend fun insertOrder(order: LabOrderEntity): Long

    @Update
    suspend fun updateOrder(order: LabOrderEntity)

    @Query("DELETE FROM lab_orders WHERE id = :id")
    suspend fun deleteOrderById(id: Long)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertResults(results: List<OrderResultEntity>)

    @Query("UPDATE order_results SET result_value = :value, flag = :flag WHERE id = :id")
    suspend fun updateResultValue(id: Long, value: String, flag: String)

    @Query("UPDATE lab_orders SET status = :status WHERE id = :orderId")
    suspend fun updateOrderStatus(orderId: Long, status: String)

    @Query("UPDATE lab_orders SET ref_by = :newName WHERE ref_by = :oldName")
    suspend fun renameDoctorReference(oldName: String, newName: String)
}

@Dao
interface LicenseKeyDao {
    @Query("SELECT * FROM license_keys ORDER BY id DESC")
    fun observeAll(): Flow<List<LicenseKeyEntity>>

    @Query("SELECT * FROM license_keys WHERE UPPER(license_key) = UPPER(:key) LIMIT 1")
    suspend fun findByKey(key: String): LicenseKeyEntity?

    @Query("SELECT COUNT(*) FROM license_keys")
    suspend fun count(): Int

    @Insert(onConflict = OnConflictStrategy.ABORT)
    suspend fun insert(entity: LicenseKeyEntity): Long

    @Query("UPDATE license_keys SET is_active = :active WHERE id = :id")
    suspend fun setActive(id: Long, active: Int)

    @Query("DELETE FROM license_keys WHERE id = :id")
    suspend fun deleteById(id: Long)
}

@Dao
interface ActivityLogDao {
    @Query("SELECT * FROM activity_logs ORDER BY id DESC LIMIT 100")
    fun observeRecent(): Flow<List<ActivityLogEntity>>

    @Query("SELECT COUNT(*) FROM activity_logs")
    suspend fun count(): Int

    @Insert
    suspend fun insert(log: ActivityLogEntity)
}
