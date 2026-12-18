import { Router } from 'express';
import { ROLES } from '../constants/roles.js';
import {
  cancelMyBooking,
  createDriverBooking,
  getBookingDetails,
  listMyBookings,
  listProviderConfirmedBookings,
} from '../controllers/booking.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/authorize.middleware.js';

const router = Router();

router.use(authenticate);

router.get('/my', authorize(ROLES.DRIVER), listMyBookings);
router.post('/', authorize(ROLES.DRIVER), createDriverBooking);
router.get('/provider/upcoming', authorize(ROLES.PARKING_PROVIDER), listProviderConfirmedBookings);
router.get('/:id', authorize(ROLES.DRIVER, ROLES.PARKING_PROVIDER, ROLES.ADMIN), getBookingDetails);
router.post('/:id/cancel', authorize(ROLES.DRIVER), cancelMyBooking);

export default router;
