import prisma from '../config/prisma.js';
import { adminModel } from './admin.model.js';
import { authorityModel } from './authority.model.js';
import { bookingModel } from './booking.model.js';
import { notificationModel } from './notification.model.js';
import { parkingModel } from './parking.model.js';
import { providerModel } from './provider.model.js';
import { reportModel } from './report.model.js';
import { userModel } from './user.model.js';

export {
  prisma,
  adminModel,
  authorityModel,
  bookingModel,
  notificationModel,
  parkingModel,
  providerModel,
  reportModel,
  userModel,
};
