import mongoose from 'mongoose';
import AuditLog from '../models/AuditLog.js';
import Evidence, { VERIFICATION_STATUSES } from '../models/Evidence.js';
import Session from '../models/Session.js';
import TrustReport from '../models/TrustReport.js';
import User from '../models/User.js';
import VerificationResult from '../models/VerificationResult.js';
import { computeEffectiveReportStatus } from '../services/reportService.js';
import { recalculateTrustScore } from '../services/trustScoreService.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

const recordAuditLog = async ({
  req,
  action,
  targetType,
  targetId,
  details = '',
}) => {
  await AuditLog.create({
    actorId: req.user._id,
    actorRole: req.user.role,
    action,
    targetType,
    targetId: String(targetId),
    details,
    ipAddress: req.ip || '',
  });
};

export const getAdminOverview = asyncHandler(async (_req, res) => {
  const [
    totalUsers,
    activeUsers,
    suspendedUsers,
    totalEvidence,
    aiCompletedEvidence,
    verifiedEvidence,
    suspiciousEvidence,
    inconclusiveEvidence,
    aiUnavailableEvidence,
    pendingReviews,
    totalReports,
    revokedReports,
  ] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ isActive: true }),
    User.countDocuments({ isActive: false }),
    Evidence.countDocuments({}),
    Evidence.countDocuments({ status: 'AI Analysis Completed' }),
    Evidence.countDocuments({ status: 'Verified' }),
    Evidence.countDocuments({ status: 'Suspicious' }),
    Evidence.countDocuments({ status: 'Inconclusive' }),
    Evidence.countDocuments({ status: 'AI Analysis Unavailable' }),
    Evidence.countDocuments({ status: 'Pending Manual Review' }),
    TrustReport.countDocuments({}),
    TrustReport.countDocuments({ status: 'Revoked' }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      users: { total: totalUsers, active: activeUsers, suspended: suspendedUsers },
      evidence: {
        total: totalEvidence,
        aiCompleted: aiCompletedEvidence,
        verified: verifiedEvidence + aiCompletedEvidence,
        suspicious: suspiciousEvidence,
        inconclusive: inconclusiveEvidence,
        aiUnavailable: aiUnavailableEvidence,
        pendingManualReview: pendingReviews,
      },
      reports: {
        total: totalReports,
        revoked: revokedReports,
      },
    },
  });
});

export const getAdminUsers = asyncHandler(async (req, res) => {
  const search = String(req.query.search || '').trim();
  const filter = {};
  if (search) {
    filter.$or = [
      { fullName: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }

  const users = await User.find(filter)
    .sort({ createdAt: -1 })
    .limit(100)
    .select('fullName email role isActive createdAt updatedAt');

  res.status(200).json({
    success: true,
    data: { users },
  });
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw new ApiError(400, 'Invalid user ID.');
  }

  const { isActive } = req.body;
  if (typeof isActive !== 'boolean') {
    throw new ApiError(400, 'isActive must be a boolean.');
  }

  if (String(req.params.id) === String(req.user._id) && !isActive) {
    throw new ApiError(400, 'Administrators cannot suspend their own account.');
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  user.isActive = isActive;
  await user.save();

  if (!isActive) {
    await Session.deleteMany({ userId: user._id });
  }

  await recordAuditLog({
    req,
    action: isActive ? 'USER_REACTIVATED' : 'USER_SUSPENDED',
    targetType: 'User',
    targetId: user._id,
    details: `${user.email} status set to ${isActive ? 'active' : 'suspended'}`,
  });

  res.status(200).json({
    success: true,
    message: `User account ${isActive ? 'reactivated' : 'suspended'}.`,
    data: { user },
  });
});

export const getAdminEvidence = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status && VERIFICATION_STATUSES.includes(req.query.status)) {
    filter.status = req.query.status;
  }
  if (req.query.category) {
    filter.category = req.query.category;
  }
  if (req.query.search) {
    filter.title = { $regex: String(req.query.search).trim(), $options: 'i' };
  }

  const evidence = await Evidence.find(filter)
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('userId', 'fullName email role')
    .populate('verificationResultId');

  res.status(200).json({
    success: true,
    data: { evidence },
  });
});

export const reviewEvidence = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw new ApiError(400, 'Invalid evidence ID.');
  }

  const allowedReviewStatuses = [
    'Verified',
    'AI Analysis Completed',
    'Suspicious',
    'Inconclusive',
    'AI Analysis Unavailable',
  ];
  const { status, reviewNote = '' } = req.body;

  if (!allowedReviewStatuses.includes(status)) {
    throw new ApiError(400, 'Invalid review status.');
  }

  const evidence = await Evidence.findById(req.params.id);
  if (!evidence) {
    throw new ApiError(404, 'Evidence record not found.');
  }

  const previousStatus = evidence.status;
  evidence.status = status;
  await evidence.save();

  await VerificationResult.findOneAndUpdate(
    { evidenceId: evidence._id },
    {
      evidenceId: evidence._id,
      userId: evidence.userId,
      status,
      explanation:
        String(reviewNote).trim() ||
        `Administrative review updated status from "${previousStatus}" to "${status}".`,
      recommendedAction:
        status === 'Verified'
          ? 'Approved via administrative review.'
          : 'Refer to administrator review notes for follow-up.',
      completedAt: new Date(),
    },
    { upsert: true, new: true }
  );

  await recalculateTrustScore(
    evidence.userId,
    `Admin reviewed "${evidence.title}" as ${status}`
  );

  await recordAuditLog({
    req,
    action: 'EVIDENCE_REVIEWED',
    targetType: 'Evidence',
    targetId: evidence._id,
    details: `Status changed from ${previousStatus} to ${status}${
      reviewNote ? ` (${String(reviewNote).trim()})` : ''
    }`,
  });

  res.status(200).json({
    success: true,
    message: `Evidence status updated to ${status}.`,
    data: { evidence },
  });
});

export const getAdminReports = asyncHandler(async (_req, res) => {
  const reports = await TrustReport.find({})
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('userId', 'fullName email');

  const formatted = reports.map((r) => ({
    ...r.toJSON(),
    status: computeEffectiveReportStatus(r),
  }));

  res.status(200).json({
    success: true,
    data: { reports: formatted },
  });
});

export const revokeAdminReport = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw new ApiError(400, 'Invalid report ID.');
  }

  const report = await TrustReport.findById(req.params.id);
  if (!report) {
    throw new ApiError(404, 'Trust report not found.');
  }

  report.status = 'Revoked';
  report.revokedAt = new Date();
  report.revokedBy = req.user._id;
  report.revokedReason =
    String(req.body?.reason || '').trim() || 'Revoked by administrator';
  await report.save();

  await recordAuditLog({
    req,
    action: 'REPORT_REVOKED',
    targetType: 'TrustReport',
    targetId: report.reportId,
    details: report.revokedReason,
  });

  res.status(200).json({
    success: true,
    message: `Report ${report.reportId} has been revoked.`,
    data: { report },
  });
});

export const getAuditLogs = asyncHandler(async (req, res) => {
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
  const logs = await AuditLog.find({})
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('actorId', 'fullName email role');

  res.status(200).json({
    success: true,
    data: { logs },
  });
});
