import { Router } from 'express';
import { ROLES } from '../constants/roles.js';
import {
  checkIn,
  checkOut,
  listMySessions,
} from '../controllers/booking.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/authorize.middleware.js';

const router = Router();

router.use(authenticate);

router.get('/my', authorize(ROLES.DRIVER), listMySessions);
router.post('/check-in', authorize(ROLES.DRIVER, ROLES.PARKING_PROVIDER, ROLES.ADMIN), checkIn);
router.post('/:id/check-out', authorize(ROLES.DRIVER, ROLES.PARKING_PROVIDER, ROLES.ADMIN), checkOut);

export default router;
