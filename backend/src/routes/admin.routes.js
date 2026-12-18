import { Router } from 'express';
import { ROLES } from '../constants/roles.js';
import {
  approveLocation,
  createUser,
  getActivityLogs,
  getAdminOverview,
  getAvailabilityMonitor,
  getComplaints,
  getLocations,
  getProviders,
  getStats,
  getUsers,
  patchComplaint,
  rejectLocation,
  suspendLocation,
  updateUserRole,
  updateUserStatus,
} from '../controllers/admin.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/authorize.middleware.js';

const router = Router();

router.use(authenticate, authorize(ROLES.ADMIN));

router.get('/overview', getAdminOverview);
router.get('/stats', getStats);

router.get('/users', getUsers);
router.post('/users', createUser);
router.patch('/users/:id/role', updateUserRole);
router.patch('/users/:id/status', updateUserStatus);

router.get('/providers', getProviders);

router.get('/locations', getLocations);
router.post('/locations/:id/approve', approveLocation);
router.post('/locations/:id/reject', rejectLocation);
router.post('/locations/:id/suspend', suspendLocation);

router.get('/availability', getAvailabilityMonitor);

router.get('/complaints', getComplaints);
router.patch('/complaints/:id', patchComplaint);

router.get('/activity-logs', getActivityLogs);

export default router;
