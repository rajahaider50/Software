import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { LabOrder, LabSettings, OrderResultRow } from '../types/lab';

export function generateLabReportPdf(order: LabOrder, results: OrderResultRow[], settings: LabSettings): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const topMargin = Math.max(10, Number(settings.top_margin_mm || 12));
  let y = topMargin;

  if (settings.show_header === 1) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.setTextColor(6, 51, 63);
    doc.text((settings.lab_name || 'HOMIGO CARE DIAGNOSTIC LABORATORY').toUpperCase(), 105, y + 4, { align: 'center' });
    y += 9;

    if (settings.tagline) {
      doc.setFont('times', 'italic');
      doc.setFontSize(10);
      doc.setTextColor(9, 103, 126);
      doc.text(settings.tagline, 105, y, { align: 'center' });
      y += 5;
    }

    const contact = [settings.address, settings.phone ? `Ph: ${settings.phone}` : ''].filter(Boolean).join(' | ');
    if (contact) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(74, 102, 112);
      doc.text(contact, 105, y, { align: 'center' });
      y += 4;
    }

    doc.setDrawColor(9, 103, 126);
    doc.setLineWidth(0.6);
    doc.line(15, y + 1, 195, y + 1);
    y += 7;
  }

  autoTable(doc, {
    startY: y,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: {
      font: 'times',
      fontStyle: 'bolditalic',
      fontSize: 10,
      textColor: [15, 23, 42],
      lineColor: [15, 23, 42],
      lineWidth: 0.25,
      cellPadding: 2.2,
    },
    columnStyles: {
      0: { cellWidth: 22 },
      1: { cellWidth: 68 },
      2: { cellWidth: 24 },
      3: { cellWidth: 66 },
    },
    body: [
      ['ID No', order.lab_no, 'Date', order.reporting_date || '-'],
      ['Name', order.patient_name, 'Age/Sex', `${order.age_text || '-'} / ${order.gender || '-'}`],
      ['Ref By', order.ref_by || 'Self', 'Spec', order.specimen || 'Blood'],
    ],
  });

  y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  const grouped = new Map<number, OrderResultRow[]>();
  for (const r of results) {
    const arr = grouped.get(r.test_id) || [];
    arr.push(r);
    grouped.set(r.test_id, arr);
  }

  for (const items of grouped.values()) {
    if (y > 245) {
      doc.addPage();
      y = topMargin;
    }
    const tName = items[0]?.test_name || '';
    const tNote = items[0]?.test_note || '';

    doc.setFont('times', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(11, 37, 69);
    doc.text(tName, 105, y, { align: 'center' });
    y += 3;

    autoTable(doc, {
      startY: y,
      margin: { left: 15, right: 15 },
      theme: 'grid',
      headStyles: {
        fillColor: [241, 245, 249],
        textColor: [15, 23, 42],
        font: 'times',
        fontStyle: 'bolditalic',
        fontSize: 10,
        halign: 'center',
      },
      styles: {
        font: 'times',
        fontStyle: 'bolditalic',
        fontSize: 9.5,
        textColor: [15, 23, 42],
        lineColor: [30, 41, 59],
        lineWidth: 0.25,
        cellPadding: 2,
      },
      columnStyles: {
        0: { cellWidth: 52, halign: 'left' },
        1: { cellWidth: 38, halign: 'center' },
        2: { cellWidth: 26, halign: 'center' },
        3: { cellWidth: 64, halign: 'center' },
      },
      head: [['TEST', 'RESULT', 'UNIT', 'NORMAL RANGE']],
      body: items.map((it) => {
        const resVal = it.result_value || '';
        const flagSuffix = it.flag ? ` (${it.flag})` : '';
        return [it.param_name, `${resVal}${flagSuffix}`, it.unit || '', it.normal_range || ''];
      }),
    });

    y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
    if (tNote) {
      doc.setFont('times', 'bolditalic');
      doc.setFontSize(9);
      doc.setTextColor(51, 65, 85);
      const splitNote = doc.splitTextToSize(tNote, 180);
      doc.text(splitNote, 15, y);
      y += splitNote.length * 4 + 3;
    } else {
      y += 2;
    }
  }

  if (y > 245) {
    doc.addPage();
    y = topMargin;
  }

  doc.setFont('times', 'bolditalic');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Collection Date: ${order.collection_date || '-'}`, 15, y);
  y += 4.5;
  doc.text(`Reporting Date: ${order.reporting_date || '-'}`, 15, y);
  y += 7;

  if (settings.footer_note) {
    doc.setFont('times', 'italic');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    const footerLines = doc.splitTextToSize(settings.footer_note, 180);
    doc.text(footerLines, 105, y, { align: 'center' });
    y += footerLines.length * 4 + 10;
  }

  const signers = (settings.signers || []).slice(0, 3);
  if (signers.length > 0) {
    if (y > 270) {
      doc.addPage();
      y = topMargin + 15;
    }
    const colW = 60;
    signers.forEach((s, idx) => {
      const x = 15 + idx * colW;
      doc.setFont('times', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text(s.name || '', x, y);
      doc.setFont('times', 'italic');
      doc.setFontSize(8.5);
      const titleLines = String(s.title || '').split('\n');
      titleLines.forEach((line, li) => {
        doc.text(line, x, y + 4 + li * 3.8);
      });
    });
  }

  doc.save(`Lab_Report_${order.lab_no.replace('/', '-')}_${order.patient_name.replace(/\s+/g, '_')}.pdf`);
}

export function generateReceiptPdf(
  order: LabOrder,
  tests: Array<{ test_name?: string; name?: string; fee: number }>,
  settings: LabSettings
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [80, 190] });
  let y = 8;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(11, 37, 69);
  const titleLines = doc.splitTextToSize((settings.lab_name || 'PATHOLOGY LAB').toUpperCase(), 70);
  doc.text(titleLines, 40, y, { align: 'center' });
  y += titleLines.length * 4.5 + 1;

  if (settings.phone) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);
    doc.text(settings.phone, 40, y, { align: 'center' });
    y += 4;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('PATIENT TEST RECEIPT', 40, y, { align: 'center' });
  y += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(15, 23, 42);
  doc.text(`Lab ID: ${order.lab_no}   Date: ${order.collection_date || '-'}`, 5, y);
  y += 4;
  doc.text(`Patient: ${order.patient_name} (${order.age_text || '-'}/${order.gender || '-'})`, 5, y);
  y += 4;
  doc.text(`Ref By: ${order.ref_by || 'Self'}`, 5, y);
  y += 4;

  autoTable(doc, {
    startY: y,
    margin: { left: 5, right: 5 },
    theme: 'plain',
    headStyles: {
      font: 'helvetica',
      fontStyle: 'bold',
      fontSize: 8,
      textColor: [15, 23, 42],
    },
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: 1.5,
      textColor: [15, 23, 42],
    },
    columnStyles: {
      0: { cellWidth: 46 },
      1: { cellWidth: 24, halign: 'right' },
    },
    head: [['Test', 'Charges']],
    body: tests.map((t) => [String(t.test_name || t.name || ''), `Rs. ${Number(t.fee || 0).toFixed(0)}`]),
  });

  y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
  const totalFee = Number(order.total_fee || 0);
  const discount = Number(order.discount || 0);
  const netFee = Math.max(0, totalFee - discount);
  const paid = Number(order.paid_amount || 0);
  const balance = Math.max(0, netFee - paid);

  autoTable(doc, {
    startY: y,
    margin: { left: 5, right: 5 },
    theme: 'plain',
    styles: { font: 'helvetica', fontSize: 8, cellPadding: 1.2 },
    columnStyles: { 0: { cellWidth: 42 }, 1: { cellWidth: 28, halign: 'right' } },
    body: [
      ['Gross Total:', `Rs. ${totalFee.toFixed(0)}`],
      ['Discount:', `- Rs. ${discount.toFixed(0)}`],
      ['Net Payable:', `Rs. ${netFee.toFixed(0)}`],
      ['Paid Amount:', `Rs. ${paid.toFixed(0)}`],
      ['Balance Due:', `Rs. ${balance.toFixed(0)}`],
    ],
  });

  doc.save(`Receipt_${order.lab_no.replace('/', '-')}_${order.patient_name.replace(/\s+/g, '_')}.pdf`);
}
