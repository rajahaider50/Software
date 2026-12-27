package com.example.ui.screens

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.widget.Toast
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Assignment
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.Description
import androidx.compose.material.icons.rounded.Save
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.data.local.LabOrderEntity
import com.example.data.local.OrderResultEntity
import com.example.data.model.AutoFlagger
import com.example.data.model.LabSettingsModel
import com.example.ui.components.EmptyStatePanel
import com.example.ui.components.HcAccentButton
import com.example.ui.components.HcPrimaryButton
import com.example.ui.components.HcSecondaryButton
import com.example.ui.components.HcSelectChip
import com.example.ui.components.HcSolidCard
import com.example.ui.components.HcTextField
import com.example.ui.components.PageHeader
import com.example.ui.components.StatusChip
import com.example.ui.theme.HcColors
import com.example.ui.theme.JetBrainsMonoFamily
import com.example.util.PdfReportGenerator

@Composable
fun ResultsScreen(
    orders: List<LabOrderEntity>,
    activeOrderId: Long?,
    settings: LabSettingsModel,
    onSelectOrder: (Long) -> Unit,
    onLoadOrderDetails: suspend (Long) -> Pair<LabOrderEntity?, List<OrderResultEntity>>,
    onSaveResults: (LabOrderEntity, List<OrderResultEntity>, String, Boolean) -> Unit,
    onOpenPreview: (LabOrderEntity, List<OrderResultEntity>) -> Unit,
    onGoToBooking: () -> Unit
) {
    val context = LocalContext.current
    var queueSearch by remember { mutableStateOf("") }
    var pendingOnly by remember { mutableStateOf(false) }
    var currentOrder by remember { mutableStateOf<LabOrderEntity?>(null) }
    val rows = remember { mutableStateListOf<OrderResultEntity>() }

    LaunchedEffect(activeOrderId, orders) {
        if (activeOrderId == null) {
            currentOrder = null
            rows.clear()
        } else {
            val (ord, resRows) = onLoadOrderDetails(activeOrderId)
            currentOrder = ord
            rows.clear()
            rows.addAll(resRows)
        }
    }

    val filteredQueue = remember(orders, queueSearch, pendingOnly) {
        val q = queueSearch.trim().lowercase()
        orders.filter { o ->
            if (pendingOnly && o.status == "Completed") return@filter false
            if (q.isEmpty()) true else "${o.labNo} ${o.patientName} ${o.phone} ${o.refBy}".lowercase().contains(q)
        }
    }

    val filledCount = rows.count { it.resultValue.isNotBlank() }
    val flagCount = rows.count { it.flag in setOf("HIGH", "LOW", "ABNORMAL") }

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        item {
            PageHeader(
                title = "Result Entry & A4 PDF",
                subtitle = "Solid crisp surface with automatic HIGH / LOW / ABNORMAL flagging."
            )
        }

        // Order Queue Selector Strip
        item {
            HcSolidCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Lab Orders Queue", style = MaterialTheme.typography.titleMedium, color = HcColors.Ink)
                    HcSelectChip(
                        label = if (pendingOnly) "Pending Only ✓" else "All Orders",
                        selected = pendingOnly,
                        onClick = { pendingOnly = !pendingOnly }
                    )
                }
                Spacer(Modifier.height(10.dp))
                HcTextField(
                    value = queueSearch,
                    onValueChange = { queueSearch = it },
                    label = "Filter Queue",
                    placeholder = "Search Lab ID or patient..."
                )
                Spacer(Modifier.height(10.dp))
                if (filteredQueue.isEmpty()) {
                    Text("No orders match the current filter.", style = MaterialTheme.typography.bodyMedium, color = HcColors.InkSoft)
                } else {
                    Row(
                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        filteredQueue.take(15).forEach { ord ->
                            val isSelected = ord.id == activeOrderId
                            Surface(
                                shape = RoundedCornerShape(14.dp),
                                color = if (isSelected) HcColors.AquaSoft else HcColors.Canvas,
                                border = BorderStroke(if (isSelected) 2.dp else 1.dp, if (isSelected) HcColors.Primary else HcColors.Border),
                                modifier = Modifier
                                    .width(190.dp)
                                    .clip(RoundedCornerShape(14.dp))
                                    .clickable { onSelectOrder(ord.id) }
                            ) {
                                Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Text(
                                            ord.labNo,
                                            fontFamily = JetBrainsMonoFamily,
                                            style = MaterialTheme.typography.labelMedium,
                                            color = HcColors.Primary
                                        )
                                        StatusChip(ord.status)
                                    }
                                    Text(ord.patientName, style = MaterialTheme.typography.labelLarge, color = HcColors.Ink, maxLines = 1)
                                    Text(ord.reportingDate, style = MaterialTheme.typography.labelSmall, color = HcColors.InkSoft)
                                }
                            }
                        }
                    }
                }
            }
        }

        val order = currentOrder
        if (order == null) {
            item {
                EmptyStatePanel(
                    icon = Icons.Rounded.Assignment,
                    title = "No Patient Order Selected",
                    subtitle = "Select an order from the queue above or create a new patient booking.",
                    ctaLabel = if (orders.isEmpty()) "New Patient Booking" else null,
                    onCtaClick = if (orders.isEmpty()) onGoToBooking else null
                )
            }
        } else {
            // Order Header Strip
            item {
                HcSolidCard(padding = 14.dp) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                "${order.labNo} · ${order.patientName}",
                                style = MaterialTheme.typography.titleMedium,
                                color = HcColors.Ink
                            )
                            Text(
                                "${order.ageText} / ${order.gender} · Ref: ${order.refBy} · ${order.specimen}",
                                style = MaterialTheme.typography.labelSmall,
                                color = HcColors.InkSoft
                            )
                        }
                        StatusChip(order.status)
                    }
                    Spacer(Modifier.height(10.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Surface(shape = RoundedCornerShape(50), color = HcColors.Canvas) {
                            Text(
                                "Progress: $filledCount/${rows.size}",
                                fontFamily = JetBrainsMonoFamily,
                                style = MaterialTheme.typography.labelSmall,
                                color = HcColors.Ink,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                            )
                        }
                        Surface(
                            shape = RoundedCornerShape(50),
                            color = if (flagCount > 0) HcColors.HighSoft else HcColors.SuccessSoft
                        ) {
                            Text(
                                "$flagCount Flag(s)",
                                fontFamily = JetBrainsMonoFamily,
                                fontWeight = FontWeight.Bold,
                                style = MaterialTheme.typography.labelSmall,
                                color = if (flagCount > 0) HcColors.High else HcColors.Success,
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                            )
                        }
                    }
                }
            }

            // Parameter Groups
            val grouped = rows.withIndex().groupBy { it.value.testId }
            grouped.values.forEach { indexedGroup ->
                val testName = indexedGroup.first().value.testName
                val testNote = indexedGroup.first().value.testNote
                item(key = "test_${indexedGroup.first().value.testId}") {
                    HcSolidCard {
                        Text(testName, style = MaterialTheme.typography.titleMedium, color = HcColors.Primary)
                        if (testNote.isNotBlank()) {
                            Text(testNote, style = MaterialTheme.typography.labelSmall, color = HcColors.InkSoft)
                        }
                        Spacer(Modifier.height(10.dp))
                        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            indexedGroup.forEachIndexed { localIdx, indexed ->
                                val row = indexed.value
                                val globalIdx = indexed.index
                                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth(),
                                        horizontalArrangement = Arrangement.SpaceBetween,
                                        verticalAlignment = Alignment.CenterVertically
                                    ) {
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(row.paramName, style = MaterialTheme.typography.labelLarge, color = HcColors.Ink)
                                            Text(
                                                "Normal: ${row.normalRange.ifBlank { "-" }} ${if (row.unit.isNotBlank()) "(${row.unit})" else ""}",
                                                style = MaterialTheme.typography.labelSmall,
                                                color = HcColors.InkSoft
                                            )
                                        }
                                        if (row.flag.isNotBlank()) {
                                            StatusChip(row.flag)
                                        }
                                    }

                                    HcTextField(
                                        value = row.resultValue,
                                        onValueChange = { nextVal ->
                                            val autoFlag = AutoFlagger.computeFlag(
                                                nextVal, row.minVal, row.maxVal, row.flag
                                            )
                                            rows[globalIdx] = row.copy(resultValue = nextVal, flag = autoFlag)
                                        },
                                        label = "Result (${row.unit.ifBlank { "value" }})",
                                        placeholder = "Enter value...",
                                        mono = true
                                    )

                                    Row(
                                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                                    ) {
                                        listOf("" to "Auto", "NORMAL" to "NORMAL", "HIGH" to "HIGH", "LOW" to "LOW", "ABNORMAL" to "ABNORMAL").forEach { (code, label) ->
                                            HcSelectChip(
                                                label = label,
                                                selected = row.flag == code,
                                                onClick = { rows[globalIdx] = row.copy(flag = code) }
                                            )
                                        }
                                    }
                                }
                                if (localIdx < indexedGroup.lastIndex) {
                                    HorizontalDivider(color = HcColors.Border.copy(alpha = 0.6f))
                                }
                            }
                        }
                    }
                }
            }

            // Action Buttons
            item {
                HcSolidCard {
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                            HcSecondaryButton(
                                text = "WhatsApp",
                                icon = Icons.Rounded.ContentCopy,
                                onClick = {
                                    val summary = PdfReportGenerator.buildWhatsAppSummary(
                                        order, rows.toList(), settings.entity.labName
                                    )
                                    val cb = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                                    cb.setPrimaryClip(ClipData.newPlainText("Homigo Lab Report", summary))
                                    Toast.makeText(context, "Report summary copied for WhatsApp", Toast.LENGTH_SHORT).show()
                                },
                                modifier = Modifier.weight(1f)
                            )
                            HcSecondaryButton(
                                text = "Preview",
                                icon = Icons.Rounded.Visibility,
                                onClick = { onOpenPreview(order, rows.toList()) },
                                modifier = Modifier.weight(1f)
                            )
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                            HcSecondaryButton(
                                text = "Save Draft",
                                icon = Icons.Rounded.Save,
                                onClick = { onSaveResults(order, rows.toList(), "Pending", false) },
                                modifier = Modifier.weight(1f)
                            )
                            HcPrimaryButton(
                                text = "Complete",
                                icon = Icons.Rounded.CheckCircle,
                                onClick = { onSaveResults(order, rows.toList(), "Completed", false) },
                                modifier = Modifier.weight(1f)
                            )
                        }
                        HcAccentButton(
                            text = "Save & Export A4 PDF",
                            icon = Icons.Rounded.Description,
                            onClick = { onSaveResults(order, rows.toList(), "Completed", true) },
                            modifier = Modifier.fillMaxWidth(),
                            tag = "results_export_pdf_btn"
                        )
                    }
                }
            }
        }
    }
}
