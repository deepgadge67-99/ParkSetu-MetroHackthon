import {
  cancelBooking,
  checkInSession,
  checkOutSession,
  createBooking,
  getBookingById,
  getDriverBookings,
  getDriverSessions,
} from '../services/booking.service.js';
import { bookingModel } from '../models/booking.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createDriverBooking = asyncHandler(async (req, res) => {
  const booking = await createBooking(req.user, req.body);
  res.status(201).json({
    success: true,
    message: 'Parking reservation confirmed.',
    data: { booking },
  });
});

export const listMyBookings = asyncHandler(async (req, res) => {
  const bookings = await getDriverBookings(req.user.id);
  res.status(200).json({
    success: true,
    data: { bookings },
  });
});

export const getBookingDetails = asyncHandler(async (req, res) => {
  const booking = await getBookingById(req.params.id, req.user);
  res.status(200).json({
    success: true,
    data: { booking },
  });
});

export const cancelMyBooking = asyncHandler(async (req, res) => {
  const booking = await cancelBooking(req.params.id, req.user, req.body);
  res.status(200).json({
    success: true,
    message: 'Booking cancelled and capacity released.',
    data: { booking },
  });
});

export const checkIn = asyncHandler(async (req, res) => {
  const session = await checkInSession(req.user, req.body);
  res.status(201).json({
    success: true,
    message: 'Vehicle checked in and active session started.',
    data: { session },
  });
});

export const checkOut = asyncHandler(async (req, res) => {
  const session = await checkOutSession(req.params.id, req.user);
  res.status(200).json({
    success: true,
    message: 'Vehicle checked out, duration & fee calculated, and space released.',
    data: { session },
  });
});

export const listMySessions = asyncHandler(async (req, res) => {
  const sessions = await getDriverSessions(req.user.id);
  res.status(200).json({
    success: true,
    data: { sessions },
  });
});

export const listProviderConfirmedBookings = asyncHandler(async (req, res) => {
  const bookings = await bookingModel.runTransaction(async (tx) => {
    return tx.booking.findMany({
      where: {
        status: 'CONFIRMED',
        parkingLocation: { providerId: req.user.id },
      },
      include: {
        parkingLocation: { select: { id: true, name: true, area: true } },
        driver: { select: { id: true, fullName: true, phone: true } },
      },
      orderBy: { arrivalTime: 'asc' },
    });
  });

  res.status(200).json({
    success: true,
    data: { bookings },
  });
});
