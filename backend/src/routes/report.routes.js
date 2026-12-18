import { Router } from 'express';
import { ROLES } from '../constants/roles.js';
import {
  adminResolveReport,
  createReport,
  listAllReportsForAdmin,
  listMyReports,
} from '../controllers/report.controller.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authorize } from '../middlewares/authorize.middleware.js';

const router = Router();

router.use(authenticate);

router.get('/my', listMyReports);
router.post('/', createReport);

router.get('/admin', authorize(ROLES.ADMIN), listAllReportsForAdmin);
router.patch('/:id/resolve', authorize(ROLES.ADMIN), adminResolveReport);

export default router;
