import { Router } from 'express';
import adminRoutes from './admin.routes.js';
import authRoutes from './auth.routes.js';
import authorityRoutes from './authority.routes.js';
import bookingRoutes from './booking.routes.js';
import healthRoutes from './health.routes.js';
import notificationRoutes from './notification.routes.js';
import parkingRoutes from './parking.routes.js';
import portalRoutes from './portal.routes.js';
import providerRoutes from './provider.routes.js';
import qrRoutes from './qr.routes.js';
import reportRoutes from './report.routes.js';
import sessionRoutes from './session.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/admin', adminRoutes);
router.use('/authority', authorityRoutes);
router.use('/portals', portalRoutes);
router.use('/parking', parkingRoutes);
router.use('/provider', providerRoutes);
router.use('/bookings', bookingRoutes);
router.use('/sessions', sessionRoutes);
router.use('/qr', qrRoutes);
router.use('/notifications', notificationRoutes);
router.use('/reports', reportRoutes);

export default router;
