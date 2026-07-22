import { Injectable } from '@nestjs/common';

@Injectable()
export class CertificatePdfService {
  async generateCertificate(data: {
    userName: string;
    courseName: string;
    completionDate: Date;
    finalWpm: number;
    finalAccuracy: number;
    certificateId: string;
    hoursSpent: number;
    lessonsCompleted: number;
  }): Promise<Buffer> {
    const PDFDocument = require('pdfkit');
    const doc = new PDFDocument({
      layout: 'landscape',
      size: 'LETTER',
      info: {
        Title: `Certificate of Completion - ${data.courseName}`,
        Author: 'TypingMaster AI',
      },
    });

    const buffers: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => buffers.push(chunk));

    const pageWidth = doc.page.width;
    const pageHeight = doc.page.height;

    doc.rect(20, 20, pageWidth - 40, pageHeight - 40).lineWidth(3).stroke('#6366f1');
    doc.rect(30, 30, pageWidth - 60, pageHeight - 60).lineWidth(1).stroke('#c7d2fe');

    doc.fontSize(14).fillColor('#6366f1').text('TYPINGMASTER AI', 0, 60, { align: 'center' });

    doc.fontSize(36).fillColor('#0f172a').text('Certificate of Completion', 0, 100, { align: 'center' });

    doc.fontSize(16).fillColor('#334155').text('This certifies that', 0, 160, { align: 'center' });

    doc.fontSize(28).fillColor('#0f172a').text(data.userName, 0, 195, { align: 'center' });

    doc.fontSize(16).fillColor('#334155').text('has successfully completed the course', 0, 240, { align: 'center' });

    doc.fontSize(22).fillColor('#6366f1').text(data.courseName, 0, 275, { align: 'center' });

    doc.fontSize(12).fillColor('#475569');
    doc.text(`Final WPM: ${data.finalWpm}`, 100, 340);
    doc.text(`Accuracy: ${data.finalAccuracy}%`, 250, 340);
    doc.text(`Lessons: ${data.lessonsCompleted}`, 400, 340);

    doc.fontSize(12).fillColor('#64748b').text(`Date: ${data.completionDate.toLocaleDateString()}`, 0, 400, { align: 'center' });

    doc.fontSize(10).fillColor('#94a3b8').text(`Certificate ID: ${data.certificateId}`, 0, 440, { align: 'center' });

    doc.end();

    return new Promise((resolve) => {
      doc.on('end', () => {
        resolve(Buffer.concat(buffers));
      });
    });
  }
}
