package com.example.ui.screens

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
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.PersonAdd
import androidx.compose.material.icons.rounded.Print
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.MenuAnchorType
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.example.data.local.DoctorEntity
import com.example.data.model.BookingPrefill
import com.example.data.model.SelectedTestDraft
import com.example.data.model.TestWithParams
import com.example.data.security.LabFormats
import com.example.ui.components.HcAccentButton
import com.example.ui.components.HcSecondaryButton
import com.example.ui.components.HcSelectChip
import com.example.ui.components.HcSolidCard
import com.example.ui.components.HcTextField
import com.example.ui.components.PageHeader
import com.example.ui.theme.HcColors
import com.example.ui.theme.JetBrainsMonoFamily
import kotlin.math.max

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun BookingScreen(
    nextLabNo: String,
    prefill: BookingPrefill?,
    doctors: List<DoctorEntity>,
    catalog: List<TestWithParams>,
    onQuickAddDoctor: () -> Unit,
    onClearPrefill: () -> Unit,
    onBookOrder: (
        labNo: String,
        patientName: String,
        ageText: String,
        gender: String,
        phone: String,
        refBy: String,
        specimen: String,
        collectionDate: String,
        reportingDate: String,
        tests: List<SelectedTestDraft>,
        discount: Double,
        paidAmount: Double,
        openResultsAfter: Boolean,
        shareReceiptAfter: Boolean,
        onBooked: () -> Unit
    ) -> Unit
) {
    val context = LocalContext.current
    var labNo by remember(nextLabNo) { mutableStateOf(nextLabNo) }
    var patientName by remember { mutableStateOf("") }
    var ageText by remember { mutableStateOf("25 Yrs") }
    var gender by remember { mutableStateOf("Male") }
    var phone by remember { mutableStateOf("") }
    var refBy by remember { mutableStateOf("Self") }
    var specimen by remember { mutableStateOf("Blood") }
    var collectionDate by remember { mutableStateOf(LabFormats.todayDdMmYyyy()) }
    var reportingDate by remember { mutableStateOf(LabFormats.todayDdMmYyyy()) }

    var doctorMenuExpanded by remember { mutableStateOf(false) }
    var searchQuery by remember { mutableStateOf("") }
    var catFilter by remember { mutableStateOf("ALL") }

    val selectedTests = remember { mutableStateListOf<SelectedTestDraft>() }
    var discountText by remember { mutableStateOf("0") }
    var paidText by remember { mutableStateOf("0") }
    var paidManuallyEdited by remember { mutableStateOf(false) }

    LaunchedEffect(prefill) {
        if (prefill != null) {
            if (prefill.patientName.isNotBlank()) patientName = prefill.patientName
            if (prefill.ageText.isNotBlank()) ageText = prefill.ageText
            if (prefill.gender.isNotBlank()) gender = prefill.gender
            if (prefill.phone.isNotBlank() && prefill.phone != "-") phone = prefill.phone
            if (prefill.refBy.isNotBlank()) refBy = prefill.refBy
            onClearPrefill()
        }
    }

    val grossTotal = selectedTests.sumOf { max(0.0, it.fee) }
    val discNum = max(0.0, discountText.toDoubleOrNull() ?: 0.0)
    val netPayable = max(0.0, grossTotal - discNum)

    LaunchedEffect(netPayable, paidManuallyEdited) {
        if (!paidManuallyEdited) {
            paidText = netPayable.toLong().toString()
        }
    }

    val categories = remember(catalog) {
        listOf("ALL") + catalog.map { it.test.category }.distinct().sorted()
    }
    val filteredCatalog = remember(catalog, searchQuery, catFilter) {
        val q = searchQuery.trim().lowercase()
        catalog.filter { item ->
            val catOk = catFilter == "ALL" || item.test.category == catFilter
            val qOk = q.isEmpty() ||
                item.test.testName.lowercase().contains(q) ||
                item.test.testCode.lowercase().contains(q) ||
                item.test.category.lowercase().contains(q)
            catOk && qOk
        }
    }

    fun resetForm() {
        patientName = ""
        phone = ""
        ageText = "25 Yrs"
        selectedTests.clear()
        discountText = "0"
        paidText = "0"
        paidManuallyEdited = false
    }

    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        item {
            PageHeader(
                title = "Patient Booking & Billing",
                subtitle = "Register patient intake, adjust test rates, and issue an 80mm receipt."
            )
        }

        // Patient Details Card
        item {
            HcSolidCard {
                Text("Patient Details", style = MaterialTheme.typography.titleMedium, color = HcColors.Ink)
                Spacer(Modifier.height(12.dp))
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        HcTextField(
                            value = labNo,
                            onValueChange = { labNo = it },
                            label = "Lab ID No",
                            mono = true,
                            modifier = Modifier.weight(0.45f)
                        )
                        HcTextField(
                            value = ageText,
                            onValueChange = { ageText = it },
                            label = "Age",
                            placeholder = "25 Yrs",
                            modifier = Modifier.weight(0.55f)
                        )
                    }

                    HcTextField(
                        value = patientName,
                        onValueChange = { patientName = it },
                        label = "Patient Name *",
                        placeholder = "Full patient name"
                    )

                    HcTextField(
                        value = phone,
                        onValueChange = { phone = it },
                        label = "Phone Number",
                        placeholder = "03XX-XXXXXXX",
                        mono = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone)
                    )

                    // Gender Chips
                    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text("Gender", style = MaterialTheme.typography.labelMedium, color = HcColors.InkSoft)
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            listOf("Male", "Female", "Child").forEach { g ->
                                HcSelectChip(
                                    label = g,
                                    selected = gender == g,
                                    onClick = { gender = g }
                                )
                            }
                        }
                    }

                    // Specimen Chips
                    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text("Specimen Type", style = MaterialTheme.typography.labelMedium, color = HcColors.InkSoft)
                        Row(
                            modifier = Modifier.horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            listOf("Blood", "Urine", "Stool", "Semen", "Sputum", "Pus", "Swab").forEach { sp ->
                                HcSelectChip(
                                    label = sp,
                                    selected = specimen == sp,
                                    onClick = { specimen = sp }
                                )
                            }
                        }
                    }

                    // Referring Doctor Picker + Quick Add
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        ExposedDropdownMenuBox(
                            expanded = doctorMenuExpanded,
                            onExpandedChange = { doctorMenuExpanded = it },
                            modifier = Modifier.weight(1f)
                        ) {
                            HcTextField(
                                value = refBy,
                                onValueChange = { refBy = it },
                                label = "Referred By Doctor",
                                trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = doctorMenuExpanded) },
                                modifier = Modifier.menuAnchor(MenuAnchorType.PrimaryEditable, true)
                            )
                            ExposedDropdownMenu(
                                expanded = doctorMenuExpanded,
                                onDismissRequest = { doctorMenuExpanded = false }
                            ) {
                                doctors.forEach { doc ->
                                    DropdownMenuItem(
                                        text = { Text(doc.name) },
                                        onClick = {
                                            refBy = doc.name
                                            doctorMenuExpanded = false
                                        }
                                    )
                                }
                            }
                        }
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = HcColors.AquaSoft,
                            border = BorderStroke(1.dp, HcColors.Border),
                            modifier = Modifier
                                .height(56.dp)
                                .clip(RoundedCornerShape(12.dp))
                                .clickable(onClick = onQuickAddDoctor)
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 12.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(4.dp)
                            ) {
                                Icon(Icons.Rounded.PersonAdd, contentDescription = "Quick add doctor", tint = HcColors.Primary, modifier = Modifier.size(18.dp))
                                Text("+Dr", style = MaterialTheme.typography.labelLarge, color = HcColors.Primary)
                            }
                        }
                    }

                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        HcTextField(
                            value = collectionDate,
                            onValueChange = { collectionDate = it },
                            label = "Collection Date",
                            mono = true,
                            modifier = Modifier.weight(1f)
                        )
                        HcTextField(
                            value = reportingDate,
                            onValueChange = { reportingDate = it },
                            label = "Reporting Date",
                            mono = true,
                            modifier = Modifier.weight(1f)
                        )
                    }
                }
            }
        }

        // Select Tests Catalog
        item {
            HcSolidCard {
                Text("Select Diagnostic Tests", style = MaterialTheme.typography.titleMedium, color = HcColors.Ink)
                Spacer(Modifier.height(10.dp))
                HcTextField(
                    value = searchQuery,
                    onValueChange = { searchQuery = it },
                    label = "Search Tests",
                    placeholder = "CBC, LFT, Glucose...",
                    leadingIcon = { Icon(Icons.Rounded.Search, null, tint = HcColors.InkSoft) }
                )
                Spacer(Modifier.height(10.dp))
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    categories.forEach { cat ->
                        HcSelectChip(
                            label = cat,
                            selected = catFilter == cat,
                            onClick = { catFilter = cat }
                        )
                    }
                }
                Spacer(Modifier.height(12.dp))
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    filteredCatalog.forEach { item ->
                        val isAdded = selectedTests.any { it.testId == item.test.id }
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = if (isAdded) HcColors.AquaSoft else HcColors.Canvas,
                            border = BorderStroke(1.dp, if (isAdded) HcColors.Primary else HcColors.Border),
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(12.dp))
                                .clickable {
                                    if (isAdded) {
                                        selectedTests.removeAll { it.testId == item.test.id }
                                    } else {
                                        selectedTests.add(
                                            SelectedTestDraft(item.test.id, item.test.testName, item.test.fee)
                                        )
                                    }
                                    paidManuallyEdited = false
                                }
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        item.test.testName,
                                        style = MaterialTheme.typography.labelLarge,
                                        color = HcColors.Ink
                                    )
                                    Text(
                                        "${item.test.testCode} · ${item.test.category} · ${item.parameters.size} param(s)",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = HcColors.InkSoft
                                    )
                                }
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                                ) {
                                    Text(
                                        LabFormats.formatRs(item.test.fee),
                                        fontFamily = JetBrainsMonoFamily,
                                        style = MaterialTheme.typography.labelMedium,
                                        color = HcColors.Primary
                                    )
                                    Box(
                                        modifier = Modifier
                                            .size(28.dp)
                                            .clip(RoundedCornerShape(8.dp))
                                            .background(if (isAdded) HcColors.Success else HcColors.Primary),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Icon(
                                            if (isAdded) Icons.Rounded.Check else Icons.Rounded.Add,
                                            contentDescription = if (isAdded) "Added" else "Add test",
                                            tint = Color.White,
                                            modifier = Modifier.size(16.dp)
                                        )
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        // Selected Tests & Billing Summary
        item {
            HcSolidCard {
                Text("Selected Tests & Billing", style = MaterialTheme.typography.titleMedium, color = HcColors.Ink)
                Spacer(Modifier.height(10.dp))
                if (selectedTests.isEmpty()) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(HcColors.Canvas)
                            .padding(20.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            "Select one or more tests from the catalog above.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = HcColors.InkSoft
                        )
                    }
                } else {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        selectedTests.forEachIndexed { idx, sel ->
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(12.dp))
                                    .background(HcColors.Canvas)
                                    .padding(horizontal = 12.dp, vertical = 8.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp)
                            ) {
                                Text(
                                    sel.testName,
                                    style = MaterialTheme.typography.labelMedium,
                                    color = HcColors.Ink,
                                    modifier = Modifier.weight(1f)
                                )
                                HcTextField(
                                    value = sel.fee.toLong().toString(),
                                    onValueChange = { raw ->
                                        val nextFee = max(0.0, raw.toDoubleOrNull() ?: 0.0)
                                        selectedTests[idx] = sel.copy(fee = nextFee)
                                        paidManuallyEdited = false
                                    },
                                    label = "Fee",
                                    mono = true,
                                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                    modifier = Modifier.width(104.dp)
                                )
                                IconButton(onClick = {
                                    selectedTests.removeAt(idx)
                                    paidManuallyEdited = false
                                }) {
                                    Icon(Icons.Rounded.DeleteOutline, contentDescription = "Remove test", tint = HcColors.High)
                                }
                            }
                        }
                    }
                }

                Spacer(Modifier.height(14.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    HcTextField(
                        value = grossTotal.toLong().toString(),
                        onValueChange = {},
                        readOnly = true,
                        label = "Gross Total",
                        mono = true,
                        modifier = Modifier.weight(1f)
                    )
                    HcTextField(
                        value = discountText,
                        onValueChange = { discountText = it },
                        label = "Discount (Rs.)",
                        mono = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        modifier = Modifier.weight(1f)
                    )
                }
                Spacer(Modifier.height(10.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    HcTextField(
                        value = netPayable.toLong().toString(),
                        onValueChange = {},
                        readOnly = true,
                        label = "Net Payable",
                        mono = true,
                        modifier = Modifier.weight(1f)
                    )
                    HcTextField(
                        value = paidText,
                        onValueChange = {
                            paidManuallyEdited = true
                            paidText = it
                        },
                        label = "Paid Amount",
                        mono = true,
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        modifier = Modifier.weight(1f)
                    )
                }

                Spacer(Modifier.height(16.dp))
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    HcSecondaryButton(
                        text = "Save & Share 80mm Receipt",
                        icon = Icons.Rounded.Print,
                        onClick = {
                            onBookOrder(
                                labNo, patientName, ageText, gender, phone, refBy, specimen,
                                collectionDate, reportingDate, selectedTests.toList(),
                                discNum, max(0.0, paidText.toDoubleOrNull() ?: 0.0),
                                false, true
                            ) { resetForm() }
                        },
                        modifier = Modifier.fillMaxWidth()
                    )
                    HcAccentButton(
                        text = "Save & Enter Results",
                        icon = Icons.AutoMirrored.Rounded.ArrowForward,
                        onClick = {
                            onBookOrder(
                                labNo, patientName, ageText, gender, phone, refBy, specimen,
                                collectionDate, reportingDate, selectedTests.toList(),
                                discNum, max(0.0, paidText.toDoubleOrNull() ?: 0.0),
                                true, false
                            ) { resetForm() }
                        },
                        modifier = Modifier.fillMaxWidth(),
                        tag = "booking_save_results_btn"
                    )
                }
            }
        }
    }
}
