import { asyncHandler } from '../utils/asyncHandler.js';

export const getDriverPortal = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      portal: 'Driver Dashboard',
      role: req.user.role,
      user: req.user,
      capabilities: [
        'Search off-street corner parking across Nagpur',
        'Reserve and manage active parking passes',
        'View trip & vehicle parking history',
      ],
    },
  });
});

export const getProviderPortal = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      portal: 'Parking Provider Dashboard',
      role: req.user.role,
      user: req.user,
      capabilities: [
        'Manage corner parking lots and bay inventory',
        'Update live slot availability and hourly tariffs',
        'Verify QR check-ins and monitor lot utilization',
      ],
    },
  });
});

export const getAuthorityPortal = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      portal: 'Traffic Authority Dashboard',
      role: req.user.role,
      user: req.user,
      capabilities: [
        'Monitor main-road congestion relief corridors',
        'Audit corner bay utilization across Nagpur zones',
        'Coordinate peak-hour kerbside enforcement',
      ],
    },
  });
});
