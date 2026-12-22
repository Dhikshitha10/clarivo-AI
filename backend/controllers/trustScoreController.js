import asyncHandler from '../utils/asyncHandler.js';
import {
  getTrustScoreForUser,
  getTrustScoreHistoryForUser,
} from '../services/trustScoreService.js';

export const getTrustScore = asyncHandler(async (req, res) => {
  const trustScore = await getTrustScoreForUser(req.user._id);
  res.status(200).json({
    success: true,
    data: {
      trustScore,
    },
  });
});

export const getTrustScoreHistory = asyncHandler(async (req, res) => {
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const history = await getTrustScoreHistoryForUser(req.user._id, limit);
  res.status(200).json({
    success: true,
    data: {
      history,
    },
  });
});
