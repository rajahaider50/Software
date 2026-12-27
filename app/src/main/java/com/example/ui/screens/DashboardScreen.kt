package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AccountBalanceWallet
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Assignment
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.History
import androidx.compose.material.icons.rounded.MedicalServices
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material.icons.rounded.TrendingUp
import androidx.compose.material.icons.rounded.Warning
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.model.DashboardMetrics
import com.example.data.model.TrendPoint
import com.example.data.security.LabFormats
import com.example.ui.LabDestination
import com.example.ui.components.AnimatedMoneyCounter
import com.example.ui.components.EmptyStatePanel
import com.example.ui.components.HcAccentButton
import com.example.ui.components.HcGlassCard
import com.example.ui.components.HcSecondaryButton
import com.example.ui.components.HcSolidCard
import com.example.ui.components.PageHeader
import com.example.ui.components.StatusChip
import com.example.ui.theme.HcColors
import com.example.ui.theme.JetBrainsMonoFamily
import java.util.Calendar
import java.util.Locale
import kotlin.math.max

@Composable
fun DashboardScreen(
    metrics: DashboardMetrics,
    onNavigate: (LabDestination) -> Unit,
    onOpenOrder: (Long) -> Unit
) {
    var selectedDayKey by remember { mutableStateOf<String?>(null) }

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        item {
            PageHeader(
                title = "Clinical Operations",
                subtitle = "Billing, 10-day spline, monthly target & queue",
                trailing = {
                    HcAccentButton(
                        text = "New Booking",
                        icon = Icons.Rounded.Add,
                        onClick = { onNavigate(LabDestination.Booking) },
                        tag = "dashboard_new_booking_btn"
                    )
                }
            )
        }

        // 2x2 Glass Hero KPI Grid
        item {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.fillMaxWidth()) {
                    KpiHeroCard(
                        label = "Net Billing",
                        value = metrics.netBilling,
                        isCurrency = true,
                        sub = "Disc ${LabFormats.formatRs(metrics.totalDiscount)}",
                        icon = Icons.Rounded.AccountBalanceWallet,
                        iconBg = HcColors.AquaSoft,
                        iconTint = HcColors.Primary,
                        modifier = Modifier.weight(1f)
                    )
                    KpiHeroCard(
                        label = "Cash Collected",
                        value = metrics.totalCollected,
                        isCurrency = true,
                        sub = if (metrics.pendingDue > 0.5) "Due ${LabFormats.formatRs(metrics.pendingDue)}" else "All settled",
                        icon = Icons.Rounded.TrendingUp,
                        iconBg = HcColors.SuccessSoft,
                        iconTint = HcColors.Success,
                        modifier = Modifier.weight(1f)
                    )
                }
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp), modifier = Modifier.fillMaxWidth()) {
                    KpiHeroCard(
                        label = "Lab Orders",
                        value = metrics.totalOrders.toDouble(),
                        isCurrency = false,
                        sub = "${metrics.completedOrders} done · ${metrics.pendingOrders} pending",
                        icon = Icons.Rounded.Assignment,
                        iconBg = HcColors.AquaSoft,
                        iconTint = HcColors.Primary,
                        modifier = Modifier.weight(1f)
                    )
                    KpiHeroCard(
                        label = "Abnormal Flags",
                        value = metrics.abnormalFlags.toDouble(),
                        isCurrency = false,
                        suffix = " Flags",
                        sub = "${metrics.totalTestsCatalog} tests · ${metrics.activeDoctors} Drs",
                        icon = Icons.Rounded.Warning,
                        iconBg = if (metrics.abnormalFlags > 0) HcColors.HighSoft else HcColors.WarningSoft,
                        iconTint = if (metrics.abnormalFlags > 0) HcColors.High else HcColors.Warning,
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }

        // 10-Day Billing & Collection Spline Chart
        item {
            HcSolidCard {
                Text("Billing, Moving Avg & Collection Trend", style = MaterialTheme.typography.titleMedium, color = HcColors.Ink)
                Text("Last 10 reporting days", style = MaterialTheme.typography.labelSmall, color = HcColors.InkSoft)
                Spacer(Modifier.height(10.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                    LegendDot("Net Billed", HcColors.Primary)
                    LegendDot("Collected", HcColors.Aqua)
                    LegendDot("Moving Avg", HcColors.Gold)
                }
                Spacer(Modifier.height(14.dp))
                if (metrics.revenueTrend.isEmpty()) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(140.dp)
                            .clip(RoundedCornerShape(14.dp))
                            .background(HcColors.Canvas),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            "Book a patient order to populate trend charts.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = HcColors.InkSoft
                        )
                    }
                } else {
                    RevenueTrendChart(
                        points = metrics.revenueTrend,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(180.dp)
                    )
                    Spacer(Modifier.height(8.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        metrics.revenueTrend.take(6).forEach { pt ->
                            Text(
                                text = LabFormats.formatShortDate(pt.date),
                                fontFamily = JetBrainsMonoFamily,
                                fontSize = 10.sp,
                                color = HcColors.InkSoft
                            )
                        }
                    }
                }
            }
        }

        // Monthly Revenue Target & Completion Donut
        item {
            HcSolidCard {
                Text("Monthly Revenue Target", style = MaterialTheme.typography.titleMedium, color = HcColors.Ink)
                Spacer(Modifier.height(10.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.Bottom
                ) {
                    Text(
                        "${metrics.targetProgressPct}%",
                        fontFamily = JetBrainsMonoFamily,
                        fontWeight = FontWeight.Bold,
                        fontSize = 26.sp,
                        color = HcColors.Ink
                    )
                    Text(
                        "${LabFormats.formatRs(metrics.netBilling)} / ${LabFormats.formatRs(metrics.monthlyTarget)}",
                        fontFamily = JetBrainsMonoFamily,
                        style = MaterialTheme.typography.labelMedium,
                        color = HcColors.InkSoft
                    )
                }
                Spacer(Modifier.height(8.dp))
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(10.dp)
                        .clip(RoundedCornerShape(50))
                        .background(HcColors.AquaSoft)
                ) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth((metrics.targetProgressPct / 100f).coerceIn(0f, 1f))
                            .height(10.dp)
                            .clip(RoundedCornerShape(50))
                            .background(Brush.horizontalGradient(listOf(HcColors.Night, HcColors.Primary, HcColors.Aqua)))
                    )
                }

                Spacer(Modifier.height(16.dp))
                HorizontalDivider(color = HcColors.Border)
                Spacer(Modifier.height(14.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(20.dp)
                ) {
                    CompletionDonut(
                        deliveredPct = metrics.deliveredPct,
                        modifier = Modifier.size(88.dp)
                    )
                    Column(
                        modifier = Modifier.weight(1f),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        StatMiniRow(Icons.Rounded.CheckCircle, "Completed", "${metrics.completedOrders}", HcColors.Success)
                        StatMiniRow(Icons.Rounded.Schedule, "Pending", "${metrics.pendingOrders}", HcColors.Warning)
                        StatMiniRow(Icons.Rounded.MedicalServices, "Unique Patients", "${metrics.uniquePatients}", HcColors.Primary)
                    }
                }
            }
        }

        // Diagnostic Calendar
        item {
            HcSolidCard {
                val cal = remember { Calendar.getInstance() }
                val monthLabel = remember {
                    cal.getDisplayName(Calendar.MONTH, Calendar.LONG, Locale.US).orEmpty() +
                        " " + cal.get(Calendar.YEAR)
                }
                val daysInMonth = remember { cal.getActualMaximum(Calendar.DAY_OF_MONTH) }
                val today = remember { cal.get(Calendar.DAY_OF_MONTH) }
                val monthNum = remember { cal.get(Calendar.MONTH) + 1 }
                val yearNum = remember { cal.get(Calendar.YEAR) }
                val firstWeekday = remember {
                    Calendar.getInstance().apply {
                        set(Calendar.DAY_OF_MONTH, 1)
                    }.get(Calendar.DAY_OF_WEEK) - 1
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column {
                        Text("Diagnostic Calendar", style = MaterialTheme.typography.titleMedium, color = HcColors.Ink)
                        Text(monthLabel, style = MaterialTheme.typography.labelSmall, color = HcColors.InkSoft)
                    }
                    Icon(Icons.Rounded.CalendarMonth, contentDescription = null, tint = HcColors.Primary)
                }
                Spacer(Modifier.height(10.dp))
                Row(modifier = Modifier.fillMaxWidth()) {
                    listOf("Su", "Mo", "Tu", "We", "Th", "Fr", "Sa").forEach { d ->
                        Text(
                            d,
                            modifier = Modifier.weight(1f),
                            textAlign = TextAlign.Center,
                            style = MaterialTheme.typography.labelSmall,
                            color = HcColors.InkSoft
                        )
                    }
                }
                Spacer(Modifier.height(6.dp))
                val totalCells = firstWeekday + daysInMonth
                val rows = (totalCells + 6) / 7
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    repeat(rows) { r ->
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                            repeat(7) { c ->
                                val idx = r * 7 + c
                                val day = idx - firstWeekday + 1
                                if (day in 1..daysInMonth) {
                                    val key = "%02d-%02d-%04d".format(day, monthNum, yearNum)
                                    val count = metrics.datesWithOrders[key] ?: 0
                                    val isSel = selectedDayKey == key
                                    val bg = when {
                                        isSel -> HcColors.Coral
                                        count > 0 -> HcColors.Primary
                                        day == today -> HcColors.AquaSoft
                                        else -> Color.Transparent
                                    }
                                    val fg = when {
                                        isSel -> HcColors.CoralInk
                                        count > 0 -> Color.White
                                        day == today -> HcColors.Primary
                                        else -> HcColors.Ink
                                    }
                                    Box(
                                        modifier = Modifier
                                            .weight(1f)
                                            .height(34.dp)
                                            .clip(RoundedCornerShape(8.dp))
                                            .background(bg)
                                            .clickable { selectedDayKey = key },
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Text(
                                            "$day",
                                            fontFamily = JetBrainsMonoFamily,
                                            fontSize = 11.sp,
                                            fontWeight = FontWeight.SemiBold,
                                            color = fg
                                        )
                                    }
                                } else {
                                    Spacer(modifier = Modifier.weight(1f))
                                }
                            }
                        }
                    }
                }
                Spacer(Modifier.height(10.dp))
                Surface(
                    shape = RoundedCornerShape(10.dp),
                    color = HcColors.Canvas,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    val info = selectedDayKey?.let { key ->
                        "$key: ${metrics.datesWithOrders[key] ?: 0} recorded order(s)"
                    } ?: "Teal dates highlight active reporting days. Tap any date to inspect."
                    Text(
                        info,
                        style = MaterialTheme.typography.labelSmall,
                        color = HcColors.InkSoft,
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 8.dp)
                    )
                }
            }
        }

        // Department Volume & Top Doctors
        if (metrics.categoryBreakdown.isNotEmpty() || metrics.topDoctors.isNotEmpty()) {
            item {
                HcSolidCard {
                    Text("Department Workload", style = MaterialTheme.typography.titleMedium, color = HcColors.Ink)
                    Spacer(Modifier.height(10.dp))
                    val maxCat = max(1, metrics.categoryBreakdown.maxOfOrNull { it.count } ?: 1)
                    if (metrics.categoryBreakdown.isEmpty()) {
                        Text("No ordered panels yet.", style = MaterialTheme.typography.bodyMedium, color = HcColors.InkSoft)
                    } else {
                        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            metrics.categoryBreakdown.forEach { cat ->
                                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween
                                    ) {
                                        Text(cat.category, style = MaterialTheme.typography.labelMedium, color = HcColors.Ink)
                                        Text(
                                            "${cat.count} tests",
                                            fontFamily = JetBrainsMonoFamily,
                                            style = MaterialTheme.typography.labelSmall,
                                            color = HcColors.InkSoft
                                        )
                                    }
                                    Box(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .height(8.dp)
                                            .clip(RoundedCornerShape(50))
                                            .background(HcColors.AquaSoft)
                                    ) {
                                        Box(
                                            modifier = Modifier
                                                .fillMaxWidth((cat.count.toFloat() / maxCat).coerceIn(0.06f, 1f))
                                                .height(8.dp)
                                                .clip(RoundedCornerShape(50))
                                                .background(HcColors.Primary)
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        // Recent Activity Feed
        item {
            HcSolidCard {
                Text("Live Laboratory Activity", style = MaterialTheme.typography.titleMedium, color = HcColors.Ink)
                Spacer(Modifier.height(10.dp))
                if (metrics.activities.isEmpty()) {
                    Text(
                        "Recent bookings, payments, and result saves appear here.",
                        style = MaterialTheme.typography.bodyMedium,
                        color = HcColors.InkSoft
                    )
                } else {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        metrics.activities.take(6).forEach { act ->
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = HcColors.Canvas,
                                border = BorderStroke(1.dp, HcColors.Border),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    modifier = Modifier.padding(12.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(act.title, style = MaterialTheme.typography.labelMedium, color = HcColors.Ink, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                        if (act.detail.isNotBlank()) {
                                            Text(act.detail, style = MaterialTheme.typography.labelSmall, color = HcColors.InkSoft, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                        }
                                    }
                                    Spacer(Modifier.width(8.dp))
                                    Text(
                                        act.createdAt.drop(11).take(5),
                                        fontFamily = JetBrainsMonoFamily,
                                        style = MaterialTheme.typography.labelSmall,
                                        color = HcColors.InkSoft
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        // Recent Orders
        item {
            if (metrics.recentOrders.isEmpty()) {
                EmptyStatePanel(
                    icon = Icons.Rounded.Assignment,
                    title = "No Patient Orders Yet",
                    subtitle = "Book your first diagnostic panel to start tracking results, billing, and A4 reports.",
                    ctaLabel = "Create First Booking",
                    onCtaClick = { onNavigate(LabDestination.Booking) }
                )
            } else {
                HcSolidCard {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Recent Laboratory Orders", style = MaterialTheme.typography.titleMedium, color = HcColors.Ink)
                        HcSecondaryButton(
                            text = "History",
                            icon = Icons.Rounded.History,
                            onClick = { onNavigate(LabDestination.History) }
                        )
                    }
                    Spacer(Modifier.height(10.dp))
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        metrics.recentOrders.take(6).forEach { ord ->
                            val net = max(0.0, ord.totalFee - ord.discount)
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = HcColors.Canvas,
                                border = BorderStroke(1.dp, HcColors.Border),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(12.dp))
                                    .clickable { onOpenOrder(ord.id) }
                            ) {
                                Row(
                                    modifier = Modifier.padding(12.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Row(
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                                        ) {
                                            Text(
                                                ord.labNo,
                                                fontFamily = JetBrainsMonoFamily,
                                                style = MaterialTheme.typography.labelMedium,
                                                color = HcColors.Primary
                                            )
                                            StatusChip(ord.status)
                                        }
                                        Spacer(Modifier.height(2.dp))
                                        Text(ord.patientName, style = MaterialTheme.typography.titleMedium, color = HcColors.Ink)
                                        Text("${ord.refBy} · ${ord.reportingDate}", style = MaterialTheme.typography.labelSmall, color = HcColors.InkSoft)
                                    }
                                    Text(
                                        LabFormats.formatRs(net),
                                        fontFamily = JetBrainsMonoFamily,
                                        fontWeight = FontWeight.Bold,
                                        style = MaterialTheme.typography.labelLarge,
                                        color = HcColors.Ink
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun KpiHeroCard(
    label: String,
    value: Double,
    isCurrency: Boolean,
    sub: String,
    icon: ImageVector,
    iconBg: Color,
    iconTint: Color,
    modifier: Modifier = Modifier,
    suffix: String = ""
) {
    HcGlassCard(modifier = modifier, padding = 14.dp) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.Top
        ) {
            Text(
                label,
                style = MaterialTheme.typography.labelMedium,
                color = HcColors.InkSoft,
                modifier = Modifier.weight(1f),
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            Box(
                modifier = Modifier
                    .size(34.dp)
                    .clip(RoundedCornerShape(10.dp))
                    .background(iconBg),
                contentAlignment = Alignment.Center
            ) {
                Icon(icon, contentDescription = null, tint = iconTint, modifier = Modifier.size(18.dp))
            }
        }
        Spacer(Modifier.height(8.dp))
        AnimatedMoneyCounter(targetValue = value, isCurrency = isCurrency, suffix = suffix)
        Spacer(Modifier.height(4.dp))
        Text(sub, style = MaterialTheme.typography.labelSmall, color = HcColors.InkSoft, maxLines = 1, overflow = TextOverflow.Ellipsis)
    }
}

@Composable
private fun LegendDot(label: String, color: Color) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
        Box(modifier = Modifier.size(9.dp).clip(RoundedCornerShape(3.dp)).background(color))
        Text(label, style = MaterialTheme.typography.labelSmall, color = HcColors.InkSoft)
    }
}

@Composable
private fun StatMiniRow(icon: ImageVector, label: String, value: String, tint: Color) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            Icon(icon, contentDescription = null, tint = tint, modifier = Modifier.size(16.dp))
            Text(label, style = MaterialTheme.typography.labelMedium, color = HcColors.InkSoft)
        }
        Text(
            value,
            fontFamily = JetBrainsMonoFamily,
            fontWeight = FontWeight.Bold,
            style = MaterialTheme.typography.labelLarge,
            color = HcColors.Ink
        )
    }
}

@Composable
private fun CompletionDonut(deliveredPct: Int, modifier: Modifier = Modifier) {
    Box(modifier = modifier, contentAlignment = Alignment.Center) {
        Canvas(modifier = Modifier.matchParentSize()) {
            val stroke = 11.dp.toPx()
            drawArc(
                color = HcColors.WarningSoft,
                startAngle = 0f,
                sweepAngle = 360f,
                useCenter = false,
                style = Stroke(width = stroke, cap = StrokeCap.Round)
            )
            drawArc(
                color = HcColors.Success,
                startAngle = -90f,
                sweepAngle = (deliveredPct / 100f).coerceIn(0f, 1f) * 360f,
                useCenter = false,
                style = Stroke(width = stroke, cap = StrokeCap.Round)
            )
        }
        Text(
            "$deliveredPct%",
            fontFamily = JetBrainsMonoFamily,
            fontWeight = FontWeight.Bold,
            style = MaterialTheme.typography.titleMedium,
            color = HcColors.Ink
        )
    }
}

@Composable
private fun RevenueTrendChart(points: List<TrendPoint>, modifier: Modifier = Modifier) {
    Canvas(modifier = modifier) {
        val w = size.width
        val h = size.height
        val padX = 16f
        val padY = 16f
        val innerW = w - padX * 2f
        val innerH = h - padY * 2f
        val maxVal = max(1000.0, points.maxOf { max(it.net, max(it.collected, it.movingAvg)) })

        // Gridlines
        for (i in 0..4) {
            val y = padY + innerH * (i / 4f)
            drawLine(
                color = HcColors.Border,
                start = Offset(padX, y),
                end = Offset(w - padX, y),
                strokeWidth = 1.5f,
                pathEffect = PathEffect.dashPathEffect(floatArrayOf(8f, 8f))
            )
        }

        val coords = points.mapIndexed { idx, p ->
            val x = if (points.size <= 1) padX + innerW / 2f else padX + (idx.toFloat() / (points.size - 1)) * innerW
            val yNet = padY + innerH - (p.net / maxVal).toFloat() * innerH
            val yCol = padY + innerH - (p.collected / maxVal).toFloat() * innerH
            val yAvg = padY + innerH - (p.movingAvg / maxVal).toFloat() * innerH
            Triple(x, yNet, Pair(yCol, yAvg))
        }

        // Collected Bars
        coords.forEach { (x, _, pair) ->
            val yCol = pair.first
            val barW = 20f
            drawRoundRect(
                color = HcColors.Aqua.copy(alpha = 0.34f),
                topLeft = Offset(x - barW / 2f, yCol),
                size = Size(barW, max(4f, padY + innerH - yCol)),
                cornerRadius = CornerRadius(6f, 6f)
            )
        }

        // Moving Avg Dashed Gold Line
        if (coords.size > 1) {
            val avgPath = Path().apply {
                coords.forEachIndexed { idx, c ->
                    if (idx == 0) moveTo(c.first, c.third.second) else lineTo(c.first, c.third.second)
                }
            }
            drawPath(
                path = avgPath,
                color = HcColors.Gold,
                style = Stroke(
                    width = 3.5f,
                    cap = StrokeCap.Round,
                    pathEffect = PathEffect.dashPathEffect(floatArrayOf(12f, 10f))
                )
            )
        }

        // Net Billed Line + Area
        val linePath = Path().apply {
            coords.forEachIndexed { idx, c ->
                if (idx == 0) moveTo(c.first, c.second) else lineTo(c.first, c.second)
            }
        }
        val areaPath = Path().apply {
            addPath(linePath)
            lineTo(coords.last().first, padY + innerH)
            lineTo(coords.first().first, padY + innerH)
            close()
        }
        drawPath(
            path = areaPath,
            brush = Brush.verticalGradient(
                colors = listOf(HcColors.Aqua.copy(alpha = 0.28f), Color.Transparent)
            )
        )
        drawPath(
            path = linePath,
            color = HcColors.Primary,
            style = Stroke(width = 4.5f, cap = StrokeCap.Round, join = StrokeJoin.Round)
        )

        // Points
        coords.forEach { (x, yNet, _) ->
            drawCircle(color = Color.White, radius = 8f, center = Offset(x, yNet))
            drawCircle(color = HcColors.Primary, radius = 5.5f, center = Offset(x, yNet))
        }
    }
}
