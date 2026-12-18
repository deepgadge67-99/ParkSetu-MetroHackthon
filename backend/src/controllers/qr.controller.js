import prisma from '../config/prisma.js';
import {
  getProviderLocationQr,
  processQrScan,
  rotateProviderLocationQr,
} from '../services/qr.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getLocationQr = asyncHandler(async (req, res) => {
  const data = await getProviderLocationQr(req.user.id, req.params.locationId);
  res.status(200).json({ success: true, data });
});

export const rotateLocationQr = asyncHandler(async (req, res) => {
  const data = await rotateProviderLocationQr(req.user.id, req.params.locationId);
  res.status(200).json({
    success: true,
    message: 'QR token rotated. Previous QR codes are now invalid.',
    data,
  });
});

export const scanQr = asyncHandler(async (req, res) => {
  const result = await processQrScan(req.user, req.body);
  res.status(result.action === 'CHECK_IN' ? 201 : 200).json({
    success: true,
    message:
      result.action === 'CHECK_IN'
        ? 'QR check-in recorded and capacity updated.'
        : 'QR check-out completed and capacity released.',
    data: result,
  });
});

export const getAvailabilityHistory = asyncHandler(async (req, res) => {
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 15));
  const history = await prisma.availabilityHistory.findMany({
    where: { parkingLocationId: req.params.locationId },
    orderBy: { recordedAt: 'desc' },
    take: limit,
  });

  res.status(200).json({
    success: true,
    data: { history },
  });
});
