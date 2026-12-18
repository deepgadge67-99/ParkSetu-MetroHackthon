import {
  completeProviderSession,
  createProviderLocation,
  getProviderOverview,
  getProviderReports,
  listProviderLocations,
  listProviderSessions,
  submitLocationForApproval,
  updateLocationAvailability,
  updateLocationOperatingHours,
  updateProviderLocation,
} from '../services/provider.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getOverview = asyncHandler(async (req, res) => {
  const data = await getProviderOverview(req.user.id);
  res.status(200).json({ success: true, data });
});

export const getLocations = asyncHandler(async (req, res) => {
  const locations = await listProviderLocations(req.user.id);
  res.status(200).json({ success: true, data: { locations } });
});

export const createLocation = asyncHandler(async (req, res) => {
  const location = await createProviderLocation(req.user.id, req.body);
  res.status(201).json({
    success: true,
    message: 'Parking location added and queued as Pending Admin Approval.',
    data: { location },
  });
});

export const updateLocation = asyncHandler(async (req, res) => {
  const location = await updateProviderLocation(req.user.id, req.params.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Parking details updated successfully.',
    data: { location },
  });
});

export const submitForApproval = asyncHandler(async (req, res) => {
  const location = await submitLocationForApproval(req.user.id, req.params.id);
  res.status(200).json({
    success: true,
    message: 'Parking location submitted for administrator approval.',
    data: { location },
  });
});

export const patchAvailability = asyncHandler(async (req, res) => {
  const location = await updateLocationAvailability(req.user.id, req.params.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Availability updated successfully.',
    data: { location },
  });
});

export const patchOperatingHours = asyncHandler(async (req, res) => {
  const location = await updateLocationOperatingHours(req.user.id, req.params.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Operating hours updated successfully.',
    data: { location },
  });
});

export const getSessions = asyncHandler(async (req, res) => {
  const sessions = await listProviderSessions(req.user.id, req.query.status);
  res.status(200).json({ success: true, data: { sessions } });
});

export const checkoutSession = asyncHandler(async (req, res) => {
  const session = await completeProviderSession(req.user.id, req.params.id);
  res.status(200).json({
    success: true,
    message: 'Session checked out and space restored.',
    data: { session },
  });
});

export const getReports = asyncHandler(async (req, res) => {
  const report = await getProviderReports(req.user.id);
  res.status(200).json({ success: true, data: report });
});
