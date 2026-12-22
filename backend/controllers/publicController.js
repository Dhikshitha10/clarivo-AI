import TrustReport from '../models/TrustReport.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { computeEffectiveReportStatus } from '../services/reportService.js';

/**
 * Public QR verification endpoint.
 * Exposes ONLY non-sensitive report validation metadata.
 */
export const verifyPublicReport = asyncHandler(async (req, res) => {
  const { verificationId } = req.params;

  if (!verificationId || verificationId.length < 16) {
    throw new ApiError(400, 'Invalid verification identifier.');
  }

  const report = await TrustReport.findOne({ verificationId }).select(
    'reportId verificationId status createdAt expiresAt trustScoreAtGeneration trustLevelAtGeneration'
  );

  if (!report) {
    throw new ApiError(404, 'No trust report matches this verification ID.');
  }

  const effectiveStatus = computeEffectiveReportStatus(report);

  res.status(200).json({
    success: true,
    data: {
      reportId: report.reportId,
      verificationId: report.verificationId,
      status: effectiveStatus,
      generatedAt: report.createdAt,
      trustScoreAtGeneration: report.trustScoreAtGeneration,
      trustLevelAtGeneration: report.trustLevelAtGeneration,
    },
  });
});
