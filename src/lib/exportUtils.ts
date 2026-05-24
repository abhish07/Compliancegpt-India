import { ComplianceReport } from '../services/geminiService';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, BorderStyle, WidthType, HeadingLevel } from 'docx';
import { saveAs } from 'file-saver';

export const exportToPDF = (report: ComplianceReport, fileName: string) => {
  const doc = new jsPDF();
  
  // Title
  doc.setFontSize(20);
  doc.text('Compliance Report', 14, 22);
  
  // Subtitle
  doc.setFontSize(12);
  doc.text(`Document: ${fileName}`, 14, 30);
  
  // Entity Profile
  doc.setFontSize(14);
  doc.text('Entity Profile', 14, 45);
  
  const profileData = [
    ['Type', report.entityProfile.type || 'N/A'],
    ['Industry', report.entityProfile.industry || 'N/A'],
    ['Listed', report.entityProfile.listedStatus || 'N/A'],
    ['Small Co.', report.entityProfile.isSmallCo || 'N/A'],
    ['Turnover', report.entityProfile.turnover || 'N/A'],
    ['Net Worth', report.entityProfile.netWorth || 'N/A'],
    ['Borrowings', report.entityProfile.borrowings || 'N/A'],
    ['Foreign Exposure', report.entityProfile.foreignExposure || 'N/A'],
    ['Employees', report.entityProfile.employeeCount || 'N/A'],
  ];

  autoTable(doc, {
    startY: 50,
    head: [['Attribute', 'Value']],
    body: profileData,
    theme: 'striped',
    headStyles: { fillColor: [42, 42, 46] },
  });

  // Applicable Threshold Triggers
  if (report.triggers && report.triggers.length > 0) {
    const finalY = (doc as any).lastAutoTable.finalY || 50;
    doc.setFontSize(14);
    doc.text('Applicable Threshold Triggers', 14, finalY + 15);

    const triggersData = report.triggers.map(t => [
      t.name,
      t.status,
      t.lawSection || 'N/A',
      t.triggerValue || 'N/A',
      t.actualValue || 'N/A'
    ]);

    autoTable(doc, {
      startY: finalY + 20,
      head: [['Trigger', 'Status', 'Law Section', 'Threshold', 'Actual']],
      body: triggersData,
      theme: 'striped',
      headStyles: { fillColor: [42, 42, 46] },
    });
  }

  // Compliance Matrix
  if (report.matrix && report.matrix.length > 0) {
    const finalY = (doc as any).lastAutoTable.finalY || 50;
    
    // Check if we need a new page
    if (finalY > 250) {
      doc.addPage();
    }
    
    const yPos = (doc as any).lastAutoTable.finalY > 250 ? 20 : ((doc as any).lastAutoTable.finalY || 50) + 15;
    
    doc.setFontSize(14);
    doc.text('Compliance Matrix', 14, yPos);

    const matrixData = report.matrix.map(m => [
      m.item,
      m.lawSection || 'N/A',
      m.dueDate,
      m.status,
      m.consequence || 'N/A'
    ]);

    autoTable(doc, {
      startY: yPos + 5,
      head: [['Item', 'Law Section', 'Due Date', 'Status', 'Consequence']],
      body: matrixData,
      theme: 'striped',
      headStyles: { fillColor: [42, 42, 46] },
      styles: { cellWidth: 'wrap' },
      columnStyles: {
        0: { cellWidth: 40 },
        1: { cellWidth: 50 },
        4: { cellWidth: 40 }
      }
    });
  }

  // Key Risks
  if (report.risks && report.risks.length > 0) {
    let finalY = (doc as any).lastAutoTable.finalY || 50;
    doc.addPage();
    
    doc.setFontSize(14);
    doc.text('Key Risk Findings', 14, 20);

    const risksData = report.risks.map(r => [
      r.level,
      r.title,
      r.description
    ]);

    autoTable(doc, {
      startY: 25,
      head: [['Level', 'Title', 'Description']],
      body: risksData,
      theme: 'striped',
      headStyles: { fillColor: [42, 42, 46] },
      columnStyles: {
        0: { cellWidth: 20 },
        1: { cellWidth: 40 },
        2: { cellWidth: 'auto' }
      }
    });
  }

  doc.save('compliance-report.pdf');
};

export const exportToWord = async (report: ComplianceReport, fileName: string) => {
  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({
            text: "Compliance Report",
            heading: HeadingLevel.HEADING_1,
          }),
          new Paragraph({
            text: `Document: ${fileName}`,
            heading: HeadingLevel.HEADING_2,
          }),
          new Paragraph({ text: "", spacing: { after: 200 } }),
          
          new Paragraph({
            text: "Entity Profile",
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 200, after: 100 }
          }),
          new Paragraph({ text: `Type: ${report.entityProfile.type || 'N/A'}` }),
          new Paragraph({ text: `Industry: ${report.entityProfile.industry || 'N/A'}` }),
          new Paragraph({ text: `Listed: ${report.entityProfile.listedStatus || 'N/A'}` }),
          new Paragraph({ text: `Small Co.: ${report.entityProfile.isSmallCo || 'N/A'}` }),
          new Paragraph({ text: `Turnover: ${report.entityProfile.turnover || 'N/A'}` }),
          new Paragraph({ text: `Net Worth: ${report.entityProfile.netWorth || 'N/A'}` }),
          new Paragraph({ text: `Borrowings: ${report.entityProfile.borrowings || 'N/A'}` }),
          new Paragraph({ text: `Foreign Exposure: ${report.entityProfile.foreignExposure || 'N/A'}` }),
          new Paragraph({ text: `Employees: ${report.entityProfile.employeeCount || 'N/A'}` }),
          
          new Paragraph({
            text: "Applicable Threshold Triggers",
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 400, after: 200 }
          }),
          
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Trigger", bold: true })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Status", bold: true })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Law Section", bold: true })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Threshold", bold: true })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Actual", bold: true })] })] }),
                ],
              }),
              ...report.triggers.map(t => new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: t.name || "N/A" })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: t.status || "N/A" })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: t.lawSection || "N/A" })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: t.triggerValue || "N/A" })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: t.actualValue || "N/A" })] })] }),
                ],
              }))
            ],
          }),

          new Paragraph({
            text: "Compliance Matrix",
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 400, after: 200 }
          }),
          
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Item", bold: true })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Law Section", bold: true })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Due Date", bold: true })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Status", bold: true })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "Consequence", bold: true })] })] }),
                ],
              }),
              ...report.matrix.map(m => new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: m.item || "N/A" })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: m.lawSection || "N/A" })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: m.dueDate || "N/A" })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: m.status || "N/A" })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: m.consequence || "N/A" })] })] }),
                ],
              }))
            ],
          }),

          new Paragraph({
            text: "Key Risk Findings",
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 400, after: 200 }
          }),

          ...report.risks.map(r => new Paragraph({
            children: [
              new TextRun({ text: `${r.level}: ${r.title}`, bold: true }),
              new TextRun({ text: `\n${r.description}`, break: 1 }),
            ],
            spacing: { after: 200 }
          })),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  saveAs(blob, 'compliance-report.docx');
};
