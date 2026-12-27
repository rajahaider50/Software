package com.example.ui.screens

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.widget.Toast
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Key
import androidx.compose.material.icons.rounded.PersonAdd
import androidx.compose.material.icons.rounded.PowerSettingsNew
import androidx.compose.material.icons.rounded.Save
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.Storage
import androidx.compose.material.icons.rounded.VerifiedUser
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import com.example.data.local.LabSettingsEntity
import com.example.data.local.UserEntity
import com.example.data.model.DiagnosticsInfo
import com.example.data.model.LabSettingsModel
import com.example.data.model.LabSigner
import com.example.data.model.LicenseKeyDisplay
import com.example.data.model.LicenseStatus
import com.example.ui.components.FeedbackBanner
import com.example.ui.components.HcAccentButton
import com.example.ui.components.HcDangerButton
import com.example.ui.components.HcPrimaryButton
import com.example.ui.components.HcSecondaryButton
import com.example.ui.components.HcSelectChip
import com.example.ui.components.HcSolidCard
import com.example.ui.components.HcTextField
import com.example.ui.components.PageHeader
import com.example.ui.components.StatusChip
import com.example.ui.theme.HcColors
import com.example.ui.theme.JetBrainsMonoFamily

@Composable
fun SettingsScreen(
    settingsModel: LabSettingsModel,
    diagnostics: DiagnosticsInfo,
    isAdmin: Boolean,
    onSaveSettings: (LabSettingsEntity, List<LabSigner>) -> Unit,
    onSetVisualEffects: (String) -> Unit,
    onToggleSound: () -> Unit,
    onRefreshDiagnostics: () -> Unit
) {
    var labName by remember { mutableStateOf(settingsModel.entity.labName) }
    var tagline by remember { mutableStateOf(settingsModel.entity.tagline) }
    var address by remember { mutableStateOf(settingsModel.entity.address) }
    var phone by remember { mutableStateOf(settingsModel.entity.phone) }
    var footerNote by remember { mutableStateOf(settingsModel.entity.footerNote) }
    var showHeader by remember { mutableStateOf(settingsModel.entity.showHeader == 1) }
    var topMargin by remember { mutableStateOf(settingsModel.entity.topMarginMm.toString()) }
    var monthlyTarget by remember { mutableStateOf(settingsModel.entity.monthlyTarget.toLong().toString()) }

    val signers = remember {
        mutableStateListOf<LabSigner>().apply {
            val base = settingsModel.signers.toMutableList()
            while (base.size < 3) base.add(LabSigner())
            addAll(base.take(3))
        }
    }

    LaunchedEffect(settingsModel) {
        labName = settingsModel.entity.labName
        tagline = settingsModel.entity.tagline
        address = settingsModel.entity.address
        phone = settingsModel.entity.phone
        footerNote = settingsModel.entity.footerNote
        showHeader = settingsModel.entity.showHeader == 1
        topMargin = settingsModel.entity.topMarginMm.toString()
        monthlyTarget = settingsModel.entity.monthlyTarget.toLong().toString()
        signers.clear()
        val base = settingsModel.signers.toMutableList()
        while (base.size < 3) base.add(LabSigner())
        signers.addAll(base.take(3))
    }

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            PageHeader(
                title = "Lab & Master Setup",
                subtitle = if (isAdmin) "Letterhead branding, signers, targets & diagnostics" else "Diagnostics & preferences (Admin saves branding)"
            )
        }

        // Visual & Sound Preferences
        item {
            HcSolidCard {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Icon(Icons.Rounded.Settings, null, tint = HcColors.Primary)
                    Text("Appearance & Sound", style = MaterialTheme.typography.titleMedium, color = HcColors.Ink)
                }
                Spacer(Modifier.height(10.dp))
                Text("Ambient Aurora Effects", style = MaterialTheme.typography.labelMedium, color = HcColors.InkSoft)
                Spacer(Modifier.height(6.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("Full", "Light", "Off").forEach { mode ->
                        HcSelectChip(
                            label = mode,
                            selected = settingsModel.entity.visualEffects == mode,
                            onClick = { onSetVisualEffects(mode) }
                        )
                    }
                }
                Spacer(Modifier.height(12.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("UI Sound Effects (Chimes)", style = MaterialTheme.typography.labelLarge, color = HcColors.Ink)
                    Switch(
                        checked = settingsModel.entity.soundEnabled != 0,
                        onCheckedChange = { onToggleSound() },
                        colors = SwitchDefaults.colors(checkedTrackColor = HcColors.Primary)
                    )
                }
            }
        }

        // Lab Branding & Letterhead
        item {
            HcSolidCard {
                Text("Digital Letterhead & Branding", style = MaterialTheme.typography.titleMedium, color = HcColors.Ink)
                Spacer(Modifier.height(12.dp))
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    HcTextField(value = labName, onValueChange = { labName = it }, label = "Laboratory Name", enabled = isAdmin)
                    HcTextField(value = tagline, onValueChange = { tagline = it }, label = "Tagline", enabled = isAdmin)
                    HcTextField(value = address, onValueChange = { address = it }, label = "Address", enabled = isAdmin)
                    HcTextField(value = phone, onValueChange = { phone = it }, label = "Phone Numbers", mono = true, enabled = isAdmin)
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        HcTextField(value = topMargin, onValueChange = { topMargin = it }, label = "Top Margin (mm)", mono = true, enabled = isAdmin, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), modifier = Modifier.weight(1f))
                        HcTextField(value = monthlyTarget, onValueChange = { monthlyTarget = it }, label = "Monthly Target (Rs.)", mono = true, enabled = isAdmin, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), modifier = Modifier.weight(1f))
                    }
                    HcTextField(value = footerNote, onValueChange = { footerNote = it }, label = "Report Footer Note", singleLine = false, enabled = isAdmin)
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text("Show Digital Header on A4 PDF", style = MaterialTheme.typography.labelLarge, color = HcColors.Ink)
                        Switch(
                            checked = showHeader,
                            onCheckedChange = { if (isAdmin) showHeader = it },
                            enabled = isAdmin,
                            colors = SwitchDefaults.colors(checkedTrackColor = HcColors.Primary)
                        )
                    }
                }
            }
        }

        // Up to 3 Authorized Signers
        item {
            HcSolidCard {
                Text("Authorized Signers (Up to 3)", style = MaterialTheme.typography.titleMedium, color = HcColors.Ink)
                Spacer(Modifier.height(10.dp))
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    signers.forEachIndexed { idx, signer ->
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = HcColors.Canvas,
                            border = BorderStroke(1.dp, HcColors.Border),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                                Text("Signer #${idx + 1}", style = MaterialTheme.typography.labelMedium, color = HcColors.Primary)
                                HcTextField(
                                    value = signer.name,
                                    onValueChange = { signers[idx] = signer.copy(name = it) },
                                    label = "Full Name",
                                    enabled = isAdmin
                                )
                                HcTextField(
                                    value = signer.title,
                                    onValueChange = { signers[idx] = signer.copy(title = it) },
                                    label = "Qualification / Title",
                                    singleLine = false,
                                    enabled = isAdmin
                                )
                            }
                        }
                    }
                }
                if (isAdmin) {
                    Spacer(Modifier.height(14.dp))
                    HcAccentButton(
                        text = "Save Lab Settings",
                        icon = Icons.Rounded.Save,
                        onClick = {
                            onSaveSettings(
                                settingsModel.entity.copy(
                                    labName = labName.trim().ifBlank { "HOMIGO CARE DIAGNOSTIC LABORATORY" },
                                    tagline = tagline.trim(),
                                    address = address.trim(),
                                    phone = phone.trim(),
                                    footerNote = footerNote.trim(),
                                    showHeader = if (showHeader) 1 else 0,
                                    topMarginMm = (topMargin.toIntOrNull() ?: 12).coerceIn(8, 45),
                                    monthlyTarget = (monthlyTarget.toDoubleOrNull() ?: 50000.0).coerceAtLeast(1000.0)
                                ),
                                signers.toList()
                            )
                        },
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }
        }

        // Database Diagnostics
        item {
            HcSolidCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Icon(Icons.Rounded.Storage, null, tint = HcColors.Primary)
                        Column {
                            Text("Database Diagnostics", style = MaterialTheme.typography.titleMedium, color = HcColors.Ink)
                            Text("${diagnostics.dbName} · ${diagnostics.dbSizeKb} KB", fontFamily = JetBrainsMonoFamily, style = MaterialTheme.typography.labelSmall, color = HcColors.InkSoft)
                        }
                    }
                    HcSecondaryButton(text = "Refresh", onClick = onRefreshDiagnostics)
                }
                Spacer(Modifier.height(12.dp))
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    diagnostics.counts.entries.chunked(2).forEach { pair ->
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                            pair.forEach { (k, v) ->
                                Surface(
                                    shape = RoundedCornerShape(10.dp),
                                    color = HcColors.Canvas,
                                    border = BorderStroke(1.dp, HcColors.Border),
                                    modifier = Modifier.weight(1f)
                                ) {
                                    Row(
                                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                                        horizontalArrangement = Arrangement.SpaceBetween
                                    ) {
                                        Text(k, style = MaterialTheme.typography.labelSmall, color = HcColors.InkSoft)
                                        Text("$v", fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.labelMedium, color = HcColors.Ink)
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
fun AdminAccessScreen(
    licenseStatus: LicenseStatus,
    licenseKeys: List<LicenseKeyDisplay>,
    users: List<UserEntity>,
    onGenerateKey: (Int, Int, String, (String) -> Unit) -> Unit,
    onValidateKey: (String, (Boolean, String) -> Unit) -> Unit,
    onActivateKey: (String) -> Unit,
    onDeactivateLicense: () -> Unit,
    onToggleKey: (Long, Boolean) -> Unit,
    onDeleteKey: (Long) -> Unit,
    onSaveStaffUser: (String, String, String, String, () -> Unit) -> Unit,
    onSetStaffActive: (Long, Boolean) -> Unit,
    onDeleteStaffUser: (Long) -> Unit
) {
    val context = LocalContext.current
    var days by remember { mutableStateOf("30") }
    var hours by remember { mutableStateOf("0") }
    var label by remember { mutableStateOf("") }
    var generatedKey by remember { mutableStateOf("") }
    var verifyInput by remember { mutableStateOf("") }
    var verifyResult by remember { mutableStateOf<Pair<Boolean, String>?>(null) }

    var uname by remember { mutableStateOf("") }
    var fname by remember { mutableStateOf("") }
    var upass by remember { mutableStateOf("") }
    var urole by remember { mutableStateOf("Operator") }

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            PageHeader(
                title = "Keys & Staff Approvals",
                subtitle = "Issue time-bound license keys and manage operator access"
            )
        }

        // License Status Banner
        item {
            HcSolidCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        StatusChip(if (licenseStatus.activated) "Active" else "Pending")
                        Spacer(Modifier.height(6.dp))
                        Text(
                            if (licenseStatus.activated) "Licensed Terminal" else "Demo Mode",
                            style = MaterialTheme.typography.titleMedium,
                            color = HcColors.Ink
                        )
                        Text(licenseStatus.message, style = MaterialTheme.typography.labelSmall, color = HcColors.InkSoft)
                    }
                    if (licenseStatus.activated) {
                        HcSecondaryButton(text = "Deactivate", onClick = onDeactivateLicense)
                    }
                }
            }
        }

        // Secret Key Generator
        item {
            HcSolidCard {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Icon(Icons.Rounded.Key, null, tint = HcColors.Primary)
                    Text("Secret Key Generator", style = MaterialTheme.typography.titleMedium, color = HcColors.Ink)
                }
                Spacer(Modifier.height(10.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    HcTextField(value = days, onValueChange = { days = it }, label = "Days", mono = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), modifier = Modifier.weight(1f))
                    HcTextField(value = hours, onValueChange = { hours = it }, label = "Extra Hours", mono = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), modifier = Modifier.weight(1f))
                }
                Spacer(Modifier.height(10.dp))
                HcTextField(value = label, onValueChange = { label = it }, label = "Terminal Label", placeholder = "e.g. Reception Branch")
                Spacer(Modifier.height(10.dp))
                HcAccentButton(
                    text = "Generate License Key",
                    icon = Icons.Rounded.Key,
                    onClick = {
                        onGenerateKey(days.toIntOrNull() ?: 0, hours.toIntOrNull() ?: 0, label) { key ->
                            generatedKey = key
                            verifyInput = key
                            label = ""
                        }
                    },
                    modifier = Modifier.fillMaxWidth()
                )

                if (generatedKey.isNotBlank()) {
                    Spacer(Modifier.height(10.dp))
                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = HcColors.AquaSoft,
                        border = BorderStroke(1.dp, HcColors.Primary),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier.padding(12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween
                        ) {
                            Text(generatedKey, fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.labelLarge, color = HcColors.Night)
                            IconButton(onClick = {
                                val cb = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                                cb.setPrimaryClip(ClipData.newPlainText("License Key", generatedKey))
                                Toast.makeText(context, "Key copied", Toast.LENGTH_SHORT).show()
                            }) {
                                Icon(Icons.Rounded.ContentCopy, contentDescription = "Copy key", tint = HcColors.Primary)
                            }
                        }
                    }
                }

                Spacer(Modifier.height(12.dp))
                HorizontalDivider(color = HcColors.Border)
                Spacer(Modifier.height(12.dp))
                HcTextField(value = verifyInput, onValueChange = { verifyInput = it }, label = "Verify / Activate Key", mono = true)
                Spacer(Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                    HcSecondaryButton(
                        text = "Verify",
                        onClick = { onValidateKey(verifyInput) { ok, msg -> verifyResult = ok to msg } },
                        modifier = Modifier.weight(1f)
                    )
                    HcPrimaryButton(
                        text = "Activate",
                        icon = Icons.Rounded.VerifiedUser,
                        onClick = { onActivateKey(verifyInput) },
                        modifier = Modifier.weight(1f)
                    )
                }
                verifyResult?.let { (ok, msg) ->
                    Spacer(Modifier.height(8.dp))
                    FeedbackBanner(message = msg, isError = !ok)
                }
            }
        }

        // Issued Keys List
        if (licenseKeys.isNotEmpty()) {
            item {
                HcSolidCard {
                    Text("Issued Keys (${licenseKeys.size})", style = MaterialTheme.typography.titleMedium, color = HcColors.Ink)
                    Spacer(Modifier.height(10.dp))
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        licenseKeys.forEach { rec ->
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = HcColors.Canvas,
                                border = BorderStroke(1.dp, HcColors.Border),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    modifier = Modifier.padding(12.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(rec.entity.licenseKey, fontFamily = JetBrainsMonoFamily, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.labelMedium, color = HcColors.Ink)
                                        Text("${rec.entity.label} · Exp: ${rec.entity.expiresAt.take(16)}", style = MaterialTheme.typography.labelSmall, color = HcColors.InkSoft)
                                        Spacer(Modifier.height(4.dp))
                                        StatusChip(rec.status)
                                    }
                                    Row {
                                        IconButton(onClick = { onToggleKey(rec.entity.id, rec.entity.isActive == 1) }) {
                                            Icon(Icons.Rounded.PowerSettingsNew, contentDescription = "Toggle key", tint = HcColors.Primary)
                                        }
                                        IconButton(onClick = { onDeleteKey(rec.entity.id) }) {
                                            Icon(Icons.Rounded.DeleteOutline, contentDescription = "Delete key", tint = HcColors.High)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        // Staff Users Management
        item {
            HcSolidCard {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Icon(Icons.Rounded.PersonAdd, null, tint = HcColors.Primary)
                    Text("Staff Users & Approvals", style = MaterialTheme.typography.titleMedium, color = HcColors.Ink)
                }
                Spacer(Modifier.height(10.dp))
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    users.forEach { u ->
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = HcColors.Canvas,
                            border = BorderStroke(1.dp, HcColors.Border),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                modifier = Modifier.padding(12.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text("${u.fullName} (@${u.username})", style = MaterialTheme.typography.labelLarge, color = HcColors.Ink)
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                                        Text(u.role, style = MaterialTheme.typography.labelSmall, color = HcColors.Primary)
                                        StatusChip(if (u.isActive == 1) "Active" else "Pending")
                                    }
                                }
                                Row {
                                    if (u.isActive == 0) {
                                        IconButton(onClick = { onSetStaffActive(u.id, true) }) {
                                            Icon(Icons.Rounded.CheckCircle, contentDescription = "Approve user", tint = HcColors.Success)
                                        }
                                    } else if (!u.username.equals("admin", ignoreCase = true)) {
                                        IconButton(onClick = { onSetStaffActive(u.id, false) }) {
                                            Icon(Icons.Rounded.PowerSettingsNew, contentDescription = "Disable user", tint = HcColors.Warning)
                                        }
                                    }
                                    if (!u.username.equals("admin", ignoreCase = true)) {
                                        IconButton(onClick = { onDeleteStaffUser(u.id) }) {
                                            Icon(Icons.Rounded.DeleteOutline, contentDescription = "Delete user", tint = HcColors.High)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                Spacer(Modifier.height(12.dp))
                HorizontalDivider(color = HcColors.Border)
                Spacer(Modifier.height(12.dp))
                Text("Add / Reset Staff User", style = MaterialTheme.typography.labelLarge, color = HcColors.Primary)
                Spacer(Modifier.height(8.dp))
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    HcTextField(value = fname, onValueChange = { fname = it }, label = "Full Name")
                    HcTextField(value = uname, onValueChange = { uname = it }, label = "Username")
                    HcTextField(value = upass, onValueChange = { upass = it }, label = "Password (6+ chars)", visualTransformation = PasswordVisualTransformation())
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf("Operator", "Admin").forEach { r ->
                            HcSelectChip(label = r, selected = urole == r, onClick = { urole = r })
                        }
                    }
                    HcPrimaryButton(
                        text = "Save Staff Account",
                        icon = Icons.Rounded.Save,
                        onClick = {
                            onSaveStaffUser(uname, fname, upass, urole) {
                                uname = ""; fname = ""; upass = ""
                            }
                        },
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }
        }
    }
}
