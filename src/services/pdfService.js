import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { safeFileName } from '../utils/id.js';

export const LAB_REPORT_INFO = {
  labName: 'ROYALS AQUA LAB',
  subtitle: 'WATER QUALITY ANALYSIS FISH & SHRIMP DISEASE DIAGNOSIS',
  address: 'Tammi Raju Nagar ,Youth Club Road BHIMAVARAM-Pin-534204-Phone-8331029365',
  reportHeading: 'WATER ANALYSIS REPORT',
  inchargeLabel: 'Lab Incharge',
  technicianLabel: 'Lab Technician',
};

function formatReportDate(value) {
  if (!value) return '';
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) return `${match[3]}/${match[2]}/${match[1]}`;
  return String(value);
}

function displayVal(val) {
  if (val === null || val === undefined || val === '') return '';
  return String(val);
}

function loadLogoDataUrl() {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 512;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, size, size);
        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = '/logo.png';
  });
}

/**
 * Generates an A4 Landscape PDF reproducing Basic Report.docx layout verbatim.
 * Runs 100% in browser memory with zero storage or backend.
 */
export async function generateWaterAnalysisPdf({ customer = {}, samples = [] }) {
  const logoDataUrl = await loadLogoDataUrl();
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 297
  const pageHeight = doc.internal.pageSize.getHeight(); // 210
  const margin = 10;
  const innerWidth = pageWidth - margin * 2;

  const drawFrame = () => {
    doc.setDrawColor(0, 0, 0);
    doc.setLineWidth(0.7);
    doc.rect(margin - 3, margin - 3, innerWidth + 6, pageHeight - margin * 2 + 6);
  };

  drawFrame();

  // Laboratory Header (matching Basic Report.docx)
  if (logoDataUrl) {
    doc.addImage(logoDataUrl, 'PNG', margin + 4, margin, 26, 26);
  }
  let y = margin + 7;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(20, 43, 69);
  doc.text(LAB_REPORT_INFO.labName, pageWidth / 2, y, { align: 'center' });

  // Subtitle banner (matching Basic Report.docx)
  y += 4;
  const bannerW = logoDataUrl ? innerWidth - 76 : innerWidth - 40;
  const bannerX = (pageWidth - bannerW) / 2;
  doc.setFillColor(79, 129, 189);
  doc.setDrawColor(36, 91, 131);
  doc.setLineWidth(0.4);
  doc.rect(bannerX, y, bannerW, 8.5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.text(LAB_REPORT_INFO.subtitle, pageWidth / 2, y + 5.7, { align: 'center' });

  // Address line (underlined)
  y += 14.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(0, 0, 0);
  doc.text(LAB_REPORT_INFO.address, pageWidth / 2, y, { align: 'center' });
  const addrWidth = doc.getTextWidth(LAB_REPORT_INFO.address);
  doc.setLineWidth(0.3);
  doc.line((pageWidth - addrWidth) / 2, y + 0.8, (pageWidth + addrWidth) / 2, y + 0.8);

  // Red underlined report heading
  y += 9;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(192, 0, 0);
  doc.text(LAB_REPORT_INFO.reportHeading, pageWidth / 2, y, { align: 'center' });
  const headW = doc.getTextWidth(LAB_REPORT_INFO.reportHeading);
  doc.setDrawColor(192, 0, 0);
  doc.setLineWidth(0.35);
  doc.line((pageWidth - headW) / 2, y + 0.8, (pageWidth + headW) / 2, y + 0.8);

  // Customer info block
  y += 8;
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(9.5);

  const labelX = margin + 4;
  const colonX = margin + 26;
  const valX = margin + 30;

  doc.setFont('helvetica', 'bold');
  doc.text('Name', labelX, y);
  doc.text(':', colonX, y);
  doc.setFont('helvetica', 'normal');
  doc.text(displayVal(customer.name), valX, y);

  doc.setFont('helvetica', 'bold');
  doc.text('Date :', pageWidth - margin - 46, y);
  doc.setFont('helvetica', 'normal');
  doc.text(formatReportDate(customer.analysisDate), pageWidth - margin - 34, y);

  y += 5.5;
  doc.setFont('helvetica', 'bold');
  doc.text('Village', labelX, y);
  doc.text(':', colonX, y);
  doc.setFont('helvetica', 'normal');
  doc.text(displayVal(customer.village), valX, y);

  y += 5.5;
  doc.setFont('helvetica', 'bold');
  doc.text('Phone', labelX, y);
  doc.text(':', colonX, y);
  doc.setFont('helvetica', 'normal');
  doc.text(displayVal(customer.phone), valX, y);

  // Exact 20-column table headers from Basic Report.docx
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

  // Sample rows (minimum 4 rows matching Basic Report.docx)
  const bodyRows = samples.map((s, idx) => {
    const wp = s.results || {};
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

  // Exact Optimum Range row from Basic Report.docx
  bodyRows.push([
    { content: 'Optimum Range', colSpan: 3, styles: { fillColor: [255, 242, 204], fontStyle: 'bold', halign: 'center' } },
    { content: '5-25', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: '7.5-8.5', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: '100-300', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: '0-30', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: '100-300', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: '300-3000', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: 'Salinity', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: 'Salinity', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: '< 0.5', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: '< 0.2', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: '< 0.25', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: '4<', styles: { fillColor: [255, 255, 255], fontStyle: 'bold' } },
    { content: 'Salinity', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: 'Salinity', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: '< 0.02', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: '< 0.02', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
    { content: '< 0.02', styles: { fillColor: [255, 242, 204], fontStyle: 'bold' } },
  ]);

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
      0: { cellWidth: 9.5 },
      1: { cellWidth: 14 },
      2: { cellWidth: 11 },
      3: { cellWidth: 12 },
      4: { cellWidth: 13 },
      5: { cellWidth: 16 },
      6: { cellWidth: 12 },
      7: { cellWidth: 15 },
      8: { cellWidth: 17 },
      9: { cellWidth: 13 },
      10: { cellWidth: 13 },
      11: { cellWidth: 13 },
      12: { cellWidth: 13.5 },
      13: { cellWidth: 13.5 },
      14: { cellWidth: 12.5 },
      15: { cellWidth: 13 },
      16: { cellWidth: 13 },
      17: { cellWidth: 13.5 },
      18: { cellWidth: 13 },
      19: { cellWidth: 13.5 },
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

  const remarksLabel = 'Remarks and recommendation:-';
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(192, 0, 0);
  doc.text(remarksLabel, margin + 2, footerY);

  if (customer.remarks && customer.remarks.trim()) {
    const labelWidth = doc.getTextWidth(remarksLabel);
    const remarksStartX = margin + 2 + labelWidth + 2;
    const firstLineMaxWidth = pageWidth - margin - 4 - remarksStartX;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(32, 43, 56);

    const paragraphs = customer.remarks.trim().split('\n');
    const firstPara = paragraphs[0] || '';
    const firstWrapped = doc.splitTextToSize(firstPara, firstLineMaxWidth);
    const firstLine = firstWrapped[0] || '';
    doc.text(firstLine, remarksStartX, footerY);

    const remainingFirstPara = firstPara.slice(firstLine.length).trimStart();
    const restText = [remainingFirstPara, ...paragraphs.slice(1)]
      .filter((part) => part.length > 0)
      .join('\n');

    if (restText) {
      const splitRest = doc.splitTextToSize(restText, innerWidth - 4);
      doc.text(splitRest, margin + 2, footerY + 5.5);
    }
  }

  const sigY = Math.max(footerY + 28, pageHeight - 30);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(112, 48, 160);
  doc.text(LAB_REPORT_INFO.inchargeLabel, margin + 40, sigY, { align: 'center' });
  doc.text(LAB_REPORT_INFO.technicianLabel, pageWidth - margin - 44, sigY, { align: 'center' });

  const namePart = safeFileName(customer.name || 'Report');
  const datePart = safeFileName(customer.analysisDate || new Date().toISOString().slice(0, 10));
  const fileName = `ROYALS_AQUA_REPORT_${namePart}_${datePart}.pdf`;
  const blob = doc.output('blob');

  return { blob, fileName };
}

export function triggerDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
