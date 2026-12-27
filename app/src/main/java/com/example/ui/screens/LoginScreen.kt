package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowForward
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.PersonAdd
import androidx.compose.material.icons.rounded.VerifiedUser
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material.icons.rounded.VisibilityOff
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
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.ui.components.AuroraBackground
import com.example.ui.components.FeedbackBanner
import com.example.ui.components.HcAccentButton
import com.example.ui.components.HcPrimaryButton
import com.example.ui.components.HcTextField
import com.example.ui.components.LiveEcgLine
import com.example.ui.theme.HcColors
import com.example.ui.theme.JetBrainsMonoFamily

@Composable
fun LoginScreen(
    error: String?,
    notice: String?,
    onClearMessages: () -> Unit,
    onSignIn: (String, String) -> Unit,
    onRegister: (String, String, String, () -> Unit) -> Unit
) {
    var isSignInTab by remember { mutableStateOf(true) }
    var username by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var showPassword by remember { mutableStateOf(false) }

    var fullName by remember { mutableStateOf("") }
    var regUsername by remember { mutableStateOf("") }
    var regPassword by remember { mutableStateOf("") }

    AuroraBackground(vfxEnabled = true) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .safeDrawingPadding()
                .verticalScroll(rememberScrollState())
                .padding(16.dp),
            contentAlignment = Alignment.Center
        ) {
            Surface(
                modifier = Modifier
                    .widthIn(max = 520.dp)
                    .fillMaxWidth(),
                shape = RoundedCornerShape(28.dp),
                color = HcColors.Surface,
                border = BorderStroke(1.dp, HcColors.Border),
                shadowElevation = 10.dp
            ) {
                Column(modifier = Modifier.fillMaxWidth()) {
                    // Brand Identity Header Banner
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(
                                Brush.verticalGradient(
                                    colors = listOf(HcColors.Night, HcColors.Primary)
                                )
                            )
                            .padding(22.dp)
                    ) {
                        Surface(
                            shape = RoundedCornerShape(16.dp),
                            color = Color.White.copy(alpha = 0.96f),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                modifier = Modifier.padding(12.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(12.dp)
                            ) {
                                Image(
                                    painter = painterResource(R.drawable.hc_logo_mark),
                                    contentDescription = stringResource(R.string.cd_brand_logo),
                                    contentScale = ContentScale.Fit,
                                    modifier = Modifier.size(52.dp)
                                )
                                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                    Image(
                                        painter = painterResource(R.drawable.hc_wordmark),
                                        contentDescription = "Homigo Care",
                                        contentScale = ContentScale.Fit,
                                        modifier = Modifier.height(20.dp)
                                    )
                                    Image(
                                        painter = painterResource(R.drawable.hc_tagline),
                                        contentDescription = "Because Care Begins at Home",
                                        contentScale = ContentScale.Fit,
                                        modifier = Modifier.height(14.dp)
                                    )
                                }
                            }
                        }

                        Spacer(Modifier.height(14.dp))

                        Surface(
                            shape = RoundedCornerShape(14.dp),
                            color = Color.White.copy(alpha = 0.10f),
                            border = BorderStroke(1.dp, Color.White.copy(alpha = 0.16f)),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(12.dp)
                            ) {
                                LiveEcgLine(
                                    color = HcColors.Aqua,
                                    modifier = Modifier
                                        .width(96.dp)
                                        .height(26.dp)
                                )
                                Column {
                                    Text(
                                        "Diagnostic Lab Suite v8.0",
                                        style = MaterialTheme.typography.labelMedium,
                                        color = HcColors.AquaSoft
                                    )
                                    Text(
                                        "Booking, auto-flagging & A4 reports",
                                        style = MaterialTheme.typography.labelSmall,
                                        color = Color.White.copy(alpha = 0.78f)
                                    )
                                }
                            }
                        }
                    }

                    // Form Area
                    Column(
                        modifier = Modifier.padding(22.dp),
                        verticalArrangement = Arrangement.spacedBy(14.dp)
                    ) {
                        // Segmented Tab Toggle
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(14.dp))
                                .background(HcColors.Canvas)
                                .padding(4.dp)
                        ) {
                            listOf(true to "Sign In", false to "Create Account").forEach { (tab, label) ->
                                val selected = isSignInTab == tab
                                Box(
                                    modifier = Modifier
                                        .weight(1f)
                                        .height(48.dp)
                                        .clip(RoundedCornerShape(10.dp))
                                        .background(if (selected) HcColors.Primary else Color.Transparent)
                                        .clickable {
                                            isSignInTab = tab
                                            onClearMessages()
                                        },
                                    contentAlignment = Alignment.Center
                                ) {
                                    Text(
                                        label,
                                        style = MaterialTheme.typography.labelLarge,
                                        color = if (selected) Color.White else HcColors.InkSoft
                                    )
                                }
                            }
                        }

                        Text(
                            text = if (isSignInTab) "Sign in to workspace" else "Request staff account",
                            style = MaterialTheme.typography.headlineSmall,
                            color = HcColors.Ink
                        )
                        Text(
                            text = if (isSignInTab) {
                                "Enter your laboratory User ID and password."
                            } else {
                                "New operator accounts stay inactive until approved by an Administrator."
                            },
                            style = MaterialTheme.typography.bodyMedium,
                            color = HcColors.InkSoft
                        )

                        FeedbackBanner(message = error, isError = true)
                        FeedbackBanner(message = notice, isError = false)

                        if (isSignInTab) {
                            HcTextField(
                                value = username,
                                onValueChange = { username = it },
                                label = "User ID (Username)",
                                placeholder = "admin or staff",
                                leadingIcon = { Icon(Icons.Rounded.Person, null, tint = HcColors.InkSoft) },
                                modifier = Modifier.testTag("username_input")
                            )
                            HcTextField(
                                value = password,
                                onValueChange = { password = it },
                                label = "Password",
                                placeholder = "Enter your password",
                                leadingIcon = { Icon(Icons.Rounded.Lock, null, tint = HcColors.InkSoft) },
                                trailingIcon = {
                                    IconButton(onClick = { showPassword = !showPassword }) {
                                        Icon(
                                            imageVector = if (showPassword) Icons.Rounded.VisibilityOff else Icons.Rounded.Visibility,
                                            contentDescription = stringResource(
                                                if (showPassword) R.string.cd_hide_password else R.string.cd_show_password
                                            ),
                                            tint = HcColors.InkSoft
                                        )
                                    }
                                },
                                visualTransformation = if (showPassword) VisualTransformation.None else PasswordVisualTransformation(),
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                                modifier = Modifier.testTag("password_input")
                            )

                            // Quick Fill Demo Strip
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = HcColors.Canvas,
                                border = BorderStroke(1.dp, HcColors.Border),
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(horizontal = 12.dp, vertical = 8.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.SpaceBetween
                                ) {
                                    Column {
                                        Text(
                                            "Quick Fill",
                                            style = MaterialTheme.typography.labelSmall,
                                            color = HcColors.InkSoft
                                        )
                                        Text(
                                            "admin / 1234",
                                            fontFamily = JetBrainsMonoFamily,
                                            style = MaterialTheme.typography.labelMedium,
                                            color = HcColors.Ink
                                        )
                                    }
                                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                        Surface(
                                            shape = RoundedCornerShape(10.dp),
                                            color = Color.White,
                                            border = BorderStroke(1.dp, HcColors.Border),
                                            modifier = Modifier
                                                .clip(RoundedCornerShape(10.dp))
                                                .clickable {
                                                    username = "admin"
                                                    password = "1234"
                                                    onClearMessages()
                                                }
                                        ) {
                                            Text(
                                                "Fill Admin",
                                                style = MaterialTheme.typography.labelMedium,
                                                color = HcColors.Primary,
                                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 12.dp)
                                            )
                                        }
                                        Surface(
                                            shape = RoundedCornerShape(10.dp),
                                            color = Color.White,
                                            border = BorderStroke(1.dp, HcColors.Border),
                                            modifier = Modifier
                                                .clip(RoundedCornerShape(10.dp))
                                                .clickable {
                                                    username = "staff"
                                                    password = "1234"
                                                    onClearMessages()
                                                }
                                        ) {
                                            Text(
                                                "Fill Staff",
                                                style = MaterialTheme.typography.labelMedium,
                                                color = HcColors.InkSoft,
                                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 12.dp)
                                            )
                                        }
                                    }
                                }
                            }

                            HcAccentButton(
                                text = "Sign In to Lab Suite",
                                icon = Icons.AutoMirrored.Rounded.ArrowForward,
                                onClick = { onSignIn(username, password) },
                                modifier = Modifier.fillMaxWidth(),
                                tag = "login_button"
                            )
                        } else {
                            HcTextField(
                                value = fullName,
                                onValueChange = { fullName = it },
                                label = "Full Name",
                                placeholder = "e.g. Ayesha Siddiqui"
                            )
                            HcTextField(
                                value = regUsername,
                                onValueChange = { regUsername = it },
                                label = "Desired Username",
                                placeholder = "e.g. ayesha.mlt"
                            )
                            HcTextField(
                                value = regPassword,
                                onValueChange = { regPassword = it },
                                label = "Password (min 6 characters)",
                                visualTransformation = PasswordVisualTransformation(),
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password)
                            )
                            HcPrimaryButton(
                                text = "Submit Account Request",
                                icon = Icons.Rounded.PersonAdd,
                                onClick = {
                                    onRegister(fullName, regUsername, regPassword) {
                                        fullName = ""
                                        regUsername = ""
                                        regPassword = ""
                                        isSignInTab = true
                                    }
                                },
                                modifier = Modifier.fillMaxWidth(),
                                tag = "register_button"
                            )
                        }

                        Row(
                            modifier = Modifier.padding(top = 4.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Icon(
                                Icons.Rounded.VerifiedUser,
                                contentDescription = null,
                                tint = HcColors.Primary,
                                modifier = Modifier.size(16.dp)
                            )
                            Text(
                                "Local encrypted credentials · Admin-approved access",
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
