import { Router } from 'express';
import { ROLES } from '../constants/roles.js';
import {
  getAuthorityPortal,
  getDriverPortal,
  getProviderPortal,
} from '../controllers/portal.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/authorize.middleware.js';

const router = Router();

router.use(authenticate);

router.get('/driver', authorize(ROLES.DRIVER), getDriverPortal);
router.get('/provider', authorize(ROLES.PARKING_PROVIDER), getProviderPortal);
router.get('/authority', authorize(ROLES.TRAFFIC_AUTHORITY), getAuthorityPortal);

export default router;
