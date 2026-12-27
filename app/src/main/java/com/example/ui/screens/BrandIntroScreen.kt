package com.example.ui.screens

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.ui.components.AuroraBackground
import com.example.ui.theme.HcColors
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

@Composable
fun BrandIntroScreen(
    onPlayStartup: () -> Unit,
    onDone: () -> Unit
) {
    val roofY = remember { Animatable(-48f) }
    val roofA = remember { Animatable(0f) }
    val handLX = remember { Animatable(-44f) }
    val handRX = remember { Animatable(44f) }
    val handsA = remember { Animatable(0f) }
    val heartScale = remember { Animatable(0.45f) }
    val heartA = remember { Animatable(0f) }
    val swooshA = remember { Animatable(0f) }
    val wordA = remember { Animatable(0f) }
    val wordY = remember { Animatable(16f) }
    val tagA = remember { Animatable(0f) }

    LaunchedEffect(Unit) {
        onPlayStartup()
        launch {
            roofA.animateTo(1f, tween(450))
        }
        launch {
            roofY.animateTo(0f, tween(560, easing = FastOutSlowInEasing))
        }
        launch {
            delay(220)
            launch { handsA.animateTo(1f, tween(460)) }
            launch { handLX.animateTo(0f, tween(540, easing = FastOutSlowInEasing)) }
            launch { handRX.animateTo(0f, tween(540, easing = FastOutSlowInEasing)) }
        }
        launch {
            delay(480)
            launch { heartA.animateTo(1f, tween(380)) }
            launch { heartScale.animateTo(1f, tween(520, easing = FastOutSlowInEasing)) }
        }
        launch {
            delay(760)
            swooshA.animateTo(1f, tween(460))
        }
        launch {
            delay(980)
            launch { wordA.animateTo(1f, tween(480)) }
            launch { wordY.animateTo(0f, tween(480, easing = FastOutSlowInEasing)) }
        }
        launch {
            delay(1260)
            tagA.animateTo(1f, tween(460))
        }
        delay(2950)
        onDone()
    }

    AuroraBackground(vfxEnabled = true) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .safeDrawingPadding()
                .clickable(onClick = onDone),
            contentAlignment = Alignment.Center
        ) {
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.Center,
                modifier = Modifier.padding(horizontal = 24.dp)
            ) {
                Box(
                    modifier = Modifier.size(220.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Image(
                        painter = painterResource(R.drawable.hc_roof),
                        contentDescription = null,
                        contentScale = ContentScale.Fit,
                        modifier = Modifier
                            .fillMaxSize()
                            .scale(1.12f)
                            .offset(y = roofY.value.dp)
                            .alpha(roofA.value)
                    )
                    Image(
                        painter = painterResource(R.drawable.hc_hand_left),
                        contentDescription = null,
                        contentScale = ContentScale.Fit,
                        modifier = Modifier
                            .fillMaxSize()
                            .scale(1.12f)
                            .offset(x = handLX.value.dp)
                            .alpha(handsA.value)
                    )
                    Image(
                        painter = painterResource(R.drawable.hc_hand_right),
                        contentDescription = null,
                        contentScale = ContentScale.Fit,
                        modifier = Modifier
                            .fillMaxSize()
                            .scale(1.12f)
                            .offset(x = handRX.value.dp)
                            .alpha(handsA.value)
                    )
                    Image(
                        painter = painterResource(R.drawable.hc_heart),
                        contentDescription = null,
                        contentScale = ContentScale.Fit,
                        modifier = Modifier
                            .fillMaxSize()
                            .scale(1.12f * heartScale.value)
                            .alpha(heartA.value)
                    )
                    Image(
                        painter = painterResource(R.drawable.hc_swoosh),
                        contentDescription = null,
                        contentScale = ContentScale.Fit,
                        modifier = Modifier
                            .fillMaxSize()
                            .scale(1.12f)
                            .alpha(swooshA.value)
                    )
                }

                Spacer(Modifier.height(10.dp))

                Image(
                    painter = painterResource(R.drawable.hc_wordmark),
                    contentDescription = "Homigo Care",
                    contentScale = ContentScale.Fit,
                    modifier = Modifier
                        .widthIn(max = 260.dp)
                        .fillMaxWidth(0.75f)
                        .offset(y = wordY.value.dp)
                        .alpha(wordA.value)
                )

                Spacer(Modifier.height(8.dp))

                Image(
                    painter = painterResource(R.drawable.hc_tagline),
                    contentDescription = "Because Care Begins at Home",
                    contentScale = ContentScale.Fit,
                    modifier = Modifier
                        .widthIn(max = 210.dp)
                        .fillMaxWidth(0.62f)
                        .alpha(tagA.value)
                )

                Spacer(Modifier.height(28.dp))

                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = Color.White.copy(alpha = 0.85f),
                    border = BorderStroke(1.dp, HcColors.Border)
                ) {
                    Text(
                        text = "Tap anywhere to continue",
                        style = MaterialTheme.typography.labelMedium,
                        color = HcColors.InkSoft,
                        modifier = Modifier.padding(horizontal = 16.dp, vertical = 8.dp)
                    )
                }
            }
        }
    }
}
