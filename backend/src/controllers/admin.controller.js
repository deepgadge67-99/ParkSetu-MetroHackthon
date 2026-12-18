import {
  approveParkingLocation,
  changeUserActiveStatus,
  changeUserRole,
  createUserWithRole,
  getAdminOverview as fetchOverview,
  getSystemStatistics,
  listActivityLogs,
  listAdminLocations,
  listAllUsers,
  listAvailabilityMonitor,
  listComplaints,
  listProviders,
  rejectParkingLocation,
  suspendParkingLocation,
  updateComplaint,
} from '../services/admin.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getAdminOverview = asyncHandler(async (req, res) => {
  const data = await fetchOverview(req.user);
  res.status(200).json({ success: true, data });
});

export const getUsers = asyncHandler(async (req, res) => {
  const data = await listAllUsers(req.query);
  res.status(200).json({ success: true, data });
});

export const createUser = asyncHandler(async (req, res) => {
  const user = await createUserWithRole(req.body, req.user);
  res.status(201).json({
    success: true,
    message: 'User account provisioned successfully.',
    data: { user },
  });
});

export const updateUserRole = asyncHandler(async (req, res) => {
  const user = await changeUserRole(req.params.id, req.user, req.body);
  res.status(200).json({
    success: true,
    message: 'User role updated successfully.',
    data: { user },
  });
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await changeUserActiveStatus(req.params.id, req.user, req.body);
  res.status(200).json({
    success: true,
    message: `User account ${user.isActive ? 'activated' : 'suspended'} successfully.`,
    data: { user },
  });
});

export const getProviders = asyncHandler(async (req, res) => {
  const data = await listProviders(req.query);
  res.status(200).json({ success: true, data });
});

export const getLocations = asyncHandler(async (req, res) => {
  const data = await listAdminLocations(req.query);
  res.status(200).json({ success: true, data });
});

export const approveLocation = asyncHandler(async (req, res) => {
  const location = await approveParkingLocation(req.params.id, req.user);
  res.status(200).json({
    success: true,
    message: `Approved "${location.name}".`,
    data: { location },
  });
});

export const rejectLocation = asyncHandler(async (req, res) => {
  const location = await rejectParkingLocation(req.params.id, req.user, req.body);
  res.status(200).json({
    success: true,
    message: `Rejected "${location.name}".`,
    data: { location },
  });
});

export const suspendLocation = asyncHandler(async (req, res) => {
  const location = await suspendParkingLocation(req.params.id, req.user, req.body);
  res.status(200).json({
    success: true,
    message: `Suspended "${location.name}".`,
    data: { location },
  });
});

export const getAvailabilityMonitor = asyncHandler(async (req, res) => {
  const data = await listAvailabilityMonitor(req.query);
  res.status(200).json({ success: true, data });
});

export const getComplaints = asyncHandler(async (req, res) => {
  const data = await listComplaints(req.query);
  res.status(200).json({ success: true, data });
});

export const patchComplaint = asyncHandler(async (req, res) => {
  const complaint = await updateComplaint(req.params.id, req.user, req.body);
  res.status(200).json({
    success: true,
    message: 'Complaint report updated.',
    data: { complaint },
  });
});

export const getActivityLogs = asyncHandler(async (req, res) => {
  const data = await listActivityLogs(req.query);
  res.status(200).json({ success: true, data });
});

export const getStats = asyncHandler(async (_req, res) => {
  const data = await getSystemStatistics();
  res.status(200).json({ success: true, data });
});
