package com.example

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Logout
import androidx.compose.material.icons.rounded.Assignment
import androidx.compose.material.icons.rounded.Dashboard
import androidx.compose.material.icons.rounded.History
import androidx.compose.material.icons.rounded.Key
import androidx.compose.material.icons.rounded.MedicalServices
import androidx.compose.material.icons.rounded.Menu
import androidx.compose.material.icons.rounded.Notifications
import androidx.compose.material.icons.rounded.People
import androidx.compose.material.icons.rounded.PersonAdd
import androidx.compose.material.icons.rounded.Science
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.VolumeOff
import androidx.compose.material.icons.rounded.VolumeUp
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.DrawerValue
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalDrawerSheet
import androidx.compose.material3.ModalNavigationDrawer
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.NavigationRailItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Snackbar
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.rememberDrawerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.data.local.LabOrderEntity
import com.example.data.local.OrderResultEntity
import com.example.ui.LabDestination
import com.example.ui.MainViewModel
import com.example.ui.components.AuroraBackground
import com.example.ui.screens.AdminAccessScreen
import com.example.ui.screens.AlertsDialog
import com.example.ui.screens.BookingScreen
import com.example.ui.screens.BrandIntroScreen
import com.example.ui.screens.CollectPaymentDialog
import com.example.ui.screens.DashboardScreen
import com.example.ui.screens.DoctorsCrmScreen
import com.example.ui.screens.GlobalSearchDialog
import com.example.ui.screens.HistoryScreen
import com.example.ui.screens.LoginScreen
import com.example.ui.screens.PatientsScreen
import com.example.ui.screens.QuickAddDoctorDialog
import com.example.ui.screens.ReportPreviewDialog
import com.example.ui.screens.ResultsScreen
import com.example.ui.screens.SettingsScreen
import com.example.ui.screens.TestCatalogScreen
import com.example.ui.theme.HcColors
import com.example.ui.theme.HomigoCareTheme
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            HomigoCareTheme {
                HomigoCareRoot()
            }
        }
    }
}

private fun destinationIcon(dest: LabDestination): ImageVector = when (dest) {
    LabDestination.Dashboard -> Icons.Rounded.Dashboard
    LabDestination.Booking -> Icons.Rounded.PersonAdd
    LabDestination.Results -> Icons.Rounded.Assignment
    LabDestination.Patients -> Icons.Rounded.People
    LabDestination.History -> Icons.Rounded.History
    LabDestination.Catalog -> Icons.Rounded.Science
    LabDestination.Doctors -> Icons.Rounded.MedicalServices
    LabDestination.Settings -> Icons.Rounded.Settings
    LabDestination.Access -> Icons.Rounded.Key
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun HomigoCareRoot(vm: MainViewModel = viewModel()) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val snackbarHostState = remember { SnackbarHostState() }

    val showIntro by vm.showIntro.collectAsStateWithLifecycle()
    val user by vm.currentUser.collectAsStateWithLifecycle()
    val dest by vm.destination.collectAsStateWithLifecycle()
    val activeOrderId by vm.activeOrderId.collectAsStateWithLifecycle()
    val bookingPrefill by vm.bookingPrefill.collectAsStateWithLifecycle()
    val nextLabNo by vm.nextLabNo.collectAsStateWithLifecycle()
    val settings by vm.settings.collectAsStateWithLifecycle()
    val tests by vm.tests.collectAsStateWithLifecycle()
    val doctors by vm.doctors.collectAsStateWithLifecycle()
    val doctorStats by vm.doctorStats.collectAsStateWithLifecycle()
    val orders by vm.orders.collectAsStateWithLifecycle()
    val patients by vm.patients.collectAsStateWithLifecycle()
    val users by vm.users.collectAsStateWithLifecycle()
    val licenseKeys by vm.licenseKeys.collectAsStateWithLifecycle()
    val licenseStatus by vm.licenseStatus.collectAsStateWithLifecycle()
    val notifications by vm.notifications.collectAsStateWithLifecycle()
    val metrics by vm.dashboardMetrics.collectAsStateWithLifecycle()
    val diagnostics by vm.diagnostics.collectAsStateWithLifecycle()
    val authError by vm.authError.collectAsStateWithLifecycle()
    val authNotice by vm.authNotice.collectAsStateWithLifecycle()
    val toastMsg by vm.toastMessage.collectAsStateWithLifecycle()

    var alertsOpen by remember { mutableStateOf(false) }
    var searchOpen by remember { mutableStateOf(false) }
    var quickDocOpen by remember { mutableStateOf(false) }
    var collectOrder by remember { mutableStateOf<LabOrderEntity?>(null) }
    var previewPayload by remember { mutableStateOf<Pair<LabOrderEntity, List<OrderResultEntity>>?>(null) }

    LaunchedEffect(toastMsg) {
        val current = toastMsg ?: return@LaunchedEffect
        snackbarHostState.showSnackbar(current.first)
        vm.clearToast()
    }

    if (showIntro) {
        BrandIntroScreen(
            onPlayStartup = { vm.sound.playStartup() },
            onDone = { vm.dismissIntro() }
        )
        return
    }

    val currentUser = user
    if (currentUser == null) {
        LoginScreen(
            error = authError,
            notice = authNotice,
            onClearMessages = { vm.clearAuthMessages() },
            onSignIn = { u, p -> vm.signIn(u, p) },
            onRegister = { fn, un, pw, done -> vm.registerOperator(fn, un, pw, done) }
        )
        return
    }

    // Back handler returns secondary tabs to Dashboard
    BackHandler(enabled = dest != LabDestination.Dashboard) {
        vm.navigateTo(LabDestination.Dashboard)
    }

    val visibleDestinations = LabDestination.entries.filter { !it.adminOnly || currentUser.isAdmin }
    val bottomDestinations = listOf(
        LabDestination.Dashboard,
        LabDestination.Booking,
        LabDestination.Results,
        LabDestination.Patients,
        LabDestination.History
    )

    val drawerState = rememberDrawerState(DrawerValue.Closed)
    val avatarRes = if (currentUser.isAdmin) R.drawable.hc_avatar_admin else R.drawable.hc_avatar_staff
    val soundOn = settings.entity.soundEnabled != 0
    val vfxEnabled = settings.entity.visualEffects != "Off"

    ModalNavigationDrawer(
        drawerState = drawerState,
        drawerContent = {
            ModalDrawerSheet(
                drawerContainerColor = HcColors.Night,
                drawerContentColor = Color.White,
                modifier = Modifier.width(284.dp)
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxHeight()
                        .background(Brush.verticalGradient(listOf(HcColors.Night, HcColors.Primary)))
                        .windowInsetsPadding(WindowInsets.safeDrawing)
                        .verticalScroll(rememberScrollState())
                        .padding(16.dp)
                ) {
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = Color.White.copy(alpha = 0.96f),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier.padding(12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Image(
                                painter = painterResource(R.drawable.hc_logo_mark),
                                contentDescription = stringResource(R.string.cd_brand_logo),
                                modifier = Modifier.size(40.dp)
                            )
                            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                Image(
                                    painter = painterResource(R.drawable.hc_wordmark),
                                    contentDescription = "Homigo Care",
                                    contentScale = ContentScale.Fit,
                                    modifier = Modifier.height(16.dp)
                                )
                                Text(
                                    "Lab Suite v8.0",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = HcColors.Primary
                                )
                            }
                        }
                    }

                    Spacer(Modifier.height(18.dp))
                    visibleDestinations.forEach { d ->
                        val selected = d == dest
                        Surface(
                            shape = RoundedCornerShape(14.dp),
                            color = if (selected) Color.White.copy(alpha = 0.18f) else Color.Transparent,
                            border = if (selected) BorderStroke(1.dp, HcColors.Aqua.copy(alpha = 0.6f)) else null,
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(vertical = 3.dp)
                                .clip(RoundedCornerShape(14.dp))
                                .clickable {
                                    vm.navigateTo(d)
                                    scope.launch { drawerState.close() }
                                }
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 12.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(12.dp)
                            ) {
                                Icon(
                                    destinationIcon(d),
                                    contentDescription = null,
                                    tint = if (selected) HcColors.Aqua else Color.White.copy(alpha = 0.85f),
                                    modifier = Modifier.size(20.dp)
                                )
                                Text(
                                    d.label,
                                    style = MaterialTheme.typography.labelLarge,
                                    color = if (selected) Color.White else Color.White.copy(alpha = 0.85f)
                                )
                            }
                        }
                    }

                    Spacer(Modifier.weight(1f))
                    HorizontalDivider(color = Color.White.copy(alpha = 0.18f))
                    Spacer(Modifier.height(14.dp))

                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Image(
                            painter = painterResource(avatarRes),
                            contentDescription = stringResource(R.string.cd_user_avatar),
                            contentScale = ContentScale.Crop,
                            modifier = Modifier
                                .size(40.dp)
                                .clip(CircleShape)
                        )
                        Column(modifier = Modifier.weight(1f)) {
                            Text(currentUser.fullName, style = MaterialTheme.typography.labelLarge, color = Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Text("${currentUser.username} · ${currentUser.role}", style = MaterialTheme.typography.labelSmall, color = HcColors.AquaSoft)
                        }
                        IconButton(onClick = {
                            scope.launch { drawerState.close() }
                            vm.signOut()
                        }) {
                            Icon(Icons.AutoMirrored.Rounded.Logout, contentDescription = stringResource(R.string.cd_sign_out), tint = HcColors.Coral)
                        }
                    }
                }
            }
        }
    ) {
        BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
            val isExpanded = maxWidth >= 840.dp

            AuroraBackground(vfxEnabled = vfxEnabled) {
                Scaffold(
                    containerColor = Color.Transparent,
                    contentWindowInsets = WindowInsets.safeDrawing,
                    snackbarHost = {
                        SnackbarHost(snackbarHostState) { data ->
                            Snackbar(
                                snackbarData = data,
                                containerColor = HcColors.Night,
                                contentColor = Color.White,
                                shape = RoundedCornerShape(14.dp)
                            )
                        }
                    },
                    topBar = {
                        Surface(
                            color = Color.White.copy(alpha = 0.86f),
                            shadowElevation = 2.dp
                        ) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(60.dp)
                                    .padding(horizontal = 6.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                IconButton(onClick = { scope.launch { drawerState.open() } }) {
                                    Icon(Icons.Rounded.Menu, contentDescription = stringResource(R.string.cd_open_menu), tint = HcColors.Ink)
                                }
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        dest.label,
                                        style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                                        color = HcColors.Ink,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis
                                    )
                                    Text(
                                        if (licenseStatus.activated) "Licensed" else "Homigo Care · Demo",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = if (licenseStatus.activated) HcColors.Success else HcColors.InkSoft,
                                        maxLines = 1
                                    )
                                }
                                IconButton(onClick = { searchOpen = true }) {
                                    Icon(Icons.Rounded.Search, contentDescription = stringResource(R.string.cd_global_search), tint = HcColors.Ink)
                                }
                                IconButton(onClick = { alertsOpen = true }) {
                                    BadgedBox(
                                        badge = {
                                            if (notifications.isNotEmpty()) {
                                                Badge(containerColor = HcColors.High, contentColor = Color.White) {
                                                    Text("${notifications.size.coerceAtMost(99)}")
                                                }
                                            }
                                        }
                                    ) {
                                        Icon(Icons.Rounded.Notifications, contentDescription = stringResource(R.string.cd_clinical_alerts), tint = HcColors.Ink)
                                    }
                                }
                                IconButton(onClick = { vm.toggleSound() }) {
                                    Icon(
                                        if (soundOn) Icons.Rounded.VolumeUp else Icons.Rounded.VolumeOff,
                                        contentDescription = stringResource(R.string.cd_toggle_sound),
                                        tint = if (soundOn) HcColors.Primary else HcColors.InkSoft
                                    )
                                }
                            }
                        }
                    },
                    bottomBar = {
                        if (!isExpanded) {
                            NavigationBar(
                                containerColor = Color.White.copy(alpha = 0.94f),
                                tonalElevation = 0.dp
                            ) {
                                bottomDestinations.forEach { d ->
                                    val selected = d == dest
                                    NavigationBarItem(
                                        selected = selected,
                                        onClick = { vm.navigateTo(d) },
                                        icon = { Icon(destinationIcon(d), contentDescription = d.label) },
                                        label = { Text(d.label, maxLines = 1, overflow = TextOverflow.Ellipsis) },
                                        colors = NavigationBarItemDefaults.colors(
                                            selectedIconColor = HcColors.Primary,
                                            selectedTextColor = HcColors.Primary,
                                            indicatorColor = HcColors.AquaSoft,
                                            unselectedIconColor = HcColors.InkSoft,
                                            unselectedTextColor = HcColors.InkSoft
                                        )
                                    )
                                }
                            }
                        }
                    }
                ) { innerPadding ->
                    Row(
                        modifier = Modifier
                            .fillMaxSize()
                            .padding(innerPadding)
                    ) {
                        if (isExpanded) {
                            NavigationRail(
                                containerColor = Color.White.copy(alpha = 0.88f)
                            ) {
                                visibleDestinations.forEach { d ->
                                    val selected = d == dest
                                    NavigationRailItem(
                                        selected = selected,
                                        onClick = { vm.navigateTo(d) },
                                        icon = { Icon(destinationIcon(d), contentDescription = d.label) },
                                        label = { Text(d.label, maxLines = 1) },
                                        colors = NavigationRailItemDefaults.colors(
                                            selectedIconColor = HcColors.Primary,
                                            selectedTextColor = HcColors.Primary,
                                            indicatorColor = HcColors.AquaSoft
                                        )
                                    )
                                }
                            }
                        }

                        Box(modifier = Modifier.weight(1f).fillMaxHeight()) {
                            when (dest) {
                                LabDestination.Dashboard -> DashboardScreen(
                                    metrics = metrics,
                                    onNavigate = { vm.navigateTo(it) },
                                    onOpenOrder = { vm.openOrderResults(it) }
                                )
                                LabDestination.Booking -> BookingScreen(
                                    nextLabNo = nextLabNo,
                                    prefill = bookingPrefill,
                                    doctors = doctors,
                                    catalog = tests,
                                    onQuickAddDoctor = { quickDocOpen = true },
                                    onClearPrefill = { vm.clearBookingPrefill() },
                                    onBookOrder = { labNo, pName, age, gender, ph, refBy, sp, colD, repD, sel, disc, paid, openRes, shareRec, onBooked ->
                                        vm.bookOrder(
                                            context, labNo, pName, age, gender, ph, refBy, sp,
                                            colD, repD, sel, disc, paid, openRes, shareRec, onBooked
                                        )
                                    }
                                )
                                LabDestination.Results -> ResultsScreen(
                                    orders = orders,
                                    activeOrderId = activeOrderId,
                                    settings = settings,
                                    onSelectOrder = { vm.openOrderResults(it) },
                                    onLoadOrderDetails = { id -> vm.loadOrderDetails(id) },
                                    onSaveResults = { ord, resRows, status, exp ->
                                        vm.saveResults(context, ord, resRows, status, exp)
                                    },
                                    onOpenPreview = { ord, resRows -> previewPayload = ord to resRows },
                                    onGoToBooking = { vm.navigateTo(LabDestination.Booking) }
                                )
                                LabDestination.Patients -> PatientsScreen(
                                    patients = patients,
                                    onOpenOrder = { vm.openOrderResults(it) },
                                    onCollectPayment = { collectOrder = it },
                                    onRebook = { vm.rebookPatient(it) },
                                    onGoToBooking = { vm.navigateTo(LabDestination.Booking) }
                                )
                                LabDestination.History -> HistoryScreen(
                                    orders = orders,
                                    isAdmin = currentUser.isAdmin,
                                    onOpenOrder = { vm.openOrderResults(it) },
                                    onPreviewOrder = { id ->
                                        scope.launch {
                                            val (ord, resRows) = vm.loadOrderDetails(id)
                                            if (ord != null) previewPayload = ord to resRows
                                        }
                                    },
                                    onShareReportPdf = { vm.shareReportPdf(context, it) },
                                    onShareReceiptPdf = { vm.shareReceiptPdf(context, it) },
                                    onCollectPayment = { collectOrder = it },
                                    onDeleteOrder = { vm.deleteOrder(it) },
                                    onExportCsv = { vm.exportOrdersCsv(context) },
                                    onGoToBooking = { vm.navigateTo(LabDestination.Booking) }
                                )
                                LabDestination.Catalog -> TestCatalogScreen(
                                    tests = tests,
                                    isAdmin = currentUser.isAdmin,
                                    onSaveTest = { id, c, n, cat, fee, note, pList, cb ->
                                        vm.saveTest(id, c, n, cat, fee, note, pList, cb)
                                    },
                                    onDeleteTest = { id, cb -> vm.deleteTest(id, cb) }
                                )
                                LabDestination.Doctors -> DoctorsCrmScreen(
                                    doctorStats = doctorStats,
                                    onSaveDoctor = { doc, cb -> vm.saveDoctor(doc, cb) },
                                    onDeleteDoctor = { id, cb -> vm.deleteDoctor(id, cb) },
                                    onExportCsv = { vm.exportDoctorsCsv(context) }
                                )
                                LabDestination.Settings -> SettingsScreen(
                                    settingsModel = settings,
                                    diagnostics = diagnostics,
                                    isAdmin = currentUser.isAdmin,
                                    onSaveSettings = { ent, sigs -> vm.saveSettings(ent, sigs) },
                                    onSetVisualEffects = { vm.setVisualEffects(it) },
                                    onToggleSound = { vm.toggleSound() },
                                    onRefreshDiagnostics = { vm.refreshDiagnostics() }
                                )
                                LabDestination.Access -> AdminAccessScreen(
                                    licenseStatus = licenseStatus,
                                    licenseKeys = licenseKeys,
                                    users = users,
                                    onGenerateKey = { d, h, l, cb -> vm.generateKey(d, h, l, cb) },
                                    onValidateKey = { k, cb -> vm.validateKey(k, cb) },
                                    onActivateKey = { vm.activateKey(it) },
                                    onDeactivateLicense = { vm.deactivateLicense() },
                                    onToggleKey = { id, active -> vm.toggleKey(id, active) },
                                    onDeleteKey = { vm.deleteKey(it) },
                                    onSaveStaffUser = { u, f, p, r, cb -> vm.saveStaffUser(u, f, p, r, cb) },
                                    onSetStaffActive = { id, active -> vm.setStaffActive(id, active) },
                                    onDeleteStaffUser = { vm.deleteStaffUser(it) }
                                )
                            }
                        }
                    }
                }
            }
        }
    }

    if (alertsOpen) {
        AlertsDialog(
            alerts = notifications,
            onDismiss = { alertsOpen = false },
            onJumpToOrder = { vm.openOrderResults(it) }
        )
    }
    if (searchOpen) {
        GlobalSearchDialog(
            onSearch = { vm.searchGlobal(it) },
            onDismiss = { searchOpen = false },
            onOpenOrder = { vm.openOrderResults(it) },
            onOpenDoctors = { vm.navigateTo(LabDestination.Doctors) },
            onOpenCatalog = { vm.navigateTo(LabDestination.Catalog) }
        )
    }
    if (quickDocOpen) {
        QuickAddDoctorDialog(
            onDismiss = { quickDocOpen = false },
            onSave = { vm.saveDoctor(it) }
        )
    }
    collectOrder?.let { ord ->
        CollectPaymentDialog(
            order = ord,
            onDismiss = { collectOrder = null },
            onSubmit = { addPaid, newDisc -> vm.recordPayment(ord.id, addPaid, newDisc) }
        )
    }
    previewPayload?.let { (ord, resRows) ->
        ReportPreviewDialog(
            order = ord,
            results = resRows,
            settings = settings,
            onDismiss = { previewPayload = null },
            onShareA4 = { vm.shareReportPdf(context, ord.id) },
            onShareReceipt = { vm.shareReceiptPdf(context, ord.id) }
        )
    }
}
