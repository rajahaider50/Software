package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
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
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AccountBalanceWallet
import androidx.compose.material.icons.rounded.Assignment
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Description
import androidx.compose.material.icons.rounded.EditNote
import androidx.compose.material.icons.rounded.FileDownload
import androidx.compose.material.icons.rounded.History
import androidx.compose.material.icons.rounded.People
import androidx.compose.material.icons.rounded.Print
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.example.data.local.LabOrderEntity
import com.example.data.model.BookingPrefill
import com.example.data.model.PatientSummary
import com.example.data.security.LabFormats
import com.example.ui.components.EmptyStatePanel
import com.example.ui.components.HcAccentButton
import com.example.ui.components.HcGlassCard
import com.example.ui.components.HcPrimaryButton
import com.example.ui.components.HcSecondaryButton
import com.example.ui.components.HcSelectChip
import com.example.ui.components.HcSolidCard
import com.example.ui.components.HcTextField
import com.example.ui.components.PageHeader
import com.example.ui.components.StatusChip
import com.example.ui.theme.HcColors
import com.example.ui.theme.JetBrainsMonoFamily
import kotlin.math.max

@Composable
fun PatientsScreen(
    patients: List<PatientSummary>,
    onOpenOrder: (Long) -> Unit,
    onCollectPayment: (LabOrderEntity) -> Unit,
    onRebook: (BookingPrefill) -> Unit,
    onGoToBooking: () -> Unit
) {
    var query by remember { mutableStateOf("") }
    var duesOnly by remember { mutableStateOf(false) }

    val filtered = remember(patients, query, duesOnly) {
        val q = query.trim().lowercase()
        patients.filter { p ->
            if (duesOnly && p.pendingDue <= 0.5) return@filter false
            q.isEmpty() || "${p.patientName} ${p.phone} ${p.latestLabNo} ${p.refBy}".lowercase().contains(q)
        }
    }

    val totalPaid = filtered.sumOf { it.totalPaid }
    val totalDue = filtered.sumOf { it.pendingDue }

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            PageHeader(
                title = "Patients & Dues",
                subtitle = "Repeat visits, cumulative billing & balance settlement"
            )
        }

        item {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                HcGlassCard(modifier = Modifier.weight(1f), padding = 14.dp) {
                    Text("Patients", style = MaterialTheme.typography.labelSmall, color = HcColors.InkSoft)
                    Text("${filtered.size}", fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleLarge, color = HcColors.Ink)
                }
                HcGlassCard(modifier = Modifier.weight(1f), padding = 14.dp) {
                    Text("Collected", style = MaterialTheme.typography.labelSmall, color = HcColors.InkSoft)
                    Text(LabFormats.formatRs(totalPaid), fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium, color = HcColors.Success)
                }
                HcGlassCard(modifier = Modifier.weight(1f), padding = 14.dp) {
                    Text("Due", style = MaterialTheme.typography.labelSmall, color = HcColors.InkSoft)
                    Text(LabFormats.formatRs(totalDue), fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.titleMedium, color = HcColors.Warning)
                }
            }
        }

        item {
            HcSolidCard(padding = 14.dp) {
                HcTextField(
                    value = query,
                    onValueChange = { query = it },
                    label = "Search Patients",
                    placeholder = "Name, phone, Lab ID, doctor...",
                    leadingIcon = { Icon(Icons.Rounded.Search, null, tint = HcColors.InkSoft) }
                )
                Spacer(Modifier.height(10.dp))
                HcSelectChip(
                    label = if (duesOnly) "Pending Dues Only ✓" else "Filter: Pending Dues",
                    selected = duesOnly,
                    onClick = { duesOnly = !duesOnly }
                )
            }
        }

        if (filtered.isEmpty()) {
            item {
                EmptyStatePanel(
                    icon = Icons.Rounded.People,
                    title = if (patients.isEmpty()) "No Patients Registered" else "No Matching Patients",
                    subtitle = if (patients.isEmpty()) "Patients appear automatically after creating a booking." else "Try clearing your search or due balance filter.",
                    ctaLabel = if (patients.isEmpty()) "New Patient Booking" else null,
                    onCtaClick = if (patients.isEmpty()) onGoToBooking else null
                )
            }
        } else {
            items(filtered, key = { "${it.patientName}_${it.phone}_${it.latestOrderId}" }) { p ->
                val dueOrder = p.orders.firstOrNull { max(0.0, it.totalFee - it.discount - it.paidAmount) > 0.5 } ?: p.orders.first()
                HcSolidCard(padding = 16.dp) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.Top
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Text(p.patientName, style = MaterialTheme.typography.titleMedium, color = HcColors.Ink)
                            Text(
                                "${p.ageText} · ${p.gender} · ${p.phone}",
                                style = MaterialTheme.typography.labelSmall,
                                color = HcColors.InkSoft
                            )
                            Text(
                                "Latest: ${p.latestLabNo} · ${p.visits} visit(s) · Ref: ${p.refBy}",
                                style = MaterialTheme.typography.labelSmall,
                                color = HcColors.Primary
                            )
                        }
                        if (p.pendingDue > 0.5) {
                            Surface(shape = RoundedCornerShape(50), color = HcColors.WarningSoft) {
                                Text(
                                    "Due ${LabFormats.formatRs(p.pendingDue)}",
                                    fontFamily = JetBrainsMonoFamily,
                                    fontWeight = FontWeight.Bold,
                                    style = MaterialTheme.typography.labelSmall,
                                    color = HcColors.Warning,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                )
                            }
                        } else {
                            StatusChip("Settled")
                        }
                    }

                    Spacer(Modifier.height(10.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text("Billed: ${LabFormats.formatRs(p.totalBilled)}", fontFamily = JetBrainsMonoFamily, style = MaterialTheme.typography.labelSmall, color = HcColors.Ink)
                        Text("Paid: ${LabFormats.formatRs(p.totalPaid)}", fontFamily = JetBrainsMonoFamily, style = MaterialTheme.typography.labelSmall, color = HcColors.Success)
                    }

                    Spacer(Modifier.height(12.dp))
                    Row(
                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        HcSecondaryButton(
                            text = "Latest Order",
                            icon = Icons.Rounded.EditNote,
                            onClick = { onOpenOrder(p.latestOrderId) }
                        )
                        HcSecondaryButton(
                            text = "Re-Book",
                            icon = Icons.Rounded.Refresh,
                            onClick = {
                                onRebook(
                                    BookingPrefill(
                                        patientName = p.patientName,
                                        ageText = p.ageText,
                                        gender = p.gender,
                                        phone = if (p.phone == "-") "" else p.phone,
                                        refBy = p.refBy
                                    )
                                )
                            }
                        )
                        if (p.pendingDue > 0.5) {
                            HcAccentButton(
                                text = "Collect Due",
                                icon = Icons.Rounded.AccountBalanceWallet,
                                onClick = { onCollectPayment(dueOrder) }
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun HistoryScreen(
    orders: List<LabOrderEntity>,
    isAdmin: Boolean,
    onOpenOrder: (Long) -> Unit,
    onPreviewOrder: (Long) -> Unit,
    onShareReportPdf: (Long) -> Unit,
    onShareReceiptPdf: (Long) -> Unit,
    onCollectPayment: (LabOrderEntity) -> Unit,
    onDeleteOrder: (Long) -> Unit,
    onExportCsv: () -> Unit,
    onGoToBooking: () -> Unit
) {
    var query by remember { mutableStateOf("") }
    var statusFilter by remember { mutableStateOf("ALL") }

    val filtered = remember(orders, query, statusFilter) {
        val q = query.trim().lowercase()
        orders.filter { o ->
            val stOk = statusFilter == "ALL" || o.status == statusFilter
            val qOk = q.isEmpty() || "${o.labNo} ${o.patientName} ${o.refBy} ${o.phone}".lowercase().contains(q)
            stOk && qOk
        }
    }

    val netSum = filtered.sumOf { max(0.0, it.totalFee - it.discount) }
    val paidSum = filtered.sumOf { max(0.0, it.paidAmount) }
    val dueSum = max(0.0, netSum - paidSum)

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            PageHeader(
                title = "Reports History",
                subtitle = "Search ledger, export A4 reports & 80mm receipts",
                trailing = {
                    HcSecondaryButton(
                        text = "CSV",
                        icon = Icons.Rounded.FileDownload,
                        onClick = onExportCsv
                    )
                }
            )
        }

        item {
            HcSolidCard(padding = 14.dp) {
                HcTextField(
                    value = query,
                    onValueChange = { query = it },
                    label = "Search Orders",
                    placeholder = "Name, Lab ID, doctor...",
                    leadingIcon = { Icon(Icons.Rounded.Search, null, tint = HcColors.InkSoft) }
                )
                Spacer(Modifier.height(10.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("ALL" to "All", "Pending" to "Pending", "Completed" to "Completed").forEach { (key, label) ->
                        HcSelectChip(label = label, selected = statusFilter == key, onClick = { statusFilter = key })
                    }
                }
                Spacer(Modifier.height(10.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text("Net ${LabFormats.formatRs(netSum)}", fontFamily = JetBrainsMonoFamily, style = MaterialTheme.typography.labelSmall, color = HcColors.Ink)
                    Text("Paid ${LabFormats.formatRs(paidSum)}", fontFamily = JetBrainsMonoFamily, style = MaterialTheme.typography.labelSmall, color = HcColors.Success)
                    Text("Due ${LabFormats.formatRs(dueSum)}", fontFamily = JetBrainsMonoFamily, style = MaterialTheme.typography.labelSmall, color = HcColors.Warning)
                }
            }
        }

        if (filtered.isEmpty()) {
            item {
                EmptyStatePanel(
                    icon = Icons.Rounded.History,
                    title = if (orders.isEmpty()) "No Reports Yet" else "No Matching Orders",
                    subtitle = if (orders.isEmpty()) "Booked patient orders will show up here with PDF & receipt actions." else "Try adjusting your search or status filter.",
                    ctaLabel = if (orders.isEmpty()) "New Patient Booking" else null,
                    onCtaClick = if (orders.isEmpty()) onGoToBooking else null
                )
            }
        } else {
            items(filtered, key = { it.id }) { o ->
                val net = max(0.0, o.totalFee - o.discount)
                val due = max(0.0, net - o.paidAmount)
                HcSolidCard(padding = 14.dp) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            Text(o.labNo, fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.labelLarge, color = HcColors.Primary)
                            StatusChip(o.status)
                        }
                        if (isAdmin) {
                            IconButton(onClick = { onDeleteOrder(o.id) }) {
                                Icon(Icons.Rounded.DeleteOutline, contentDescription = "Delete order", tint = HcColors.High)
                            }
                        }
                    }
                    Text(o.patientName, style = MaterialTheme.typography.titleMedium, color = HcColors.Ink)
                    Text(
                        "${o.reportingDate} · Ref: ${o.refBy} · By: ${o.createdBy}",
                        style = MaterialTheme.typography.labelSmall,
                        color = HcColors.InkSoft
                    )
                    Spacer(Modifier.height(8.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text("Net: ${LabFormats.formatRs(net)}", fontFamily = JetBrainsMonoFamily, style = MaterialTheme.typography.labelMedium, color = HcColors.Ink)
                        Text("Paid: ${LabFormats.formatRs(o.paidAmount)}", fontFamily = JetBrainsMonoFamily, style = MaterialTheme.typography.labelMedium, color = HcColors.Success)
                        if (due > 0.5) {
                            Text("Due: ${LabFormats.formatRs(due)}", fontFamily = JetBrainsMonoFamily, style = MaterialTheme.typography.labelMedium, color = HcColors.Warning)
                        }
                    }
                    Spacer(Modifier.height(10.dp))
                    Row(
                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        HcSecondaryButton(text = "Results", icon = Icons.Rounded.EditNote, onClick = { onOpenOrder(o.id) })
                        HcSecondaryButton(text = "Preview", icon = Icons.Rounded.Visibility, onClick = { onPreviewOrder(o.id) })
                        HcPrimaryButton(text = "A4 PDF", icon = Icons.Rounded.Description, onClick = { onShareReportPdf(o.id) })
                        HcSecondaryButton(text = "Receipt", icon = Icons.Rounded.Print, onClick = { onShareReceiptPdf(o.id) })
                        if (due > 0.5) {
                            HcAccentButton(text = "Collect", icon = Icons.Rounded.AccountBalanceWallet, onClick = { onCollectPayment(o) })
                        }
                    }
                }
            }
        }
    }
}
