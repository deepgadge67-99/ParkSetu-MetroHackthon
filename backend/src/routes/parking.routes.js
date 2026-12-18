import { Router } from 'express';
import {
  getParkingById,
  listApprovedParking,
  listNearbyParking,
  listRecommendedParking,
} from '../controllers/parking.controller.js';

const router = Router();

router.get('/approved', listApprovedParking);
router.get('/nearby', listNearbyParking);
router.get('/recommended', listRecommendedParking);
router.get('/:id', getParkingById);

export default router;
