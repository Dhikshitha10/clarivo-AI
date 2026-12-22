import crypto from 'crypto';
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import env from '../config/env.js';
import TrustReport from '../models/TrustReport.js';
import { recalculateTrustScore } from './trustScoreService.js';

const REPORT_VALIDITY_DAYS = 90;

export const getPublicVerifyUrl = (verificationId) =>
  `${env.clientUrl}/verify/${verificationId}`;

export const computeEffectiveReportStatus = (report) => {
  if (report.status === 'Revoked') return 'Revoked';
  if (report.expiresAt && new Date(report.expiresAt) < new Date()) {
    return 'Expired';
  }
  return 'Valid';
};

export const generateTrustReportForUser = async (user) => {
  const trustScore = await recalculateTrustScore(
    user._id,
    'Trust report generated'
  );

  const year = new Date().getFullYear();
  const reportId = `CLR-${year}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const verificationId = crypto.randomBytes(16).toString('hex');
  const expiresAt = new Date(
    Date.now() + REPORT_VALIDITY_DAYS * 24 * 60 * 60 * 1000
  );

  const report = await TrustReport.create({
    reportId,
    verificationId,
    userId: user._id,
    userDisplayName: user.fullName,
    trustScoreAtGeneration: trustScore.score,
    trustLevelAtGeneration: trustScore.trustLevel,
    hasSufficientEvidence: trustScore.hasSufficientEvidence,
    evidenceSummary: {
      totalCount: trustScore.evidenceCount,
      verifiedCount: trustScore.verifiedCount,
      suspiciousCount: trustScore.suspiciousCount,
      inconclusiveCount: trustScore.inconclusiveCount,
      pendingCount: trustScore.pendingCount,
      failedCount: trustScore.failedCount,
      duplicateCount: trustScore.duplicateCount,
    },
    explanation: trustScore.explanation,
    status: 'Valid',
    expiresAt,
  });

  const publicVerifyUrl = getPublicVerifyUrl(report.verificationId);
  const qrCodeDataUrl = await QRCode.toDataURL(publicVerifyUrl, {
    width: 180,
    margin: 1,
    color: {
      dark: '#160B25',
      light: '#FFFFFF',
    },
  });

  return { report, qrCodeDataUrl, publicVerifyUrl };
};

/**
 * Generates a clean white PDF Trust Report with purple & cyan accents,
 * summary tables, QR code, and page-numbered footers.
 */
export const buildTrustReportPdfBuffer = async (report) => {
  const publicVerifyUrl = getPublicVerifyUrl(report.verificationId);
  const qrBuffer = await QRCode.toBuffer(publicVerifyUrl, {
    type: 'png',
    width: 150,
    margin: 1,
    color: {
      dark: '#160B25',
      light: '#FFFFFF',
    },
  });

  const effectiveStatus = computeEffectiveReportStatus(report);

  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margin: 50,
        bufferPages: true,
        info: {
          Title: `CLARIVO Trust Report - ${report.reportId}`,
          Author: 'CLARIVO Digital Trust Platform',
          Subject: 'Digital Evidence Trust Report',
        },
      });

      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const pageWidth = doc.page.width - 100;

      // Header Banner (white background with purple & cyan accents)
      doc
        .rect(50, 45, pageWidth, 4)
        .fill('#7024C9');
      doc
        .rect(50, 49, pageWidth * 0.35, 2)
        .fill('#00D9FF');

      // Vector CLARIVO Shield Logo
      doc.save();
      doc
        .moveTo(64, 65)
        .lineTo(78, 72)
        .lineTo(78, 84)
        .quadraticCurveTo(78, 93, 64, 98)
        .quadraticCurveTo(50, 93, 50, 84)
        .lineTo(50, 72)
        .closePath()
        .lineWidth(1.8)
        .stroke('#7024C9');
      doc.circle(64, 81, 3).fill('#0891B2');
      doc.restore();

      doc
        .font('Helvetica-Bold')
        .fontSize(18)
        .fillColor('#160B25')
        .text('CLARIVO', 90, 67);
      doc
        .font('Helvetica')
        .fontSize(9.5)
        .fillColor('#7024C9')
        .text('Trust through Transparency', 90, 88);

      // Report Metadata Right Column
      doc
        .font('Helvetica-Bold')
        .fontSize(9)
        .fillColor('#4B5563')
        .text(`Report ID: ${report.reportId}`, 320, 67, {
          width: 225,
          align: 'right',
        });
      doc
        .font('Helvetica')
        .fontSize(8.5)
        .fillColor('#6B7280')
        .text(
          `Generated: ${new Date(report.createdAt).toUTCString()}`,
          320,
          81,
          { width: 225, align: 'right' }
        );
      doc
        .font('Helvetica-Bold')
        .fontSize(8.5)
        .fillColor(effectiveStatus === 'Valid' ? '#0891B2' : '#DC2626')
        .text(`Report Status: ${effectiveStatus}`, 320, 95, {
          width: 225,
          align: 'right',
        });

      doc.moveTo(50, 114).lineTo(545, 114).strokeColor('#E5E7EB').stroke();

      // Subject & Trust Score Card
      doc
        .font('Helvetica-Bold')
        .fontSize(13)
        .fillColor('#160B25')
        .text('Trust Score Overview', 50, 128);

      doc
        .roundedRect(50, 150, pageWidth, 88, 8)
        .fillAndStroke('#F9F7FC', '#DDD6FE');

      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#6B7280')
        .text('ACCOUNT HOLDER', 68, 164);
      doc
        .font('Helvetica-Bold')
        .fontSize(13)
        .fillColor('#160B25')
        .text(report.userDisplayName, 68, 178);

      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#6B7280')
        .text('TRUST LEVEL', 68, 202);
      doc
        .font('Helvetica-Bold')
        .fontSize(11)
        .fillColor('#7024C9')
        .text(report.trustLevelAtGeneration, 68, 215);

      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor('#6B7280')
        .text('OVERALL TRUST SCORE', 360, 164, { width: 165, align: 'right' });
      doc
        .font('Helvetica-Bold')
        .fontSize(28)
        .fillColor('#0891B2')
        .text(`${report.trustScoreAtGeneration} / 100`, 360, 180, {
          width: 165,
          align: 'right',
        });

      // Evidence Summary Table
      doc
        .font('Helvetica-Bold')
        .fontSize(13)
        .fillColor('#160B25')
        .text('Evidence Verification Breakdown', 50, 256);

      const summaryRows = [
        ['Total Evidence Submitted', String(report.evidenceSummary.totalCount)],
        ['AI Completed / Verified', String(report.evidenceSummary.verifiedCount)],
        ['Suspicious Evidence', String(report.evidenceSummary.suspiciousCount)],
        [
          'Inconclusive Evidence',
          String(report.evidenceSummary.inconclusiveCount),
        ],
        ['AI Unavailable / Historical Pending', String(report.evidenceSummary.pendingCount)],
        ['Failed Checks', String(report.evidenceSummary.failedCount)],
        [
          'Duplicates Excluded',
          String(report.evidenceSummary.duplicateCount),
        ],
      ];

      let y = 278;
      doc.rect(50, y, pageWidth, 22).fill('#7024C9');
      doc
        .font('Helvetica-Bold')
        .fontSize(9)
        .fillColor('#FFFFFF')
        .text('Verification Metric', 62, y + 6)
        .text('Count', 460, y + 6, { width: 70, align: 'right' });

      y += 22;
      summaryRows.forEach(([label, value], idx) => {
        doc
          .rect(50, y, pageWidth, 20)
          .fill(idx % 2 === 0 ? '#FFFFFF' : '#F9FAFB');
        doc
          .rect(50, y, pageWidth, 20)
          .strokeColor('#E5E7EB')
          .lineWidth(0.5)
          .stroke();
        doc
          .font('Helvetica')
          .fontSize(9)
          .fillColor('#1F2937')
          .text(label, 62, y + 6);
        doc
          .font('Helvetica-Bold')
          .fontSize(9)
          .fillColor('#160B25')
          .text(value, 460, y + 6, { width: 70, align: 'right' });
        y += 20;
      });

      // Score Explanation
      y += 18;
      doc
        .font('Helvetica-Bold')
        .fontSize(12)
        .fillColor('#160B25')
        .text('Score Calculation Explanation', 50, y);
      y += 18;
      doc
        .font('Helvetica')
        .fontSize(9.5)
        .fillColor('#374151')
        .text(report.explanation, 50, y, { width: pageWidth, lineGap: 3 });

      y = doc.y + 18;

      // QR Validation & Disclaimer Section
      doc
        .roundedRect(50, y, pageWidth, 122, 8)
        .fillAndStroke('#F8FAFC', '#CBD5E1');

      doc.image(qrBuffer, 64, y + 14, { width: 92, height: 92 });

      doc
        .font('Helvetica-Bold')
        .fontSize(10.5)
        .fillColor('#160B25')
        .text('Public QR Report Validation', 172, y + 16);
      doc
        .font('Helvetica')
        .fontSize(8.5)
        .fillColor('#4B5563')
        .text(
          `Scan this QR code or visit the public validation URL to confirm this report's authenticity and revocation status:`,
          172,
          y + 33,
          { width: 358 }
        );
      doc
        .font('Helvetica-Bold')
        .fontSize(8)
        .fillColor('#0891B2')
        .text(publicVerifyUrl, 172, y + 60, { width: 358 });
      doc
        .font('Helvetica')
        .fontSize(7.5)
        .fillColor('#6B7280')
        .text(
          'Disclaimer: This report reflects internal evidence-based technical checks at the time of generation. It is not a legal identity verification or guarantee of document authenticity.',
          172,
          y + 82,
          { width: 358 }
        );

      // Page Numbers & Footer on all pages
      const range = doc.bufferedPageRange();
      for (let i = range.start; i < range.start + range.count; i += 1) {
        doc.switchToPage(i);
        doc
          .moveTo(50, doc.page.height - 52)
          .lineTo(545, doc.page.height - 52)
          .strokeColor('#E5E7EB')
          .stroke();
        doc
          .font('Helvetica')
          .fontSize(8)
          .fillColor('#6B7280')
          .text(
            `CLARIVO • Trust through Transparency • ${report.reportId}`,
            50,
            doc.page.height - 42
          )
          .text(
            `Page ${i + 1} of ${range.count}`,
            420,
            doc.page.height - 42,
            { width: 125, align: 'right' }
          );
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};
