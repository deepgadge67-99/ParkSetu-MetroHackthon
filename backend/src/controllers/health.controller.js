import { asyncHandler } from '../utils/asyncHandler.js';
import { getSystemHealth } from '../services/health.service.js';

export const getHealth = asyncHandler(async (_req, res) => {
  const health = await getSystemHealth();
  res.status(200).json({
    success: true,
    data: health,
  });
});
