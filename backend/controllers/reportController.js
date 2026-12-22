import mongoose from 'mongoose';
import QRCode from 'qrcode';
import TrustReport from '../models/TrustReport.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import {
  buildTrustReportPdfBuffer,
  computeEffectiveReportStatus,
  generateTrustReportForUser,
  getPublicVerifyUrl,
} from '../services/reportService.js';

export const generateReport = asyncHandler(async (req, res) => {
  const { report, qrCodeDataUrl, publicVerifyUrl } =
    await generateTrustReportForUser(req.user);

  res.status(201).json({
    success: true,
    message: 'PDF Trust Report generated successfully.',
    data: {
      report,
      qrCodeDataUrl,
      publicVerifyUrl,
    },
  });
});

export const listReports = asyncHandler(async (req, res) => {
  const reports = await TrustReport.find({ userId: req.user._id }).sort({
    createdAt: -1,
  });

  const enriched = reports.map((r) => ({
    ...r.toJSON(),
    status: computeEffectiveReportStatus(r),
    publicVerifyUrl: getPublicVerifyUrl(r.verificationId),
  }));

  res.status(200).json({
    success: true,
    data: {
      reports: enriched,
    },
  });
});

export const getReportById = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw new ApiError(400, 'Invalid report ID.');
  }

  const report = await TrustReport.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!report) {
    throw new ApiError(404, 'Trust report not found.');
  }

  const publicVerifyUrl = getPublicVerifyUrl(report.verificationId);
  const qrCodeDataUrl = await QRCode.toDataURL(publicVerifyUrl, {
    width: 180,
    margin: 1,
    color: { dark: '#160B25', light: '#FFFFFF' },
  });

  res.status(200).json({
    success: true,
    data: {
      report: {
        ...report.toJSON(),
        status: computeEffectiveReportStatus(report),
      },
      qrCodeDataUrl,
      publicVerifyUrl,
    },
  });
});

export const downloadReportPdf = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw new ApiError(400, 'Invalid report ID.');
  }

  const report = await TrustReport.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!report) {
    throw new ApiError(404, 'Trust report not found.');
  }

  const pdfBuffer = await buildTrustReportPdfBuffer(report);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${report.reportId}.pdf"`
  );
  res.setHeader('Content-Length', pdfBuffer.length);
  res.send(pdfBuffer);
});

export const revokeOwnReport = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw new ApiError(400, 'Invalid report ID.');
  }

  const report = await TrustReport.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!report) {
    throw new ApiError(404, 'Trust report not found.');
  }

  report.status = 'Revoked';
  report.revokedAt = new Date();
  report.revokedBy = req.user._id;
  report.revokedReason =
    String(req.body?.reason || '').trim() || 'Revoked by report owner';
  await report.save();

  res.status(200).json({
    success: true,
    message: 'Trust report has been revoked.',
    data: {
      report,
    },
  });
});
