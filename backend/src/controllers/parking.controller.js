import {
  findNearbyParking,
  getApprovedParking,
  getParkingDetails,
  getRecommendedParking,
} from '../services/parking.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listApprovedParking = asyncHandler(async (req, res) => {
  const locations = await getApprovedParking(req.query);
  res.status(200).json({
    success: true,
    data: {
      count: locations.length,
      locations,
    },
  });
});

export const listNearbyParking = asyncHandler(async (req, res) => {
  const result = await findNearbyParking(req.query);
  res.status(200).json({
    success: true,
    data: {
      ...result,
      count: result.locations.length,
    },
  });
});

export const listRecommendedParking = asyncHandler(async (req, res) => {
  const result = await getRecommendedParking(req.query);
  res.status(200).json({
    success: true,
    data: {
      ...result,
      count: result.locations.length,
    },
  });
});

export const getParkingById = asyncHandler(async (req, res) => {
  const location = await getParkingDetails(req.params.id, req.query);
  res.status(200).json({
    success: true,
    data: { location },
  });
});
