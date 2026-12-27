package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AccountBalanceWallet
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Description
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.PersonAdd
import androidx.compose.material.icons.rounded.Print
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material3.HorizontalDivider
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.example.data.local.DoctorEntity
import com.example.data.local.LabOrderEntity
import com.example.data.local.OrderResultEntity
import com.example.data.model.GlobalSearchResult
import com.example.data.model.LabSettingsModel
import com.example.data.model.NotificationAlert
import com.example.data.security.LabFormats
import com.example.ui.components.HcAccentButton
import com.example.ui.components.HcPrimaryButton
import com.example.ui.components.HcSecondaryButton
import com.example.ui.components.HcTextField
import com.example.ui.components.StatusChip
import com.example.ui.theme.HcColors
import com.example.ui.theme.JetBrainsMonoFamily
import kotlin.math.max

@Composable
fun AlertsDialog(
    alerts: List<NotificationAlert>,
    onDismiss: () -> Unit,
    onJumpToOrder: (Long) -> Unit
) {
    Dialog(onDismissRequest = onDismiss, properties = DialogProperties(usePlatformDefaultWidth = false)) {
        Surface(
            modifier = Modifier
                .fillMaxWidth(0.92f)
                .heightIn(max = 560.dp),
            shape = RoundedCornerShape(28.dp),
            color = HcColors.Surface,
            border = BorderStroke(1.dp, HcColors.Border)
        ) {
            Column(modifier = Modifier.padding(20.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Icon(Icons.Rounded.NotificationsActive, null, tint = HcColors.Primary)
                        Text("Clinical Alerts (${alerts.size})", style = MaterialTheme.typography.titleLarge, color = HcColors.Ink)
                    }
                    IconButton(onClick = onDismiss) {
                        Icon(Icons.Rounded.Close, contentDescription = "Close alerts")
                    }
                }
                Spacer(Modifier.height(10.dp))
                Column(
                    modifier = Modifier.verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    if (alerts.isEmpty()) {
                        Text("All clear! No pending results, abnormal flags, or unpaid dues.", style = MaterialTheme.typography.bodyMedium, color = HcColors.InkSoft)
                    } else {
                        alerts.forEach { a ->
                            val bg = when (a.level) {
                                "critical" -> HcColors.HighSoft
                                "warning" -> HcColors.WarningSoft
                                else -> HcColors.AquaSoft
                            }
                            val fg = when (a.level) {
                                "critical" -> HcColors.High
                                "warning" -> HcColors.Warning
                                else -> HcColors.Primary
                            }
                            Surface(
                                shape = RoundedCornerShape(14.dp),
                                color = bg,
                                border = BorderStroke(1.dp, fg.copy(alpha = 0.25f)),
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(14.dp))
                                    .clickable {
                                        onDismiss()
                                        onJumpToOrder(a.orderId)
                                    }
                            ) {
                                Column(modifier = Modifier.padding(12.dp)) {
                                    Text(a.title, style = MaterialTheme.typography.labelLarge, color = fg)
                                    Text(a.detail, style = MaterialTheme.typography.labelSmall, color = HcColors.Ink)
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
fun GlobalSearchDialog(
    onSearch: (String) -> GlobalSearchResult,
    onDismiss: () -> Unit,
    onOpenOrder: (Long) -> Unit,
    onOpenDoctors: () -> Unit,
    onOpenCatalog: () -> Unit
) {
    var query by remember { mutableStateOf("") }
    val result = remember(query) { onSearch(query) }

    Dialog(onDismissRequest = onDismiss, properties = DialogProperties(usePlatformDefaultWidth = false)) {
        Surface(
            modifier = Modifier
                .fillMaxWidth(0.92f)
                .heightIn(max = 560.dp),
            shape = RoundedCornerShape(28.dp),
            color = HcColors.Surface,
            border = BorderStroke(1.dp, HcColors.Border)
        ) {
            Column(modifier = Modifier.padding(20.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Quick Global Search", style = MaterialTheme.typography.titleLarge, color = HcColors.Ink)
                    IconButton(onClick = onDismiss) {
                        Icon(Icons.Rounded.Close, contentDescription = "Close search")
                    }
                }
                Spacer(Modifier.height(8.dp))
                HcTextField(
                    value = query,
                    onValueChange = { query = it },
                    label = "Search Orders, Doctors, Tests",
                    placeholder = "Type name, Lab ID, phone...",
                    leadingIcon = { Icon(Icons.Rounded.Search, null, tint = HcColors.InkSoft) }
                )
                Spacer(Modifier.height(12.dp))
                Column(
                    modifier = Modifier.verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    if (query.isBlank()) {
                        Text("Search across patient bookings, referring doctors, and clinical test panels.", style = MaterialTheme.typography.bodyMedium, color = HcColors.InkSoft)
                    } else if (result.orders.isEmpty() && result.doctors.isEmpty() && result.tests.isEmpty()) {
                        Text("No matches found for \"$query\".", style = MaterialTheme.typography.bodyMedium, color = HcColors.InkSoft)
                    } else {
                        if (result.orders.isNotEmpty()) {
                            Text("Orders", style = MaterialTheme.typography.labelMedium, color = HcColors.Primary)
                            result.orders.forEach { o ->
                                Surface(
                                    shape = RoundedCornerShape(12.dp),
                                    color = HcColors.Canvas,
                                    modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).clickable {
                                        onDismiss()
                                        onOpenOrder(o.id)
                                    }
                                ) {
                                    Row(modifier = Modifier.padding(12.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                                        Column {
                                            Text("${o.labNo} · ${o.patientName}", style = MaterialTheme.typography.labelLarge, color = HcColors.Ink)
                                            Text(o.refBy, style = MaterialTheme.typography.labelSmall, color = HcColors.InkSoft)
                                        }
                                        StatusChip(o.status)
                                    }
                                }
                            }
                        }
                        if (result.doctors.isNotEmpty()) {
                            Text("Doctors", style = MaterialTheme.typography.labelMedium, color = HcColors.Primary)
                            result.doctors.forEach { d ->
                                Surface(
                                    shape = RoundedCornerShape(12.dp),
                                    color = HcColors.Canvas,
                                    modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).clickable {
                                        onDismiss()
                                        onOpenDoctors()
                                    }
                                ) {
                                    Column(modifier = Modifier.padding(12.dp)) {
                                        Text(d.name, style = MaterialTheme.typography.labelLarge, color = HcColors.Ink)
                                        Text(d.specialty.ifBlank { d.clinicName }, style = MaterialTheme.typography.labelSmall, color = HcColors.InkSoft)
                                    }
                                }
                            }
                        }
                        if (result.tests.isNotEmpty()) {
                            Text("Tests", style = MaterialTheme.typography.labelMedium, color = HcColors.Primary)
                            result.tests.forEach { t ->
                                Surface(
                                    shape = RoundedCornerShape(12.dp),
                                    color = HcColors.Canvas,
                                    modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp)).clickable {
                                        onDismiss()
                                        onOpenCatalog()
                                    }
                                ) {
                                    Row(modifier = Modifier.padding(12.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                                        Text("${t.testCode} · ${t.testName}", style = MaterialTheme.typography.labelLarge, color = HcColors.Ink)
                                        Text(LabFormats.formatRs(t.fee), fontFamily = JetBrainsMonoFamily, style = MaterialTheme.typography.labelSmall, color = HcColors.Primary)
                                    }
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
fun QuickAddDoctorDialog(
    onDismiss: () -> Unit,
    onSave: (DoctorEntity) -> Unit
) {
    var name by remember { mutableStateOf("") }
    var specialty by remember { mutableStateOf("") }
    var phone by remember { mutableStateOf("") }
    var clinic by remember { mutableStateOf("") }

    Dialog(onDismissRequest = onDismiss) {
        Surface(
            shape = RoundedCornerShape(28.dp),
            color = HcColors.Surface,
            border = BorderStroke(1.dp, HcColors.Border)
        ) {
            Column(modifier = Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Icon(Icons.Rounded.PersonAdd, null, tint = HcColors.Primary)
                    Text("Quick Add Referring Doctor", style = MaterialTheme.typography.titleMedium, color = HcColors.Ink)
                }
                HcTextField(value = name, onValueChange = { name = it }, label = "Doctor Name *", placeholder = "Dr. Name")
                HcTextField(value = specialty, onValueChange = { specialty = it }, label = "Specialty")
                HcTextField(value = clinic, onValueChange = { clinic = it }, label = "Clinic / Hospital")
                HcTextField(value = phone, onValueChange = { phone = it }, label = "Phone", mono = true)
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                    HcSecondaryButton(text = "Cancel", onClick = onDismiss, modifier = Modifier.weight(1f))
                    HcPrimaryButton(
                        text = "Save Dr",
                        onClick = {
                            if (name.isNotBlank()) {
                                onSave(DoctorEntity(name = name.trim(), specialty = specialty.trim(), clinicName = clinic.trim(), phone = phone.trim(), status = "Active"))
                                onDismiss()
                            }
                        },
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }
    }
}

@Composable
fun CollectPaymentDialog(
    order: LabOrderEntity,
    onDismiss: () -> Unit,
    onSubmit: (addPaid: Double, newDiscount: Double?) -> Unit
) {
    val netBefore = max(0.0, order.totalFee - order.discount)
    val dueBefore = max(0.0, netBefore - order.paidAmount)
    var discountText by remember { mutableStateOf(order.discount.toLong().toString()) }
    var receiveText by remember { mutableStateOf(dueBefore.toLong().toString()) }

    Dialog(onDismissRequest = onDismiss) {
        Surface(
            shape = RoundedCornerShape(28.dp),
            color = HcColors.Surface,
            border = BorderStroke(1.dp, HcColors.Border)
        ) {
            Column(modifier = Modifier.padding(20.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Icon(Icons.Rounded.AccountBalanceWallet, null, tint = HcColors.CoralText)
                    Text("Collect Payment · ${order.labNo}", style = MaterialTheme.typography.titleMedium, color = HcColors.Ink)
                }
                Text(
                    "${order.patientName} · Current Due: ${LabFormats.formatRs(dueBefore)}",
                    style = MaterialTheme.typography.bodyMedium,
                    color = HcColors.InkSoft
                )
                HcTextField(
                    value = discountText,
                    onValueChange = { discountText = it },
                    label = "Total Discount (Rs.)",
                    mono = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number)
                )
                HcTextField(
                    value = receiveText,
                    onValueChange = { receiveText = it },
                    label = "Payment Receiving Now (Rs.)",
                    mono = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number)
                )
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                    HcSecondaryButton(text = "Cancel", onClick = onDismiss, modifier = Modifier.weight(1f))
                    HcAccentButton(
                        text = "Record Payment",
                        onClick = {
                            onSubmit(
                                max(0.0, receiveText.toDoubleOrNull() ?: 0.0),
                                max(0.0, discountText.toDoubleOrNull() ?: order.discount)
                            )
                            onDismiss()
                        },
                        modifier = Modifier.weight(1f)
                    )
                }
            }
        }
    }
}

@Composable
fun ReportPreviewDialog(
    order: LabOrderEntity,
    results: List<OrderResultEntity>,
    settings: LabSettingsModel,
    onDismiss: () -> Unit,
    onShareA4: () -> Unit,
    onShareReceipt: () -> Unit
) {
    Dialog(onDismissRequest = onDismiss, properties = DialogProperties(usePlatformDefaultWidth = false)) {
        Surface(
            modifier = Modifier
                .fillMaxWidth(0.95f)
                .heightIn(max = 680.dp),
            shape = RoundedCornerShape(24.dp),
            color = Color.White,
            border = BorderStroke(1.dp, HcColors.Border)
        ) {
            Column(modifier = Modifier.padding(18.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("A4 Report Preview", style = MaterialTheme.typography.titleLarge, color = HcColors.Ink)
                    IconButton(onClick = onDismiss) {
                        Icon(Icons.Rounded.Close, contentDescription = "Close preview")
                    }
                }
                HorizontalDivider(color = HcColors.Border)
                Spacer(Modifier.height(10.dp))

                Column(
                    modifier = Modifier
                        .weight(1f, fill = false)
                        .verticalScroll(rememberScrollState())
                        .background(Color.White),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    if (settings.entity.showHeader == 1) {
                        Column(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            Text(settings.entity.labName.uppercase(), style = MaterialTheme.typography.titleMedium, color = HcColors.Night)
                            Text(settings.entity.tagline, style = MaterialTheme.typography.labelSmall.copy(fontStyle = FontStyle.Italic), color = HcColors.Primary)
                            Text("${settings.entity.address} | Ph: ${settings.entity.phone}", style = MaterialTheme.typography.labelSmall, color = HcColors.InkSoft)
                        }
                        HorizontalDivider(color = HcColors.Primary, thickness = 1.5.dp)
                    }

                    Surface(shape = RoundedCornerShape(8.dp), color = HcColors.Canvas, border = BorderStroke(1.dp, HcColors.Border), modifier = Modifier.fillMaxWidth()) {
                        Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                            Text("ID No: ${order.labNo}   |   Date: ${order.reportingDate}", fontFamily = JetBrainsMonoFamily, style = MaterialTheme.typography.labelSmall, color = HcColors.Ink)
                            Text("Name: ${order.patientName}   |   Age/Sex: ${order.ageText} / ${order.gender}", style = MaterialTheme.typography.labelSmall, color = HcColors.Ink)
                            Text("Ref By: ${order.refBy}   |   Specimen: ${order.specimen}", style = MaterialTheme.typography.labelSmall, color = HcColors.Ink)
                        }
                    }

                    results.groupBy { it.testId }.values.forEach { items ->
                        Text(items.first().testName, style = MaterialTheme.typography.titleMedium, color = HcColors.Night)
                        items.forEach { r ->
                            val isHigh = r.flag == "HIGH" || r.flag == "ABNORMAL"
                            val isLow = r.flag == "LOW"
                            val valText = buildString {
                                append(r.resultValue.ifBlank { "-" })
                                if (r.flag.isNotBlank() && r.flag != "NORMAL") append(" (${r.flag})")
                            }
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Text(r.paramName, style = MaterialTheme.typography.labelSmall, color = HcColors.Ink, modifier = Modifier.weight(0.4f))
                                Text(
                                    valText,
                                    fontFamily = JetBrainsMonoFamily,
                                    fontWeight = if (isHigh || isLow) FontWeight.Bold else FontWeight.Normal,
                                    textDecoration = if (isHigh || isLow) TextDecoration.Underline else TextDecoration.None,
                                    color = when {
                                        isHigh -> HcColors.High
                                        isLow -> HcColors.Low
                                        else -> HcColors.Ink
                                    },
                                    style = MaterialTheme.typography.labelSmall,
                                    modifier = Modifier.weight(0.3f)
                                )
                                Text(
                                    r.normalRange.ifBlank { "-" },
                                    style = MaterialTheme.typography.labelSmall,
                                    color = HcColors.InkSoft,
                                    modifier = Modifier.weight(0.3f)
                                )
                            }
                            HorizontalDivider(color = HcColors.Border.copy(alpha = 0.5f))
                        }
                    }
                }

                Spacer(Modifier.height(14.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                    HcSecondaryButton(text = "80mm Receipt", icon = Icons.Rounded.Print, onClick = onShareReceipt, modifier = Modifier.weight(1f))
                    HcPrimaryButton(text = "Share A4 PDF", icon = Icons.Rounded.Description, onClick = onShareA4, modifier = Modifier.weight(1f))
                }
            }
        }
    }
}
