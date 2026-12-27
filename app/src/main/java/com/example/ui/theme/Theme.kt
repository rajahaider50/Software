package com.example.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R

object HcColors {
    val Primary = Color(0xFF09677E)
    val Night = Color(0xFF06333F)
    val Ink = Color(0xFF0B3B45)
    val InkSoft = Color(0xFF4A6670)
    val Aqua = Color(0xFF22B3BE)
    val AquaSoft = Color(0xFFE3F6F8)
    val Coral = Color(0xFFFD7C41)
    val CoralInk = Color(0xFF3A1605)
    val CoralText = Color(0xFFB8481A)
    val Gold = Color(0xFFF8BC3C)
    val Canvas = Color(0xFFF4FAFB)
    val Surface = Color(0xFFFFFFFF)
    val GlassSurface = Color(0xD9FFFFFF)
    val Border = Color(0xFFD6E8EB)

    val Success = Color(0xFF067647)
    val SuccessSoft = Color(0xFFE6F6EE)
    val Warning = Color(0xFF8A5300)
    val WarningSoft = Color(0xFFFFF4DB)
    val High = Color(0xFFB42318)
    val HighSoft = Color(0xFFFEECEB)
    val Low = Color(0xFF1D4ED8)
    val LowSoft = Color(0xFFEAF0FF)
}

val FigtreeFamily = FontFamily(
    Font(R.font.figtree, FontWeight.Normal),
    Font(R.font.figtree, FontWeight.Medium),
    Font(R.font.figtree, FontWeight.SemiBold),
    Font(R.font.figtree, FontWeight.Bold)
)

val JetBrainsMonoFamily = FontFamily(
    Font(R.font.jetbrains_mono, FontWeight.Normal),
    Font(R.font.jetbrains_mono, FontWeight.SemiBold),
    Font(R.font.jetbrains_mono, FontWeight.Bold)
)

private val HomigoColorScheme = lightColorScheme(
    primary = HcColors.Primary,
    onPrimary = Color.White,
    primaryContainer = HcColors.AquaSoft,
    onPrimaryContainer = HcColors.Night,
    secondary = HcColors.Coral,
    onSecondary = HcColors.CoralInk,
    secondaryContainer = HcColors.WarningSoft,
    onSecondaryContainer = HcColors.Warning,
    tertiary = HcColors.Aqua,
    onTertiary = HcColors.Night,
    background = HcColors.Canvas,
    onBackground = HcColors.Ink,
    surface = HcColors.Surface,
    onSurface = HcColors.Ink,
    surfaceVariant = HcColors.AquaSoft,
    onSurfaceVariant = HcColors.InkSoft,
    outline = HcColors.Border,
    error = HcColors.High,
    onError = Color.White,
    errorContainer = HcColors.HighSoft,
    onErrorContainer = HcColors.High
)

val HomigoTypography = Typography(
    displaySmall = TextStyle(
        fontFamily = FigtreeFamily,
        fontWeight = FontWeight.Bold,
        fontSize = 28.sp,
        lineHeight = 34.sp,
        letterSpacing = (-0.4).sp
    ),
    headlineSmall = TextStyle(
        fontFamily = FigtreeFamily,
        fontWeight = FontWeight.Bold,
        fontSize = 22.sp,
        lineHeight = 28.sp,
        letterSpacing = (-0.2).sp
    ),
    titleLarge = TextStyle(
        fontFamily = FigtreeFamily,
        fontWeight = FontWeight.Bold,
        fontSize = 18.sp,
        lineHeight = 24.sp
    ),
    titleMedium = TextStyle(
        fontFamily = FigtreeFamily,
        fontWeight = FontWeight.SemiBold,
        fontSize = 15.sp,
        lineHeight = 21.sp
    ),
    bodyLarge = TextStyle(
        fontFamily = FigtreeFamily,
        fontWeight = FontWeight.Normal,
        fontSize = 14.sp,
        lineHeight = 20.sp
    ),
    bodyMedium = TextStyle(
        fontFamily = FigtreeFamily,
        fontWeight = FontWeight.Normal,
        fontSize = 13.sp,
        lineHeight = 18.sp
    ),
    labelLarge = TextStyle(
        fontFamily = FigtreeFamily,
        fontWeight = FontWeight.SemiBold,
        fontSize = 13.sp,
        lineHeight = 18.sp
    ),
    labelMedium = TextStyle(
        fontFamily = FigtreeFamily,
        fontWeight = FontWeight.SemiBold,
        fontSize = 12.sp,
        lineHeight = 16.sp
    ),
    labelSmall = TextStyle(
        fontFamily = FigtreeFamily,
        fontWeight = FontWeight.SemiBold,
        fontSize = 11.sp,
        lineHeight = 14.sp
    )
)

val HomigoShapes = Shapes(
    small = RoundedCornerShape(10.dp),
    medium = RoundedCornerShape(14.dp),
    large = RoundedCornerShape(20.dp),
    extraLarge = RoundedCornerShape(28.dp)
)

@Composable
fun HomigoCareTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = HomigoColorScheme,
        typography = HomigoTypography,
        shapes = HomigoShapes,
        content = content
    )
}
