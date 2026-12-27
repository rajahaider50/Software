package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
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
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.FileDownload
import androidx.compose.material.icons.rounded.MedicalServices
import androidx.compose.material.icons.rounded.Save
import androidx.compose.material.icons.rounded.Science
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.example.data.local.DoctorEntity
import com.example.data.local.TestParameterEntity
import com.example.data.model.DoctorStat
import com.example.data.model.TestWithParams
import com.example.data.security.LabFormats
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
fun TestCatalogScreen(
    tests: List<TestWithParams>,
    isAdmin: Boolean,
    onSaveTest: (
        id: Long?,
        code: String,
        name: String,
        category: String,
        fee: Double,
        defaultNote: String,
        params: List<TestParameterEntity>,
        onSaved: (Long) -> Unit
    ) -> Unit,
    onDeleteTest: (Long, () -> Unit) -> Unit
) {
    var search by remember { mutableStateOf("") }
    var catFilter by remember { mutableStateOf("ALL") }

    var selectedId by remember { mutableStateOf<Long?>(null) }
    var code by remember { mutableStateOf("") }
    var name by remember { mutableStateOf("") }
    var category by remember { mutableStateOf("Biochemistry") }
    var feeText by remember { mutableStateOf("500") }
    var note by remember { mutableStateOf("") }
    val params = remember { mutableStateListOf<TestParameterEntity>() }

    var newPName by remember { mutableStateOf("") }
    var newPUnit by remember { mutableStateOf("") }
    var newPRange by remember { mutableStateOf("") }
    var newPMin by remember { mutableStateOf("") }
    var newPMax by remember { mutableStateOf("") }

    val categories = remember(tests) { listOf("ALL") + tests.map { it.test.category }.distinct().sorted() }
    val filtered = remember(tests, search, catFilter) {
        val q = search.trim().lowercase()
        tests.filter { t ->
            val cOk = catFilter == "ALL" || t.test.category == catFilter
            val qOk = q.isEmpty() || "${t.test.testName} ${t.test.testCode} ${t.test.category}".lowercase().contains(q)
            cOk && qOk
        }
    }

    fun selectTest(t: TestWithParams) {
        selectedId = t.test.id
        code = t.test.testCode
        name = t.test.testName
        category = t.test.category
        feeText = t.test.fee.toLong().toString()
        note = t.test.defaultNote
        params.clear()
        params.addAll(t.parameters)
    }

    fun clearEditor() {
        selectedId = null
        code = ""
        name = ""
        category = "Biochemistry"
        feeText = "500"
        note = ""
        params.clear()
    }

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            PageHeader(
                title = "Test Catalog & Ranges",
                subtitle = if (isAdmin) "Configure panels, fees & auto-flagging thresholds" else "Read-only clinical catalog (Admin to edit)",
                trailing = if (isAdmin) {
                    {
                        HcAccentButton(text = "New", icon = Icons.Rounded.Add, onClick = { clearEditor() })
                    }
                } else null
            )
        }

        // Test Selector
        item {
            HcSolidCard {
                HcTextField(
                    value = search,
                    onValueChange = { search = it },
                    label = "Filter Catalog",
                    placeholder = "CBC, LFT, Glucose...",
                    leadingIcon = { Icon(Icons.Rounded.Search, null, tint = HcColors.InkSoft) }
                )
                Spacer(Modifier.height(10.dp))
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    categories.forEach { c ->
                        HcSelectChip(label = c, selected = catFilter == c, onClick = { catFilter = c })
                    }
                }
                Spacer(Modifier.height(12.dp))
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    filtered.forEach { t ->
                        val active = selectedId == t.test.id
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = if (active) HcColors.Primary else HcColors.Canvas,
                            border = BorderStroke(1.dp, if (active) HcColors.Primary else HcColors.Border),
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(12.dp))
                                .clickable { selectTest(t) }
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        t.test.testName,
                                        style = MaterialTheme.typography.labelLarge,
                                        color = if (active) androidx.compose.ui.graphics.Color.White else HcColors.Ink
                                    )
                                    Text(
                                        "${t.test.testCode} · ${t.test.category} · ${t.parameters.size} params",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = if (active) HcColors.AquaSoft else HcColors.InkSoft
                                    )
                                }
                                Text(
                                    LabFormats.formatRs(t.test.fee),
                                    fontFamily = JetBrainsMonoFamily,
                                    style = MaterialTheme.typography.labelMedium,
                                    color = if (active) androidx.compose.ui.graphics.Color.White else HcColors.Ink
                                )
                            }
                        }
                    }
                }
            }
        }

        // Test Editor
        item {
            HcSolidCard {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Icon(Icons.Rounded.Science, contentDescription = null, tint = HcColors.Primary)
                    Text(
                        if (selectedId != null) "Editing: $name" else "New Diagnostic Test",
                        style = MaterialTheme.typography.titleMedium,
                        color = HcColors.Ink
                    )
                }
                Spacer(Modifier.height(12.dp))
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        HcTextField(value = code, onValueChange = { code = it }, label = "Test Code", mono = true, enabled = isAdmin, modifier = Modifier.weight(0.45f))
                        HcTextField(value = feeText, onValueChange = { feeText = it }, label = "Fee (Rs.)", mono = true, enabled = isAdmin, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), modifier = Modifier.weight(0.55f))
                    }
                    HcTextField(value = name, onValueChange = { name = it }, label = "Test Name / Report Heading", enabled = isAdmin)
                    HcTextField(value = category, onValueChange = { category = it }, label = "Category", enabled = isAdmin)
                    HcTextField(value = note, onValueChange = { note = it }, label = "Default Report Note", enabled = isAdmin)
                }

                Spacer(Modifier.height(14.dp))
                Text("Parameters (${params.size})", style = MaterialTheme.typography.titleMedium, color = HcColors.Ink)
                Spacer(Modifier.height(8.dp))
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    params.forEachIndexed { idx, p ->
                        Surface(
                            shape = RoundedCornerShape(10.dp),
                            color = HcColors.Canvas,
                            border = BorderStroke(1.dp, HcColors.Border),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(p.paramName, style = MaterialTheme.typography.labelLarge, color = HcColors.Ink)
                                    Text(
                                        "${p.unit.ifBlank { "-" }} · Range: ${p.normalRange.ifBlank { "-" }} · Min/Max: ${p.minVal ?: "-"} / ${p.maxVal ?: "-"}",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = HcColors.InkSoft
                                    )
                                }
                                if (isAdmin) {
                                    IconButton(onClick = { params.removeAt(idx) }) {
                                        Icon(Icons.Rounded.DeleteOutline, contentDescription = "Remove parameter", tint = HcColors.High)
                                    }
                                }
                            }
                        }
                    }
                }

                if (isAdmin) {
                    Spacer(Modifier.height(12.dp))
                    HorizontalDivider(color = HcColors.Border)
                    Spacer(Modifier.height(12.dp))
                    Text("Add Parameter Row", style = MaterialTheme.typography.labelLarge, color = HcColors.Primary)
                    Spacer(Modifier.height(8.dp))
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            HcTextField(value = newPName, onValueChange = { newPName = it }, label = "Parameter Name", modifier = Modifier.weight(0.6f))
                            HcTextField(value = newPUnit, onValueChange = { newPUnit = it }, label = "Unit", modifier = Modifier.weight(0.4f))
                        }
                        HcTextField(value = newPRange, onValueChange = { newPRange = it }, label = "Normal Range Text")
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            HcTextField(value = newPMin, onValueChange = { newPMin = it }, label = "Min", mono = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), modifier = Modifier.weight(1f))
                            HcTextField(value = newPMax, onValueChange = { newPMax = it }, label = "Max", mono = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal), modifier = Modifier.weight(1f))
                        }
                        HcSecondaryButton(
                            text = "Add Parameter",
                            icon = Icons.Rounded.Add,
                            onClick = {
                                if (newPName.isNotBlank()) {
                                    params.add(
                                        TestParameterEntity(
                                            testId = selectedId ?: 0L,
                                            paramName = newPName.trim(),
                                            unit = newPUnit.trim(),
                                            normalRange = newPRange.trim(),
                                            minVal = newPMin.toDoubleOrNull(),
                                            maxVal = newPMax.toDoubleOrNull(),
                                            sortOrder = params.size + 1
                                        )
                                    )
                                    newPName = ""; newPUnit = ""; newPRange = ""; newPMin = ""; newPMax = ""
                                }
                            },
                            modifier = Modifier.fillMaxWidth()
                        )
                    }

                    Spacer(Modifier.height(16.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                        if (selectedId != null) {
                            HcDangerButton(
                                text = "Delete",
                                icon = Icons.Rounded.DeleteOutline,
                                onClick = { selectedId?.let { onDeleteTest(it) { clearEditor() } } },
                                modifier = Modifier.weight(0.4f)
                            )
                        }
                        HcPrimaryButton(
                            text = "Save Test",
                            icon = Icons.Rounded.Save,
                            onClick = {
                                onSaveTest(
                                    selectedId, code, name, category,
                                    feeText.toDoubleOrNull() ?: 0.0, note,
                                    params.toList()
                                ) { tid -> selectedId = tid }
                            },
                            modifier = Modifier.weight(if (selectedId != null) 0.6f else 1f)
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun DoctorsCrmScreen(
    doctorStats: List<DoctorStat>,
    onSaveDoctor: (DoctorEntity, (String) -> Unit) -> Unit,
    onDeleteDoctor: (Long, () -> Unit) -> Unit,
    onExportCsv: () -> Unit
) {
    var search by remember { mutableStateOf("") }
    var statusFilter by remember { mutableStateOf("All") }

    var editId by remember { mutableStateOf(0L) }
    var name by remember { mutableStateOf("") }
    var specialty by remember { mutableStateOf("") }
    var qual by remember { mutableStateOf("") }
    var clinic by remember { mutableStateOf("") }
    var city by remember { mutableStateOf("") }
    var phone by remember { mutableStateOf("") }
    var pmdc by remember { mutableStateOf("") }
    var commText by remember { mutableStateOf("10") }
    var status by remember { mutableStateOf("Active") }

    val filtered = remember(doctorStats, search, statusFilter) {
        val q = search.trim().lowercase()
        doctorStats.filter { ds ->
            val stOk = statusFilter == "All" || ds.doctor.status == statusFilter
            val qOk = q.isEmpty() || "${ds.doctor.name} ${ds.doctor.specialty} ${ds.doctor.clinicName} ${ds.doctor.city}".lowercase().contains(q)
            stOk && qOk
        }
    }

    fun selectDoctor(d: DoctorEntity) {
        editId = d.id; name = d.name; specialty = d.specialty; qual = d.qualification
        clinic = d.clinicName; city = d.city; phone = d.phone; pmdc = d.pmdcNo
        commText = d.commissionPct.toString(); status = d.status
    }

    fun clearDoctor() {
        editId = 0L; name = ""; specialty = ""; qual = ""; clinic = ""
        city = ""; phone = ""; pmdc = ""; commText = "10"; status = "Active"
    }

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            PageHeader(
                title = "Doctors CRM",
                subtitle = "Referring physicians, referrals & commission analytics",
                trailing = {
                    HcSecondaryButton(text = "CSV", icon = Icons.Rounded.FileDownload, onClick = onExportCsv)
                }
            )
        }

        item {
            HcSolidCard {
                HcTextField(
                    value = search,
                    onValueChange = { search = it },
                    label = "Search Doctors",
                    placeholder = "Name, specialty, clinic...",
                    leadingIcon = { Icon(Icons.Rounded.Search, null, tint = HcColors.InkSoft) }
                )
                Spacer(Modifier.height(10.dp))
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    listOf("All", "Active", "VIP", "On Leave").forEach { st ->
                        HcSelectChip(label = st, selected = statusFilter == st, onClick = { statusFilter = st })
                    }
                }
                Spacer(Modifier.height(12.dp))
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    filtered.forEach { ds ->
                        val d = ds.doctor
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = if (editId == d.id) HcColors.AquaSoft else HcColors.Canvas,
                            border = BorderStroke(1.dp, if (editId == d.id) HcColors.Primary else HcColors.Border),
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(12.dp))
                                .clickable { selectDoctor(d) }
                        ) {
                            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text(d.name, style = MaterialTheme.typography.titleMedium, color = HcColors.Ink)
                                    StatusChip(d.status)
                                }
                                Text(
                                    "${d.specialty.ifBlank { "General" }} · ${d.clinicName.ifBlank { "Walk-in" }}",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = HcColors.InkSoft
                                )
                                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                                    Text("Refs: ${ds.referralCount}", fontFamily = JetBrainsMonoFamily, style = MaterialTheme.typography.labelSmall, color = HcColors.Primary)
                                    Text("Billed: ${LabFormats.formatRs(ds.totalBilled)}", fontFamily = JetBrainsMonoFamily, style = MaterialTheme.typography.labelSmall, color = HcColors.Ink)
                                    Text("Comm (${d.commissionPct}%): ${LabFormats.formatRs(ds.commissionEarned)}", fontFamily = JetBrainsMonoFamily, style = MaterialTheme.typography.labelSmall, color = HcColors.Success)
                                }
                            }
                        }
                    }
                }
            }
        }

        item {
            HcSolidCard {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Icon(Icons.Rounded.MedicalServices, null, tint = HcColors.Primary)
                        Text(if (editId > 0L) "Edit Doctor" else "Add New Doctor", style = MaterialTheme.typography.titleMedium, color = HcColors.Ink)
                    }
                    if (editId > 0L) {
                        HcSecondaryButton(text = "New", onClick = { clearDoctor() })
                    }
                }
                Spacer(Modifier.height(12.dp))
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    HcTextField(value = name, onValueChange = { name = it }, label = "Doctor Name *")
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        HcTextField(value = specialty, onValueChange = { specialty = it }, label = "Specialty", modifier = Modifier.weight(1f))
                        HcTextField(value = qual, onValueChange = { qual = it }, label = "Qualification", modifier = Modifier.weight(1f))
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        HcTextField(value = clinic, onValueChange = { clinic = it }, label = "Clinic / Hospital", modifier = Modifier.weight(1f))
                        HcTextField(value = city, onValueChange = { city = it }, label = "City", modifier = Modifier.weight(1f))
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        HcTextField(value = phone, onValueChange = { phone = it }, label = "Phone", mono = true, modifier = Modifier.weight(1f))
                        HcTextField(value = pmdc, onValueChange = { pmdc = it }, label = "PMDC No", mono = true, modifier = Modifier.weight(1f))
                    }
                    HcTextField(value = commText, onValueChange = { commText = it }, label = "Commission %", mono = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf("Active", "VIP", "On Leave").forEach { st ->
                            HcSelectChip(label = st, selected = status == st, onClick = { status = st })
                        }
                    }
                    Spacer(Modifier.height(6.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                        if (editId > 0L && !name.equals("Self", ignoreCase = true)) {
                            HcDangerButton(
                                text = "Delete",
                                icon = Icons.Rounded.DeleteOutline,
                                onClick = { onDeleteDoctor(editId) { clearDoctor() } },
                                modifier = Modifier.weight(0.4f)
                            )
                        }
                        HcPrimaryButton(
                            text = "Save Doctor",
                            icon = Icons.Rounded.Save,
                            onClick = {
                                onSaveDoctor(
                                    DoctorEntity(
                                        id = editId, name = name, specialty = specialty, qualification = qual,
                                        clinicName = clinic, city = city, phone = phone, pmdcNo = pmdc,
                                        commissionPct = commText.toDoubleOrNull() ?: 0.0, status = status
                                    )
                                ) { clearDoctor() }
                            },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
            }
        }
    }
}
