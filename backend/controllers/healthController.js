import asyncHandler from '../utils/asyncHandler.js';
import { getSystemHealth } from '../services/healthService.js';

export const checkHealth = asyncHandler(async (_req, res) => {
  const health = getSystemHealth();
  res.status(200).json({
    success: true,
    data: health,
  });
});
