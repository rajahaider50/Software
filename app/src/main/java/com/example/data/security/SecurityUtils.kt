package com.example.data.security

import java.security.MessageDigest
import java.security.SecureRandom
import java.text.DecimalFormat
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec

object SecurityUtils {
    private const val ITERATIONS = 10_000
    private const val KEY_LENGTH_BITS = 256
    private const val PREFIX = "pbkdf2"
    private val random = SecureRandom()
    private val KEY_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

    fun hashPassword(password: String): String {
        val salt = ByteArray(16)
        random.nextBytes(salt)
        val hash = pbkdf2(password, salt)
        return "$PREFIX$${salt.toHex()}$${hash.toHex()}"
    }

    fun verifyPassword(password: String, storedHash: String): Boolean {
        if (storedHash.isBlank()) return false
        val parts = storedHash.split("$")
        if (parts.size == 3 && parts[0] == PREFIX) {
            return runCatching {
                val salt = parts[1].hexToBytes()
                val expected = parts[2].hexToBytes()
                val computed = pbkdf2(password, salt)
                MessageDigest.isEqual(computed, expected)
            }.getOrDefault(false)
        }
        return false
    }

    private fun pbkdf2(password: String, salt: ByteArray): ByteArray {
        val spec = PBEKeySpec(password.toCharArray(), salt, ITERATIONS, KEY_LENGTH_BITS)
        return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).encoded
    }

    fun generateLicenseKey(days: Int, hours: Int): String {
        val totalTag = when {
            days > 0 && hours > 0 -> "${days}D${hours}H"
            days > 0 -> "${days}D"
            else -> "${hours}H"
        }
        val group = { len: Int ->
            buildString {
                repeat(len) { append(KEY_CHARS[random.nextInt(KEY_CHARS.length)]) }
            }
        }
        return "LAB-$totalTag-${group(4)}-${group(4)}-${group(4)}"
    }

    private fun ByteArray.toHex(): String = joinToString("") { "%02x".format(it) }

    private fun String.hexToBytes(): ByteArray {
        val len = length / 2
        return ByteArray(len) { i -> substring(i * 2, i * 2 + 2).toInt(16).toByte() }
    }
}

object LabFormats {
    private val moneyFormat = DecimalFormat("#,##0")

    fun formatRs(amount: Double): String {
        val rounded = Math.round(amount)
        return "Rs. ${moneyFormat.format(rounded)}"
    }

    fun formatAmountPlain(amount: Double): String {
        val rounded = Math.round(amount)
        return moneyFormat.format(rounded)
    }

    fun nowTimestamp(): String =
        SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US).format(Date())

    fun todayDdMmYyyy(): String =
        SimpleDateFormat("dd-MM-yyyy", Locale.US).format(Date())

    fun addTimeTimestamp(days: Int, hours: Int): String {
        val cal = Calendar.getInstance()
        cal.add(Calendar.DAY_OF_YEAR, days)
        cal.add(Calendar.HOUR_OF_DAY, hours)
        return SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US).format(cal.time)
    }

    fun isTimestampExpired(timestamp: String): Boolean {
        return runCatching {
            val fmt = SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US)
            val parsed = fmt.parse(timestamp) ?: return false
            parsed.before(Date())
        }.getOrDefault(false)
    }

    fun currentYearTwoDigits(): String =
        SimpleDateFormat("yy", Locale.US).format(Date())

    fun formatShortDate(ddMmYyyy: String): String {
        return if (ddMmYyyy.length >= 5) ddMmYyyy.substring(0, 5) else ddMmYyyy
    }
}
