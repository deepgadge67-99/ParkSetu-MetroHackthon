import { Router } from 'express';
import { ROLES } from '../constants/roles.js';
import {
  createObservation,
  exportAnalyticsReport,
  getAnalytics,
} from '../controllers/authority.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/authorize.middleware.js';

const router = Router();

router.use(authenticate);

// Read-only analytics & report export accessible to Traffic Authority (and Admin oversight)
router.get('/analytics', authorize(ROLES.TRAFFIC_AUTHORITY, ROLES.ADMIN), getAnalytics);
router.get('/reports/export', authorize(ROLES.TRAFFIC_AUTHORITY, ROLES.ADMIN), exportAnalyticsReport);

// Field observation logging restricted to Traffic Authority
router.post('/observations', authorize(ROLES.TRAFFIC_AUTHORITY), createObservation);

export default router;
