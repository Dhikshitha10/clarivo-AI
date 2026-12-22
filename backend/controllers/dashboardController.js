import Evidence from '../models/Evidence.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getOverview = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const [totalFilesAnalyzed, verifiedEvidence, suspiciousEvidence, pendingReviews] =
    await Promise.all([
      Evidence.countDocuments({ userId }),
      Evidence.countDocuments({
        userId,
        status: { $in: ['Verified', 'AI Analysis Completed'] },
      }),
      Evidence.countDocuments({ userId, status: 'Suspicious' }),
      Evidence.countDocuments({
        userId,
        status: {
          $in: [
            'Processing',
            'Inconclusive',
            'AI Analysis Unavailable',
            'Pending Manual Review',
          ],
        },
      }),
    ]);

  res.status(200).json({
    success: true,
    data: {
      totalFilesAnalyzed,
      verifiedEvidence,
      suspiciousEvidence,
      pendingReviews,
    },
  });
});

export const getRecentActivity = asyncHandler(async (req, res) => {
  const records = await Evidence.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(10)
    .select('title category status createdAt files');

  const activities = records.map((item) => ({
    _id: item._id,
    fileName: item.files?.[0]?.originalName || item.title,
    title: item.title,
    category: item.category,
    status: item.status,
    createdAt: item.createdAt,
  }));

  res.status(200).json({
    success: true,
    data: {
      activities,
    },
  });
});
