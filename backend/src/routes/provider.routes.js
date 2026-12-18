import { Router } from 'express';
import { ROLES } from '../constants/roles.js';
import {
  checkoutSession,
  createLocation,
  getLocations,
  getOverview,
  getReports,
  getSessions,
  patchAvailability,
  patchOperatingHours,
  submitForApproval,
  updateLocation,
} from '../controllers/provider.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/authorize.middleware.js';

const router = Router();

router.use(authenticate, authorize(ROLES.PARKING_PROVIDER));

router.get('/overview', getOverview);
router.get('/locations', getLocations);
router.post('/locations', createLocation);
router.patch('/locations/:id', updateLocation);
router.post('/locations/:id/submit', submitForApproval);
router.patch('/locations/:id/availability', patchAvailability);
router.patch('/locations/:id/hours', patchOperatingHours);
router.get('/sessions', getSessions);
router.post('/sessions/:id/checkout', checkoutSession);
router.get('/reports', getReports);

export default router;
