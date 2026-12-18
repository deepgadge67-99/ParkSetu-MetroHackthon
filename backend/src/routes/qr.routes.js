import { Router } from 'express';
import { ROLES } from '../constants/roles.js';
import {
  getAvailabilityHistory,
  getLocationQr,
  rotateLocationQr,
  scanQr,
} from '../controllers/qr.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/authorize.middleware.js';

const router = Router();

router.use(authenticate);

router.get('/location/:locationId', authorize(ROLES.PARKING_PROVIDER), getLocationQr);
router.post('/location/:locationId/rotate', authorize(ROLES.PARKING_PROVIDER), rotateLocationQr);
router.post(
  '/scan',
  authorize(ROLES.DRIVER, ROLES.PARKING_PROVIDER, ROLES.ADMIN),
  scanQr
);
router.get(
  '/history/:locationId',
  authorize(ROLES.DRIVER, ROLES.PARKING_PROVIDER, ROLES.ADMIN, ROLES.TRAFFIC_AUTHORITY),
  getAvailabilityHistory
);

export default router;
