package com.example.util

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument
import androidx.core.content.FileProvider
import com.example.R
import com.example.data.local.DoctorEntity
import com.example.data.local.LabOrderEntity
import com.example.data.local.OrderResultEntity
import com.example.data.model.LabSettingsModel
import com.example.data.security.LabFormats
import java.io.File
import java.io.FileOutputStream
import kotlin.math.max

object PdfReportGenerator {

    fun generateLabReportPdf(
        context: Context,
        order: LabOrderEntity,
        results: List<OrderResultEntity>,
        settings: LabSettingsModel
    ): File {
        val pageW = 595 // A4 width in pt
        val pageH = 842 // A4 height in pt
        val marginX = 42f
        val contentW = pageW - marginX * 2f
        val topMarginPt = (max(10, settings.entity.topMarginMm) * 2.8346f)

        val pdf = PdfDocument()
        var pageNum = 1
        var page = pdf.startPage(PdfDocument.PageInfo.Builder(pageW, pageH, pageNum).create())
        var canvas = page.canvas
        var y = topMarginPt

        fun newPage() {
            pdf.finishPage(page)
            pageNum += 1
            page = pdf.startPage(PdfDocument.PageInfo.Builder(pageW, pageH, pageNum).create())
            canvas = page.canvas
            y = topMarginPt
        }

        val titlePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#06333F")
            textSize = 16f
            typeface = Typeface.create(Typeface.SERIF, Typeface.BOLD)
            textAlign = Paint.Align.CENTER
        }
        val subtitlePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#09677E")
            textSize = 10f
            typeface = Typeface.create(Typeface.SERIF, Typeface.ITALIC)
            textAlign = Paint.Align.CENTER
        }
        val smallCenter = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#4A6670")
            textSize = 8.5f
            textAlign = Paint.Align.CENTER
        }
        val linePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#09677E")
            strokeWidth = 1.6f
        }
        val gridPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#0F172A")
            style = Paint.Style.STROKE
            strokeWidth = 0.7f
        }
        val headerBg = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#F1F5F9")
            style = Paint.Style.FILL
        }
        val cellTextBold = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#0F172A")
            textSize = 9.2f
            typeface = Typeface.create(Typeface.SERIF, Typeface.BOLD_ITALIC)
        }
        val cellTextNormal = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#0F172A")
            textSize = 9.0f
            typeface = Typeface.create(Typeface.SERIF, Typeface.NORMAL)
        }
        val flagPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#B42318")
            textSize = 9.2f
            typeface = Typeface.create(Typeface.SERIF, Typeface.BOLD)
            isUnderlineText = true
            textAlign = Paint.Align.CENTER
        }
        val lowFlagPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#1D4ED8")
            textSize = 9.2f
            typeface = Typeface.create(Typeface.SERIF, Typeface.BOLD)
            isUnderlineText = true
            textAlign = Paint.Align.CENTER
        }

        // Digital Letterhead
        if (settings.entity.showHeader == 1) {
            val logo = runCatching {
                BitmapFactory.decodeResource(context.resources, R.drawable.hc_logo_mark)
            }.getOrNull()
            if (logo != null) {
                val dest = RectF(marginX, y - 4f, marginX + 54f, y + 50f)
                canvas.drawBitmap(logo, null, dest, null)
            }
            val centerX = pageW / 2f + 16f
            canvas.drawText(settings.entity.labName.uppercase(), centerX, y + 14f, titlePaint)
            if (settings.entity.tagline.isNotBlank()) {
                canvas.drawText(settings.entity.tagline, centerX, y + 29f, subtitlePaint)
            }
            val contact = listOfNotNull(
                settings.entity.address.takeIf { it.isNotBlank() },
                settings.entity.phone.takeIf { it.isNotBlank() }?.let { "Ph: $it" }
            ).joinToString(" | ")
            if (contact.isNotBlank()) {
                canvas.drawText(contact, centerX, y + 43f, smallCenter)
            }
            y += 58f
            canvas.drawLine(marginX, y, pageW - marginX, y, linePaint)
            y += 14f
        }

        // Patient Metadata Boxed Grid (3 rows x 4 cols)
        val col1W = 64f
        val col2W = (contentW / 2f) - col1W
        val col3W = 68f
        val col4W = (contentW / 2f) - col3W
        val rowH = 20f
        val metaRows = listOf(
            listOf("ID No", order.labNo, "Date", order.reportingDate.ifBlank { "-" }),
            listOf("Name", order.patientName, "Age/Sex", "${order.ageText.ifBlank { "-" }} / ${order.gender}"),
            listOf("Ref By", order.refBy.ifBlank { "Self" }, "Spec", order.specimen.ifBlank { "Blood" })
        )
        metaRows.forEachIndexed { rIdx, vals ->
            val ry = y + rIdx * rowH
            val xs = listOf(marginX, marginX + col1W, marginX + col1W + col2W, marginX + col1W + col2W + col3W)
            val ws = listOf(col1W, col2W, col3W, col4W)
            vals.forEachIndexed { cIdx, text ->
                canvas.drawRect(xs[cIdx], ry, xs[cIdx] + ws[cIdx], ry + rowH, gridPaint)
                cellTextBold.textAlign = Paint.Align.LEFT
                canvas.drawText(text.take(36), xs[cIdx] + 6f, ry + 13.5f, cellTextBold)
            }
        }
        y += metaRows.size * rowH + 20f

        // Grouped Test Result Tables
        val grouped = results.groupBy { it.testId }
        val wTest = contentW * 0.30f
        val wResult = contentW * 0.22f
        val wUnit = contentW * 0.14f
        val wRange = contentW * 0.34f

        grouped.values.forEach { items ->
            if (y > pageH - 170f) newPage()
            val testName = items.firstOrNull()?.testName.orEmpty()
            val testNote = items.firstOrNull()?.testNote.orEmpty()

            val headingPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.parseColor("#0B2545")
                textSize = 13f
                typeface = Typeface.create(Typeface.SERIF, Typeface.BOLD)
                textAlign = Paint.Align.CENTER
            }
            canvas.drawText(testName, pageW / 2f, y + 6f, headingPaint)
            y += 14f

            // Table header
            val hdrH = 20f
            canvas.drawRect(marginX, y, marginX + contentW, y + hdrH, headerBg)
            val hdrCols = listOf(
                Triple("TEST", marginX, wTest),
                Triple("RESULT", marginX + wTest, wResult),
                Triple("UNIT", marginX + wTest + wResult, wUnit),
                Triple("NORMAL RANGE", marginX + wTest + wResult + wUnit, wRange)
            )
            hdrCols.forEach { (label, x, w) ->
                canvas.drawRect(x, y, x + w, y + hdrH, gridPaint)
                cellTextBold.textAlign = Paint.Align.CENTER
                canvas.drawText(label, x + w / 2f, y + 13.5f, cellTextBold)
            }
            y += hdrH

            items.forEach { row ->
                if (y > pageH - 90f) newPage()
                val rh = 20f
                val flagSuffix = if (row.flag.isNotBlank() && row.flag != "NORMAL") " (${row.flag})" else ""
                val displayRes = "${row.resultValue}$flagSuffix"

                canvas.drawRect(marginX, y, marginX + wTest, y + rh, gridPaint)
                canvas.drawRect(marginX + wTest, y, marginX + wTest + wResult, y + rh, gridPaint)
                canvas.drawRect(marginX + wTest + wResult, y, marginX + wTest + wResult + wUnit, y + rh, gridPaint)
                canvas.drawRect(marginX + wTest + wResult + wUnit, y, marginX + contentW, y + rh, gridPaint)

                cellTextBold.textAlign = Paint.Align.LEFT
                canvas.drawText(row.paramName.take(28), marginX + 6f, y + 13.5f, cellTextBold)

                val resCenterX = marginX + wTest + wResult / 2f
                when (row.flag) {
                    "HIGH", "ABNORMAL" -> canvas.drawText(displayRes.take(20), resCenterX, y + 13.5f, flagPaint)
                    "LOW" -> canvas.drawText(displayRes.take(20), resCenterX, y + 13.5f, lowFlagPaint)
                    else -> {
                        cellTextBold.textAlign = Paint.Align.CENTER
                        canvas.drawText(displayRes.take(20), resCenterX, y + 13.5f, cellTextBold)
                    }
                }

                cellTextNormal.textAlign = Paint.Align.CENTER
                canvas.drawText(row.unit.ifBlank { "-" }.take(14), marginX + wTest + wResult + wUnit / 2f, y + 13.5f, cellTextNormal)
                canvas.drawText(row.normalRange.ifBlank { "-" }.take(34), marginX + wTest + wResult + wUnit + wRange / 2f, y + 13.5f, cellTextNormal)

                y += rh
            }

            if (testNote.isNotBlank()) {
                y += 12f
                val notePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    color = Color.parseColor("#334155")
                    textSize = 8.5f
                    typeface = Typeface.create(Typeface.SERIF, Typeface.ITALIC)
                }
                canvas.drawText(testNote.take(96), marginX, y, notePaint)
                y += 14f
            } else {
                y += 16f
            }
        }

        // Dates & Footer Note
        if (y > pageH - 135f) newPage()
        cellTextBold.textAlign = Paint.Align.LEFT
        canvas.drawText("Collection Date: ${order.collectionDate.ifBlank { "-" }}", marginX, y, cellTextBold)
        y += 14f
        canvas.drawText("Reporting Date: ${order.reportingDate.ifBlank { "-" }}", marginX, y, cellTextBold)
        y += 22f

        if (settings.entity.footerNote.isNotBlank()) {
            val fPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.parseColor("#475569")
                textSize = 8.5f
                typeface = Typeface.create(Typeface.SERIF, Typeface.ITALIC)
                textAlign = Paint.Align.CENTER
            }
            val words = settings.entity.footerNote.split(" ")
            val lines = mutableListOf<String>()
            var current = ""
            words.forEach { w ->
                val next = if (current.isEmpty()) w else "$current $w"
                if (next.length > 92) {
                    lines.add(current)
                    current = w
                } else {
                    current = next
                }
            }
            if (current.isNotEmpty()) lines.add(current)
            lines.take(3).forEach { line ->
                canvas.drawText(line, pageW / 2f, y, fPaint)
                y += 12f
            }
            y += 22f
        }

        // Up to 3 Authorized Signers
        val signers = settings.signers.filter { it.name.isNotBlank() }.take(3)
        if (signers.isNotEmpty()) {
            val sColW = contentW / signers.size
            signers.forEachIndexed { idx, signer ->
                val sx = marginX + idx * sColW
                val namePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    color = Color.parseColor("#0F172A")
                    textSize = 9.5f
                    typeface = Typeface.create(Typeface.SERIF, Typeface.BOLD)
                }
                val rolePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                    color = Color.parseColor("#334155")
                    textSize = 8f
                    typeface = Typeface.create(Typeface.SERIF, Typeface.ITALIC)
                }
                canvas.drawText(signer.name, sx, y, namePaint)
                signer.title.split("\n").take(3).forEachIndexed { li, line ->
                    canvas.drawText(line, sx, y + 12f + li * 10.5f, rolePaint)
                }
            }
        }

        val footPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#64748B")
            textSize = 7.5f
            textAlign = Paint.Align.CENTER
        }
        canvas.drawText(
            "Verified Clinical Report • Lab ID: ${order.labNo} • Status: ${order.status} • Homigo Care Diagnostic Lab Suite v8.0",
            pageW / 2f,
            pageH - 22f,
            footPaint
        )

        pdf.finishPage(page)

        val dir = File(context.cacheDir, "reports").apply { mkdirs() }
        val safeLab = order.labNo.replace("/", "-")
        val safeName = order.patientName.replace(Regex("[^A-Za-z0-9]+"), "_")
        val file = File(dir, "Lab_Report_${safeLab}_${safeName}.pdf")
        FileOutputStream(file).use { pdf.writeTo(it) }
        pdf.close()
        return file
    }

    fun generateReceiptPdf(
        context: Context,
        order: LabOrderEntity,
        testItems: List<Pair<String, Double>>,
        settings: LabSettingsModel
    ): File {
        val pageW = 227 // ~80mm thermal slip width
        val estH = max(430, 290 + testItems.size * 18)
        val pdf = PdfDocument()
        val page = pdf.startPage(PdfDocument.PageInfo.Builder(pageW, estH, 1).create())
        val canvas = page.canvas
        var y = 18f

        val logo = runCatching {
            BitmapFactory.decodeResource(context.resources, R.drawable.hc_logo_mark)
        }.getOrNull()
        if (logo != null) {
            canvas.drawBitmap(logo, null, RectF(pageW / 2f - 18f, y, pageW / 2f + 18f, y + 36f), null)
            y += 46f
        }

        val titlePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#06333F")
            textSize = 9.5f
            typeface = Typeface.DEFAULT_BOLD
            textAlign = Paint.Align.CENTER
        }
        val subPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#09677E")
            textSize = 8f
            typeface = Typeface.DEFAULT_BOLD
            textAlign = Paint.Align.CENTER
        }
        val normalLeft = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#0F172A")
            textSize = 7.6f
        }
        val boldLeft = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#0F172A")
            textSize = 7.8f
            typeface = Typeface.DEFAULT_BOLD
        }
        val boldRight = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#0F172A")
            textSize = 7.8f
            typeface = Typeface.DEFAULT_BOLD
            textAlign = Paint.Align.RIGHT
        }
        val normalRight = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#0F172A")
            textSize = 7.6f
            textAlign = Paint.Align.RIGHT
        }
        val dashPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#94A3B8")
            strokeWidth = 0.7f
        }

        canvas.drawText(settings.entity.labName.uppercase().take(30), pageW / 2f, y, titlePaint)
        y += 12f
        if (settings.entity.phone.isNotBlank()) {
            val phPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = Color.parseColor("#4A6670")
                textSize = 7f
                textAlign = Paint.Align.CENTER
            }
            canvas.drawText(settings.entity.phone.take(36), pageW / 2f, y, phPaint)
            y += 12f
        }
        canvas.drawText("PATIENT TEST RECEIPT", pageW / 2f, y, subPaint)
        y += 10f
        canvas.drawLine(14f, y, pageW - 14f, y, dashPaint)
        y += 12f

        canvas.drawText("Lab ID: ${order.labNo}", 14f, y, boldLeft)
        canvas.drawText("Date: ${order.collectionDate}", pageW - 14f, y, normalRight)
        y += 11f
        canvas.drawText("Patient: ${order.patientName.take(28)}", 14f, y, normalLeft)
        y += 11f
        canvas.drawText("Age/Sex: ${order.ageText} / ${order.gender}", 14f, y, normalLeft)
        y += 11f
        canvas.drawText("Ref By: ${order.refBy.ifBlank { "Self" }.take(28)}", 14f, y, normalLeft)
        y += 9f
        canvas.drawLine(14f, y, pageW - 14f, y, dashPaint)
        y += 12f

        canvas.drawText("Test", 14f, y, boldLeft)
        canvas.drawText("Charges", pageW - 14f, y, boldRight)
        y += 6f
        canvas.drawLine(14f, y, pageW - 14f, y, dashPaint)
        y += 12f

        testItems.forEach { (name, fee) ->
            canvas.drawText(name.take(26), 14f, y, normalLeft)
            canvas.drawText(LabFormats.formatRs(fee), pageW - 14f, y, normalRight)
            y += 14f
        }

        y += 2f
        canvas.drawLine(14f, y, pageW - 14f, y, dashPaint)
        y += 13f

        val gross = order.totalFee
        val disc = order.discount
        val net = max(0.0, gross - disc)
        val paid = order.paidAmount
        val balance = max(0.0, net - paid)

        val summary = listOf(
            "Gross Total:" to LabFormats.formatRs(gross),
            "Discount:" to "- ${LabFormats.formatRs(disc)}",
            "Net Payable:" to LabFormats.formatRs(net),
            "Paid Amount:" to LabFormats.formatRs(paid),
            "Balance Due:" to LabFormats.formatRs(balance)
        )
        summary.forEachIndexed { idx, (label, valText) ->
            val lPaint = if (idx == 2 || idx == 4) boldLeft else normalLeft
            val rPaint = if (idx == 2 || idx == 4) boldRight else normalRight
            canvas.drawText(label, 14f, y, lPaint)
            canvas.drawText(valText, pageW - 14f, y, rPaint)
            y += 13f
        }

        y += 10f
        val footer = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#4A6670")
            textSize = 6.8f
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.ITALIC)
            textAlign = Paint.Align.CENTER
        }
        canvas.drawText("Because Care Begins at Home — Homigo Care v8.0", pageW / 2f, y, footer)

        pdf.finishPage(page)

        val dir = File(context.cacheDir, "reports").apply { mkdirs() }
        val safeLab = order.labNo.replace("/", "-")
        val safeName = order.patientName.replace(Regex("[^A-Za-z0-9]+"), "_")
        val file = File(dir, "Receipt_${safeLab}_${safeName}.pdf")
        FileOutputStream(file).use { pdf.writeTo(it) }
        pdf.close()
        return file
    }

    fun exportOrdersCsv(context: Context, orders: List<LabOrderEntity>): File {
        val dir = File(context.cacheDir, "exports").apply { mkdirs() }
        val file = File(dir, "Homigo_Care_Lab_Orders.csv")
        val sb = StringBuilder()
        sb.appendLine("Lab ID,Date,Patient,Age,Gender,Phone,Ref By,Specimen,Gross Fee,Discount,Net Fee,Paid,Due,Status,Created By")
        orders.forEach { o ->
            val net = max(0.0, o.totalFee - o.discount)
            val due = max(0.0, net - o.paidAmount)
            sb.appendLine(
                listOf(
                    o.labNo, o.reportingDate, o.patientName, o.ageText, o.gender,
                    o.phone, o.refBy, o.specimen, o.totalFee.toString(), o.discount.toString(),
                    net.toString(), o.paidAmount.toString(), due.toString(), o.status, o.createdBy
                ).joinToString(",") { "\"${it.replace("\"", "\"\"")}\"" }
            )
        }
        file.writeText(sb.toString())
        return file
    }

    fun exportDoctorsCsv(context: Context, doctors: List<DoctorEntity>): File {
        val dir = File(context.cacheDir, "exports").apply { mkdirs() }
        val file = File(dir, "Homigo_Care_Doctors_CRM.csv")
        val sb = StringBuilder()
        sb.appendLine("Name,Specialty,Qualification,Clinic,City,Phone,PMDC,Commission %,Status")
        doctors.forEach { d ->
            sb.appendLine(
                listOf(
                    d.name, d.specialty, d.qualification, d.clinicName, d.city,
                    d.phone, d.pmdcNo, d.commissionPct.toString(), d.status
                ).joinToString(",") { "\"${it.replace("\"", "\"\"")}\"" }
            )
        }
        file.writeText(sb.toString())
        return file
    }

    fun shareFile(context: Context, file: File, mimeType: String, chooserTitle: String) {
        val uri = FileProvider.getUriForFile(context, "${context.packageName}.fileprovider", file)
        val intent = Intent(Intent.ACTION_SEND).apply {
            type = mimeType
            putExtra(Intent.EXTRA_STREAM, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        context.startActivity(Intent.createChooser(intent, chooserTitle))
    }

    fun buildWhatsAppSummary(
        order: LabOrderEntity,
        results: List<OrderResultEntity>,
        labName: String
    ): String {
        val lines = mutableListOf(
            "*$labName*",
            "Lab ID: ${order.labNo} | Patient: ${order.patientName}",
            "Date: ${order.reportingDate.ifBlank { "-" }} | Status: ${order.status}",
            ""
        )
        results.groupBy { it.testId }.values.forEach { group ->
            lines.add("*${group.first().testName}*")
            group.forEach { r ->
                if (r.resultValue.isNotBlank()) {
                    val flag = if (r.flag.isNotBlank() && r.flag != "NORMAL") " [${r.flag}]" else ""
                    lines.add("- ${r.paramName}: ${r.resultValue} ${r.unit}$flag".trim())
                }
            }
            lines.add("")
        }
        return lines.joinToString("\n").trim()
    }
}
