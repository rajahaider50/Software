import os
import sys
import json
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, Image
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from database import get_conn, APP_DIR


def _resource_path(*parts):
    base = getattr(sys, "_MEIPASS", os.path.dirname(os.path.abspath(__file__)))
    return os.path.join(base, *parts)


def _resolve_logo_path(raw_logo_path):
    raw = str(raw_logo_path or "").strip()
    if raw:
        clean = raw.split("?", 1)[0]
        if os.path.exists(clean):
            return clean
        if clean.startswith("/uploads/"):
            rel = os.path.join(APP_DIR, "public", clean.lstrip("/"))
            if os.path.exists(rel):
                return rel
    for cand in (
        _resource_path("ui", "assets", "brand", "logo_mark.png"),
        _resource_path("ui", "assets", "brand", "logo_full.png"),
        _resource_path("assets", "icons", "lab_emblem.png"),
        os.path.join(APP_DIR, "ui", "assets", "brand", "logo_mark.png"),
        os.path.join(APP_DIR, "ui", "assets", "brand", "logo_full.png"),
    ):
        if os.path.exists(cand):
            return cand
    return ""


def _esc(value):
    return (
        str(value or "")
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )


def _format_styled_brand_name(raw_name):
    txt = (raw_name or "").strip()
    if not txt:
        return ""
    return f'<font name="Helvetica-Bold" size="18" color="#09677E">{_esc(txt.upper())}</font>'


def generate_lab_report_pdf(order_id, output_path):
    conn = get_conn()
    cur = conn.cursor()
    settings = dict(cur.execute("SELECT * FROM lab_settings WHERE id = 1").fetchone())
    order = dict(cur.execute("SELECT * FROM lab_orders WHERE id = ?", (order_id,)).fetchone())
    rows = [
        dict(r)
        for r in cur.execute("SELECT * FROM order_results WHERE order_id = ? ORDER BY test_id, sort_order", (order_id,)).fetchall()
    ]
    conn.close()

    top_margin = max(10, int(settings.get("top_margin_mm") or 12)) * mm
    doc = SimpleDocTemplate(
        output_path,
        pagesize=A4,
        leftMargin=15 * mm,
        rightMargin=15 * mm,
        topMargin=top_margin,
        bottomMargin=15 * mm,
    )
    story = []

    if settings.get("show_header", 1) == 1:
        logo_cell = ""
        logo_path = _resolve_logo_path(settings.get("logo_path"))
        if logo_path:
            try:
                logo_cell = Image(logo_path, width=23 * mm, height=23 * mm)
            except Exception:
                logo_cell = ""

        title_style = ParagraphStyle(
            "LabTitle",
            fontName="Helvetica-Bold",
            fontSize=18,
            leading=22,
            textColor=colors.HexColor("#06333F"),
            alignment=TA_CENTER,
            spaceAfter=2,
        )
        sub_style = ParagraphStyle(
            "LabSub",
            fontName="Times-Italic",
            fontSize=10,
            leading=13,
            textColor=colors.HexColor("#09677E"),
            alignment=TA_CENTER,
            spaceAfter=2,
        )
        addr_style = ParagraphStyle(
            "LabAddr",
            fontName="Helvetica",
            fontSize=8.5,
            leading=11,
            textColor=colors.HexColor("#334155"),
            alignment=TA_CENTER,
        )

        brand_html = _format_styled_brand_name(settings.get("lab_name") or "")
        tagline_txt = _esc((settings.get("tagline") or "").strip())
        addr_txt = _esc((settings.get("address") or "").strip())
        phone_txt = _esc((settings.get("phone") or "").strip())
        contact_line = " | ".join([x for x in [addr_txt, f"Ph: {phone_txt}" if phone_txt else ""] if x])

        header_text = [Paragraph(brand_html, title_style)]
        if tagline_txt:
            header_text.append(Paragraph(tagline_txt, sub_style))
        if contact_line:
            header_text.append(Paragraph(contact_line, addr_style))

        hdr_table = Table([[logo_cell, header_text, ""]], colWidths=[26 * mm, 128 * mm, 26 * mm])
        hdr_table.setStyle(
            TableStyle([
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LINEBELOW", (0, 0), (-1, -1), 1.6, colors.HexColor("#09677E")),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
            ])
        )
        story.append(hdr_table)
        story.append(Spacer(1, 6 * mm))

    lbl = ParagraphStyle("PLbl", fontName="Times-BoldItalic", fontSize=10.5)
    val = ParagraphStyle("PVal", fontName="Times-BoldItalic", fontSize=10.5)
    age_sex = f"{order.get('age_text') or '-'} / {order.get('gender') or '-'}"
    p_data = [
        [Paragraph("ID No", lbl), Paragraph(_esc(order["lab_no"]), val), Paragraph("Date", lbl), Paragraph(_esc(order.get("reporting_date") or ""), val)],
        [Paragraph("Name", lbl), Paragraph(_esc(order["patient_name"]), val), Paragraph("Age/Sex", lbl), Paragraph(_esc(age_sex), val)],
        [Paragraph("Ref By", lbl), Paragraph(_esc(order.get("ref_by") or "Self"), val), Paragraph("Spec", lbl), Paragraph(_esc(order.get("specimen") or "Blood"), val)],
    ]
    p_table = Table(p_data, colWidths=[22 * mm, 68 * mm, 24 * mm, 66 * mm])
    p_table.setStyle(
        TableStyle([
            ("BOX", (0, 0), (-1, -1), 1.2, colors.black),
            ("INNERGRID", (0, 0), (-1, -1), 0.7, colors.black),
            ("TOPPADDING", (0, 0), (-1, -1), 4),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ("LEFTPADDING", (0, 0), (-1, -1), 6),
        ])
    )
    story.append(p_table)
    story.append(Spacer(1, 7 * mm))

    grouped = {}
    for r in rows:
        grouped.setdefault(r["test_id"], []).append(r)

    test_heading_style = ParagraphStyle("TestHead", fontName="Times-Bold", fontSize=17, alignment=TA_CENTER, spaceAfter=6)
    th_style = ParagraphStyle("TH", fontName="Times-BoldItalic", fontSize=10.5, alignment=TA_CENTER)
    th_left = ParagraphStyle("THL", fontName="Times-BoldItalic", fontSize=10.5, alignment=TA_LEFT)
    td_left = ParagraphStyle("TDL", fontName="Times-BoldItalic", fontSize=10, alignment=TA_LEFT)
    td_center = ParagraphStyle("TDC", fontName="Times-BoldItalic", fontSize=10, alignment=TA_CENTER)
    note_style = ParagraphStyle("NoteSt", fontName="Times-BoldItalic", fontSize=9.5, spaceBefore=6, spaceAfter=4)

    for tid, items in grouped.items():
        t_name = _esc(items[0]["test_name"])
        t_note = _esc(items[0].get("test_note") or "")
        story.append(Paragraph(t_name, test_heading_style))
        story.append(Spacer(1, 2 * mm))
        table_rows = [[
            Paragraph("TEST", th_left),
            Paragraph("RESULT", th_style),
            Paragraph("UNIT", th_style),
            Paragraph("NORMAL RANGE", th_style),
        ]]
        for it in items:
            res_txt = _esc(it.get("result_value") or "")
            flag = _esc(it.get("flag") or "")
            if flag in ("HIGH", "LOW", "ABNORMAL"):
                res_txt = f"<u>{res_txt} ({flag})</u>"
            table_rows.append([
                Paragraph(_esc(it["param_name"]), td_left),
                Paragraph(res_txt, td_center),
                Paragraph(_esc(it.get("unit") or ""), td_center),
                Paragraph(_esc(it.get("normal_range") or "").replace("\n", "<br/>"), td_center),
            ])
        r_table = Table(table_rows, colWidths=[52 * mm, 38 * mm, 26 * mm, 64 * mm])
        r_table.setStyle(
            TableStyle([
                ("BOX", (0, 0), (-1, -1), 1.2, colors.black),
                ("INNERGRID", (0, 0), (-1, -1), 0.6, colors.black),
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#F1F5F9")),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
                ("LEFTPADDING", (0, 0), (-1, -1), 5),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ])
        )
        story.append(r_table)
        if t_note:
            story.append(Paragraph(t_note, note_style))
        story.append(Spacer(1, 5 * mm))

    date_style = ParagraphStyle("DtSt", fontName="Times-BoldItalic", fontSize=10, leading=14)
    story.append(Paragraph(f"Collection Date: &nbsp; {_esc(order.get('collection_date') or '')}", date_style))
    story.append(Paragraph(f"Reporting Date: &nbsp;&nbsp; {_esc(order.get('reporting_date') or '')}", date_style))
    story.append(Spacer(1, 5 * mm))

    if settings.get("footer_note"):
        promo_style = ParagraphStyle("Promo", fontName="Times-BoldItalic", fontSize=10, alignment=TA_CENTER, leading=13)
        story.append(Paragraph(_esc(settings["footer_note"]), promo_style))
        story.append(Spacer(1, 14 * mm))

    signers = json.loads(settings.get("signers_json") or "[]")
    if signers:
        sig_style = ParagraphStyle("SigSt", fontName="Times-BoldItalic", fontSize=9.5, leading=12)
        sig_cells = []
        for s in signers[:3]:
            txt = f"<b>{_esc(s.get('name', ''))}</b><br/>{_esc(s.get('title', '')).replace(chr(10), '<br/>')}"
            sig_cells.append(Paragraph(txt, sig_style))
        while len(sig_cells) < 3:
            sig_cells.append("")
        sig_table = Table([sig_cells], colWidths=[60 * mm, 60 * mm, 60 * mm])
        sig_table.setStyle(
            TableStyle([
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("LEFTPADDING", (0, 0), (-1, -1), 2),
            ])
        )
        story.append(sig_table)

    verify_style = ParagraphStyle(
        "VerifyFoot",
        fontName="Helvetica",
        fontSize=7.5,
        textColor=colors.HexColor("#64748B"),
        alignment=TA_CENTER,
        spaceBefore=10,
    )
    story.append(
        Paragraph(
            f"Verified Clinical Report &bull; Lab ID: {_esc(order['lab_no'])} &bull; Status: {_esc(order.get('status') or 'Completed')} &bull; Homigo Care Diagnostic Lab Suite v8.0",
            verify_style,
        )
    )

    doc.build(story)
    return output_path


def generate_receipt_pdf(order_id, output_path, test_items=None):
    conn = get_conn()
    cur = conn.cursor()
    settings = dict(cur.execute("SELECT * FROM lab_settings WHERE id = 1").fetchone())
    order = dict(cur.execute("SELECT * FROM lab_orders WHERE id = ?", (order_id,)).fetchone())
    if not test_items:
        rows = cur.execute(
            """
            SELECT DISTINCT r.test_id, r.test_name, COALESCE(c.fee, 0) AS fee
            FROM order_results r
            LEFT JOIN test_catalog c ON c.id = r.test_id
            WHERE r.order_id = ?
            """,
            (order_id,),
        ).fetchall()
        test_items = [{"name": r["test_name"], "fee": float(r["fee"] or 0)} for r in rows]
    conn.close()

    doc = SimpleDocTemplate(output_path, pagesize=(80 * mm, 190 * mm), leftMargin=5 * mm, rightMargin=5 * mm, topMargin=6 * mm, bottomMargin=6 * mm)
    st_c = ParagraphStyle("RC", fontName="Helvetica-Bold", fontSize=11.5, leading=14, textColor=colors.HexColor("#06333F"), alignment=TA_CENTER)
    st_s = ParagraphStyle("RS", fontName="Helvetica", fontSize=8, alignment=TA_CENTER)
    st_l = ParagraphStyle("RL", fontName="Helvetica", fontSize=8.5, leading=12)
    st_r = ParagraphStyle("RR", fontName="Helvetica", fontSize=8.5, leading=12, alignment=TA_RIGHT)

    total_fee = float(order["total_fee"] or 0)
    discount = float(order["discount"] or 0)
    net_fee = max(0.0, total_fee - discount)
    paid = float(order["paid_amount"] or 0)
    balance = net_fee - paid

    brand_rcpt = _esc((settings.get("lab_name") or "").strip().upper())
    story = [
        Paragraph(brand_rcpt, st_c),
        Paragraph(_esc(settings.get("phone") or ""), st_s),
        Paragraph("<b>PATIENT TEST RECEIPT</b>", st_s),
        Spacer(1, 3 * mm),
        Paragraph(f"<b>Lab ID:</b> {_esc(order['lab_no'])} &nbsp;&nbsp; <b>Date:</b> {_esc(order['collection_date'])}", st_l),
        Paragraph(f"<b>Patient:</b> {_esc(order['patient_name'])} ({_esc(order['age_text'])}/{_esc(order['gender'])})", st_l),
        Paragraph(f"<b>Ref By:</b> {_esc(order['ref_by'])}", st_l),
        Spacer(1, 3 * mm),
    ]

    item_rows = [[Paragraph("<b>Test</b>", st_l), Paragraph("<b>Charges</b>", st_r)]]
    for it in test_items:
        item_rows.append([
            Paragraph(_esc(it.get("name", "")), st_l),
            Paragraph(f"Rs. {float(it.get('fee', 0)):.0f}", st_r),
        ])
    tbl = Table(item_rows, colWidths=[45 * mm, 25 * mm])
    tbl.setStyle(
        TableStyle([
            ("LINEABOVE", (0, 0), (-1, 0), 0.8, colors.black),
            ("LINEBELOW", (0, 0), (-1, 0), 0.8, colors.black),
            ("LINEBELOW", (0, -1), (-1, -1), 0.8, colors.black),
            ("TOPPADDING", (0, 0), (-1, -1), 2),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
        ])
    )
    story.append(tbl)
    story.append(Spacer(1, 3 * mm))

    sum_rows = [
        [Paragraph("Gross Total:", st_l), Paragraph(f"Rs. {total_fee:.0f}", st_r)],
        [Paragraph("Discount:", st_l), Paragraph(f"- Rs. {discount:.0f}", st_r)],
        [Paragraph("<b>Net Payable:</b>", st_l), Paragraph(f"<b>Rs. {net_fee:.0f}</b>", st_r)],
        [Paragraph("Paid Amount:", st_l), Paragraph(f"Rs. {paid:.0f}", st_r)],
        [Paragraph("<b>Balance Due:</b>", st_l), Paragraph(f"<b>Rs. {balance:.0f}</b>", st_r)],
    ]
    stbl = Table(sum_rows, colWidths=[42 * mm, 28 * mm])
    stbl.setStyle(
        TableStyle([
            ("TOPPADDING", (0, 0), (-1, -1), 1.5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 1.5),
        ])
    )
    story.append(stbl)
    doc.build(story)
    return output_path
