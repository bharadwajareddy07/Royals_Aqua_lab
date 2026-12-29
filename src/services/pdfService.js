import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatDate } from '../utils/format.js';
import { safeFileName } from '../utils/id.js';

function displayVal(val) {
  if (val === null || val === undefined || val === '') return '';
  return String(val);
}

/**
 * Generates an A4 Landscape PDF reproducing Basic Report.docx layout.
 * Returns { blob, fileName, doc }.
 */
export function generateWaterAnalysisPdf({ report, customer, samples = [], settings = {} }) {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 297
  const pageHeight = doc.internal.pageSize.getHeight(); // 210
  const margin = 10;
  const innerWidth = pageWidth - margin * 2;

  const labName = settings.labName || 'ROYALS AQUA LAB';
  const subtitle = settings.subtitle || 'WATER QUALITY ANALYSIS FISH & SHRIMP DISEASE DIAGNOSIS';
  const address =
    settings.address || 'Tammi Raju Nagar ,Youth Club Road BHIMAVARAM-Pin-534204-Phone-8331029365';
  const reportHeading = settings.reportHeading || 'WATER ANALYSIS REPORT';
  const ranges = settings.optimumRanges || {};
  const sig = settings.signatureSettings || {};
  const datePattern = settings.dateFormat || 'dd/MM/yyyy';

  const drawFrame = () => {
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.7);
    doc.rect(margin - 3, margin - 3, innerWidth + 6, pageHeight - margin * 2 + 6);
  };

  drawFrame();

  // Laboratory Header
  let y = margin + 7;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(20, 43, 69); // #142B45
  doc.text(labName, pageWidth / 2, y, { align: 'center' });

  // Blue subtitle banner
  y += 4;
  const bannerW = innerWidth - 40;
  const bannerX = (pageWidth - bannerW) / 2;
  doc.setFillColor(79, 129, 189);
  doc.setDrawColor(36, 91, 131);
  doc.setLineWidth(0.4);
  doc.rect(bannerX, y, bannerW, 8.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.text(subtitle, pageWidth / 2, y + 5.7, { align: 'center' });

  // Address line (underlined)
  y += 14.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(0, 0, 0);
  doc.text(address, pageWidth / 2, y, { align: 'center' });
  const addrWidth = doc.getTextWidth(address);
  doc.setLineWidth(0.3);
  doc.line((pageWidth - addrWidth) / 2, y + 0.8, (pageWidth + addrWidth) / 2, y + 0.8);

  // Red underlined report heading
  y += 9;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(192, 0, 0);
  doc.text(reportHeading, pageWidth / 2, y, { align: 'center' });
  const headW = doc.getTextWidth(reportHeading);
  doc.setDrawColor(192, 0, 0);
  doc.setLineWidth(0.35);
  doc.line((pageWidth - headW) / 2, y + 0.8, (pageWidth + headW) / 2, y + 0.8);

  // Customer info block
  y += 8;
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(9.5);

  const cust = customer || report.customerSnapshot || {};
  const labelX = margin + 4;
  const colonX = margin + 26;
  const valX = margin + 30;

  doc.setFont('helvetica', 'bold');
  doc.text('Name', labelX, y);
  doc.text(':', colonX, y);
  doc.setFont('helvetica', 'normal');
  doc.text(displayVal(cust.name), valX, y);

  doc.setFont('helvetica', 'bold');
  doc.text('Date :', pageWidth - margin - 48, y);
  doc.setFont('helvetica', 'normal');
  doc.text(formatDate(report.analysisDate, datePattern), pageWidth - margin - 36, y);

  y += 5.5;
  doc.setFont('helvetica', 'bold');
  doc.text('Village', labelX, y);
  doc.text(':', colonX, y);
  doc.setFont('helvetica', 'normal');
  doc.text(displayVal(cust.village), valX, y);

  doc.setFont('helvetica', 'bold');
  doc.text('Report No :', pageWidth - margin - 48, y);
  doc.setFont('helvetica', 'normal');
  doc.text(displayVal(report.reportNumber), pageWidth - margin - 27, y);

  y += 5.5;
  doc.setFont('helvetica', 'bold');
  doc.text('Phone', labelX, y);
  doc.text(':', colonX, y);
  doc.setFont('helvetica', 'normal');
  doc.text(displayVal(cust.phone), valX, y);

  // Table headers matching Basic Report.docx
  const tableHead = [
    [
      { content: 'S.No', rowSpan: 2, styles: { valign: 'middle' } },
      { content: 'Tank No', rowSpan: 2, styles: { valign: 'middle' } },
      { content: 'DOC', rowSpan: 2, styles: { valign: 'middle' } },
      { content: 'Sal', rowSpan: 2, styles: { valign: 'middle' } },
      { content: 'pH', rowSpan: 2, styles: { valign: 'middle' } },
      { content: 'Alkalinity', colSpan: 3, styles: { fillColor: [255, 192, 0], textColor: [0, 0, 0] } },
      { content: 'Hardness', colSpan: 3, styles: { fillColor: [146, 208, 80], textColor: [0, 0, 0] } },
      { content: 'Ammonia', colSpan: 2, styles: { fillColor: [237, 125, 49], textColor: [255, 255, 255] } },
      { content: 'No2', rowSpan: 2, styles: { fillColor: [237, 125, 49], textColor: [255, 255, 255], valign: 'middle' } },
      { content: 'Do', rowSpan: 2, styles: { valign: 'middle' } },
      { content: 'Na', rowSpan: 2, styles: { valign: 'middle' } },
      { content: 'K', rowSpan: 2, styles: { valign: 'middle' } },
      { content: 'H2S', rowSpan: 2, styles: { valign: 'middle' } },
      { content: 'Cl', rowSpan: 2, styles: { valign: 'middle' } },
      { content: 'Fe', rowSpan: 2, styles: { valign: 'middle' } },
    ],
    [
      { content: 'Total', styles: { fillColor: [255, 192, 0], textColor: [0, 0, 0] } },
      { content: 'CO3', styles: { fillColor: [255, 192, 0], textColor: [0, 0, 0] } },
      { content: 'HCO3', styles: { fillColor: [255, 192, 0], textColor: [0, 0, 0] } },
      { content: 'Total', styles: { fillColor: [146, 208, 80], textColor: [0, 0, 0] } },
      { content: 'Ca++', styles: { fillColor: [146, 208, 80], textColor: [0, 0, 0] } },
      { content: 'Mg++', styles: { fillColor: [146, 208, 80], textColor: [0, 0, 0] } },
      { content: 'TAN', styles: { fillColor: [237, 125, 49], textColor: [255, 255, 255] } },
      { content: 'Union', styles: { fillColor: [237, 125, 49], textColor: [255, 255, 255] } },
    ],
  ];

  // Build rows (minimum 4 rows to match Basic Report.docx look)
  const bodyRows = samples.map((s, idx) => {
    const wp = s.waterParameters || {};
    return [
      String(idx + 1),
      displayVal(s.tankNumber),
      displayVal(s.doc),
      displayVal(s.salinity),
      displayVal(s.ph),
      displayVal(wp.alkalinityTotal),
      displayVal(wp.co3),
      displayVal(wp.hco3),
      displayVal(wp.hardnessTotal),
      displayVal(wp.ca),
      displayVal(wp.mg),
      displayVal(wp.ammoniaTan),
      displayVal(wp.ammoniaUnion),
      displayVal(wp.no2),
      displayVal(wp.do),
      displayVal(wp.na),
      displayVal(wp.k),
      displayVal(wp.h2s),
      displayVal(wp.cl),
      displayVal(wp.fe),
    ];
  });

  while (bodyRows.length < 4) {
    bodyRows.push(Array(20).fill(''));
  }

  // Optimum Range row (light yellow #FFF2CC, Do cell unshaded)
  const optimumRow = [
    { content: 'Optimum Range', colSpan: 3, styles: { fillColor: [255, 242, 204], fontStyle: 'bold', halign: 'center' } },
    { content: ranges.salinity ?? '5-25', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: ranges.ph ?? '7.5-8.5', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: ranges.alkalinityTotal ?? '100-300', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: ranges.co3 ?? '0-30', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: ranges.hco3 ?? '100-300', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: ranges.hardnessTotal ?? '300-3000', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: ranges.ca ?? 'Salinity', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: ranges.mg ?? 'Salinity', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: ranges.ammoniaTan ?? '< 0.5', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: ranges.ammoniaUnion ?? '< 0.2', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: ranges.no2 ?? '< 0.25', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: ranges.do ?? '4<', styles: { fillColor: [255, 255, 255], fontStyle: 'bold' } },
    { content: ranges.na ?? 'Salinity', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: ranges.k ?? 'Salinity', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: ranges.h2s ?? '< 0.02', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: ranges.cl ?? '< 0.02', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: ranges.fe ?? '< 0.02', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
  ];

  bodyRows.push(optimumRow);

  autoTable(doc, {
    startY: y + 7,
    head: tableHead,
    body: bodyRows,
    margin: { left: margin, right: margin, bottom: 38 },
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 7.5,
      halign: 'center',
      valign: 'middle',
      cellPadding: 2,
      lineColor: [0, 0, 0],
      lineWidth: 0.25,
      textColor: [0, 0, 0],
      minCellHeight: 7,
    },
    headStyles: {
      fillColor: [255, 255, 255],
      textColor: [0, 0, 0],
      fontStyle: 'bold',
      fontSize: 7.8,
      lineColor: [0, 0, 0],
      lineWidth: 0.25,
    },
    columnStyles: {
      0: { cellWidth: 9.5 },  // S.No
      1: { cellWidth: 14 },   // Tank No
      2: { cellWidth: 11 },   // DOC
      3: { cellWidth: 12 },   // Sal
      4: { cellWidth: 13 },   // pH
      5: { cellWidth: 16 },   // Alk Total
      6: { cellWidth: 12 },   // CO3
      7: { cellWidth: 15 },   // HCO3
      8: { cellWidth: 17 },   // Hard Total
      9: { cellWidth: 13 },   // Ca++
      10: { cellWidth: 13 },  // Mg++
      11: { cellWidth: 13 },  // TAN
      12: { cellWidth: 13.5 },// Union
      13: { cellWidth: 13.5 },// No2
      14: { cellWidth: 12.5 },// Do
      15: { cellWidth: 13 },  // Na
      16: { cellWidth: 13 },  // K
      17: { cellWidth: 13.5 },// H2S
      18: { cellWidth: 13 },  // Cl
      19: { cellWidth: 13.5 },// Fe
    },
    didDrawPage: () => {
      drawFrame();
    },
  });

  // Remarks and Signatures
  let footerY = (doc.lastAutoTable?.finalY || y + 55) + 11;
  if (footerY > pageHeight - 40) {
    doc.addPage();
    drawFrame();
    footerY = margin + 12;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(192, 0, 0);
  doc.text('Remarks and recommendation:-', margin + 2, footerY);

  if (report.remarks && report.remarks.trim()) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(32, 43, 56);
    const splitRemarks = doc.splitTextToSize(report.remarks.trim(), innerWidth - 8);
    doc.text(splitRemarks, margin + 4, footerY + 6.5);
  }

  const sigY = Math.max(footerY + 28, pageHeight - 30);

  if (sig.inchargeImage) {
    try {
      doc.addImage(sig.inchargeImage, 'PNG', margin + 22, sigY - 16, 36, 13);
    } catch {
      // Ignore invalid optional image
    }
  }
  if (sig.technicianImage) {
    try {
      doc.addImage(sig.technicianImage, 'PNG', pageWidth - margin - 62, sigY - 16, 36, 13);
    } catch {
      // Ignore invalid optional image
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(112, 48, 160); // Purple matching original docx
  doc.text(sig.inchargeLabel || 'Lab Incharge', margin + 40, sigY, { align: 'center' });
  doc.text(sig.technicianLabel || 'Lab Technician', pageWidth - margin - 44, sigY, { align: 'center' });

  const fileName = `ROYALS_AQUA_REPORT_${safeFileName(report.reportNumber || 'DRAFT')}.pdf`;
  const blob = doc.output('blob');

  return { blob, fileName, doc };
}
