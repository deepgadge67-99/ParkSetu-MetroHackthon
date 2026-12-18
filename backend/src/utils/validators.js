import ApiError from './ApiError.js';
import { ALL_ROLES } from '../constants/roles.js';
import { isValidCoordinatePair } from './geo.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[6-9]\d{9}$/;
const TIME_24H_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const PARKING_TYPES = Object.freeze([
  'OPEN_LOT',
  'COVERED_LOT',
  'MULTI_LEVEL',
  'BASEMENT',
  'SIDE_STREET_BAY',
  'METRO_PARK_AND_RIDE',
]);

export function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

export function validatePasswordStrength(password) {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/\d/.test(password)) {
    return 'Password must include uppercase, lowercase, and at least one number.';
  }
  return null;
}

export function validateRegisterPayload(payload = {}) {
  const errors = {};
  const fullName = typeof payload.fullName === 'string' ? payload.fullName.trim() : '';
  const email = normalizeEmail(payload.email);
  const phone = typeof payload.phone === 'string' ? payload.phone.trim() : '';
  const password = payload.password;

  if (fullName.length < 2 || fullName.length > 80) {
    errors.fullName = 'Full name must be between 2 and 80 characters.';
  }

  if (!EMAIL_REGEX.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (phone && !PHONE_REGEX.test(phone)) {
    errors.phone = 'Enter a valid 10-digit Indian mobile number.';
  }

  const passwordError = validatePasswordStrength(password);
  if (passwordError) {
    errors.password = passwordError;
  }

  if (Object.keys(errors).length > 0) {
    throw new ApiError(400, 'Please correct the highlighted form errors.', errors);
  }

  return {
    fullName,
    email,
    phone: phone || null,
    password,
  };
}

export function validateLoginPayload(payload = {}) {
  const errors = {};
  const email = normalizeEmail(payload.email);
  const password = typeof payload.password === 'string' ? payload.password : '';

  if (!EMAIL_REGEX.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!password) {
    errors.password = 'Password is required.';
  }

  if (Object.keys(errors).length > 0) {
    throw new ApiError(400, 'Please provide a valid email and password.', errors);
  }

  return { email, password };
}

export function validateAdminCreateUserPayload(payload = {}) {
  const base = validateRegisterPayload(payload);
  const role = payload.role;

  if (!ALL_ROLES.includes(role)) {
    throw new ApiError(400, 'Invalid user role specified.', {
      role: `Role must be one of: ${ALL_ROLES.join(', ')}`,
    });
  }

  return { ...base, role };
}

export function validateRoleUpdatePayload(payload = {}) {
  const { role } = payload;
  if (!ALL_ROLES.includes(role)) {
    throw new ApiError(400, 'Invalid role specified.', {
      role: `Role must be one of: ${ALL_ROLES.join(', ')}`,
    });
  }
  return { role };
}

function formatTime12h(time24) {
  const [hStr, mStr] = time24.split(':');
  const hour = Number(hStr);
  const period = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  return `${hour12}:${mStr} ${period}`;
}

export function formatOperatingHours(openingTime, closingTime) {
  if (openingTime === '00:00' && closingTime === '23:59') {
    return '24 Hours Open';
  }
  return `${formatTime12h(openingTime)} – ${formatTime12h(closingTime)}`;
}

export function validateOperatingHoursPayload(payload = {}) {
  const errors = {};
  const openingTime = typeof payload.openingTime === 'string' ? payload.openingTime.trim() : '';
  const closingTime = typeof payload.closingTime === 'string' ? payload.closingTime.trim() : '';

  if (!TIME_24H_REGEX.test(openingTime)) {
    errors.openingTime = 'Opening time must be in HH:MM (24-hour) format.';
  }
  if (!TIME_24H_REGEX.test(closingTime)) {
    errors.closingTime = 'Closing time must be in HH:MM (24-hour) format.';
  }
  if (TIME_24H_REGEX.test(openingTime) && TIME_24H_REGEX.test(closingTime) && openingTime >= closingTime) {
    errors.closingTime = 'Closing time must be later than opening time.';
  }

  if (Object.keys(errors).length > 0) {
    throw new ApiError(400, 'Invalid operating hours.', errors);
  }

  return {
    openingTime,
    closingTime,
    operatingHours: formatOperatingHours(openingTime, closingTime),
  };
}

export function validateAvailabilityPayload(payload = {}, { carCapacity, bikeCapacity }) {
  const errors = {};
  const availableCarSpaces = Number(payload.availableCarSpaces);
  const availableBikeSpaces = Number(payload.availableBikeSpaces);

  if (!Number.isInteger(availableCarSpaces) || availableCarSpaces < 0) {
    errors.availableCarSpaces = 'Available car spaces must be a whole number (0 or more).';
  } else if (availableCarSpaces > carCapacity) {
    errors.availableCarSpaces = `Available car spaces (${availableCarSpaces}) cannot exceed car capacity (${carCapacity}).`;
  }

  if (!Number.isInteger(availableBikeSpaces) || availableBikeSpaces < 0) {
    errors.availableBikeSpaces = 'Available bike spaces must be a whole number (0 or more).';
  } else if (availableBikeSpaces > bikeCapacity) {
    errors.availableBikeSpaces = `Available bike spaces (${availableBikeSpaces}) cannot exceed bike capacity (${bikeCapacity}).`;
  }

  const totalCapacity = carCapacity + bikeCapacity;
  if (
    Number.isInteger(availableCarSpaces) &&
    Number.isInteger(availableBikeSpaces) &&
    availableCarSpaces + availableBikeSpaces > totalCapacity
  ) {
    errors.total = `Combined availability cannot exceed total capacity (${totalCapacity}).`;
  }

  if (Object.keys(errors).length > 0) {
    throw new ApiError(400, 'Availability cannot exceed total capacity.', errors);
  }

  return { availableCarSpaces, availableBikeSpaces };
}

export function validateProviderLocationPayload(payload = {}) {
  const errors = {};
  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  const address = typeof payload.address === 'string' ? payload.address.trim() : '';
  const area = typeof payload.area === 'string' ? payload.area.trim() : '';
  const latitude = Number(payload.latitude);
  const longitude = Number(payload.longitude);
  const parkingType = payload.parkingType;
  const carCapacity = Number(payload.carCapacity);
  const bikeCapacity = Number(payload.bikeCapacity);
  const isFree = Boolean(payload.isFree);
  const supportsBooking =
    payload.supportsBooking === undefined ? true : Boolean(payload.supportsBooking);
  const rawPrice = payload.pricePerHour !== undefined ? payload.pricePerHour : payload.carRatePerHour;
  const pricePerHour = isFree ? 0 : Number(rawPrice);
  const bikeRateInput =
    payload.bikeRatePerHour !== undefined && payload.bikeRatePerHour !== ''
      ? Number(payload.bikeRatePerHour)
      : isFree
        ? 0
        : Math.max(5, Math.round(pricePerHour / 2));
  const parkingRules = typeof payload.parkingRules === 'string' ? payload.parkingRules.trim() : '';

  if (name.length < 3 || name.length > 100) {
    errors.name = 'Parking name must be between 3 and 100 characters.';
  }
  if (address.length < 6 || address.length > 220) {
    errors.address = 'Address must be between 6 and 220 characters.';
  }
  if (!isValidCoordinatePair(latitude, longitude)) {
    errors.latitude = 'Enter valid latitude (-90 to 90) and longitude (-180 to 180).';
  }
  if (!PARKING_TYPES.includes(parkingType)) {
    errors.parkingType = 'Select a valid parking type.';
  }
  if (!Number.isInteger(carCapacity) || carCapacity < 0 || carCapacity > 5000) {
    errors.carCapacity = 'Car capacity must be a whole number (0 or more).';
  }
  if (!Number.isInteger(bikeCapacity) || bikeCapacity < 0 || bikeCapacity > 5000) {
    errors.bikeCapacity = 'Bike capacity must be a whole number (0 or more).';
  }
  if (
    Number.isInteger(carCapacity) &&
    Number.isInteger(bikeCapacity) &&
    carCapacity + bikeCapacity < 1
  ) {
    errors.carCapacity = 'Total capacity (car + bike) must be at least 1 space.';
  }

  let hours = { openingTime: '07:00', closingTime: '23:00', operatingHours: '7:00 AM – 11:00 PM' };
  try {
    hours = validateOperatingHoursPayload({
      openingTime: payload.openingTime,
      closingTime: payload.closingTime,
    });
  } catch (err) {
    Object.assign(errors, err.details || {});
  }

  if (!isFree) {
    if (!Number.isFinite(pricePerHour) || pricePerHour < 1 || pricePerHour > 1000) {
      errors.pricePerHour = 'Price per hour must be between ₹1 and ₹1000 for paid parking.';
    }
    if (!Number.isFinite(bikeRateInput) || bikeRateInput < 0 || bikeRateInput > 500) {
      errors.bikeRatePerHour = 'Bike hourly rate must be between ₹0 and ₹500.';
    }
  }

  if (parkingRules.length > 500) {
    errors.parkingRules = 'Parking rules must be 500 characters or fewer.';
  }

  if (Object.keys(errors).length > 0) {
    throw new ApiError(400, 'Please fix the highlighted parking form errors.', errors);
  }

  const derivedArea =
    area ||
    address
      .split(',')
      .slice(-2, -1)[0]
      ?.replace(/\d+/g, '')
      .trim() ||
    'Nagpur';

  return {
    name,
    address,
    area: derivedArea,
    latitude,
    longitude,
    parkingType,
    carCapacity,
    bikeCapacity,
    totalCapacity: carCapacity + bikeCapacity,
    supportsCar: carCapacity > 0,
    supportsBike: bikeCapacity > 0,
    supportsBooking,
    isFree,
    carRatePerHour: isFree ? 0 : Math.round(pricePerHour),
    bikeRatePerHour: isFree ? 0 : Math.round(bikeRateInput),
    openingTime: hours.openingTime,
    closingTime: hours.closingTime,
    operatingHours: hours.operatingHours,
    parkingRules: parkingRules || null,
  };
}

export function validatePaginationQuery(query = {}, defaultLimit = 8) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const rawLimit = Number.parseInt(query.limit, 10) || defaultLimit;
  const limit = Math.min(50, Math.max(1, rawLimit));
  const search = typeof query.search === 'string' ? query.search.trim() : '';
  return { page, limit, search };
}

export function validateReasonPayload(payload = {}, label = 'Reason') {
  const reason = typeof payload.reason === 'string' ? payload.reason.trim() : '';
  if (reason.length < 5 || reason.length > 400) {
    throw new ApiError(400, `${label} must be between 5 and 400 characters.`, {
      reason: `${label} is required (5–400 characters).`,
    });
  }
  return { reason };
}

const COMPLAINT_STATUSES = ['OPEN', 'IN_REVIEW', 'RESOLVED', 'DISMISSED'];

export function validateComplaintUpdatePayload(payload = {}) {
  const status = payload.status;
  if (!COMPLAINT_STATUSES.includes(status)) {
    throw new ApiError(400, 'Invalid complaint status.', {
      status: `Status must be one of: ${COMPLAINT_STATUSES.join(', ')}`,
    });
  }
  const adminNotes =
    typeof payload.adminNotes === 'string' ? payload.adminNotes.trim().slice(0, 500) : null;
  return { status, adminNotes };
}

const VEHICLE_TYPES = ['CAR', 'BIKE'];
const VEHICLE_NUMBER_REGEX = /^[A-Z0-9-]{4,16}$/;

export function normalizeVehicleNumber(value) {
  return typeof value === 'string' ? value.trim().toUpperCase().replace(/\s+/g, '-') : '';
}

export function validateCreateBookingPayload(payload = {}) {
  const errors = {};
  const parkingLocationId =
    typeof payload.parkingLocationId === 'string' ? payload.parkingLocationId.trim() : '';
  const vehicleType =
    typeof payload.vehicleType === 'string' ? payload.vehicleType.trim().toUpperCase() : '';
  const vehicleNumber = normalizeVehicleNumber(payload.vehicleNumber);
  const arrivalDate = new Date(payload.arrivalTime);
  const durationMinutes = Number(payload.durationMinutes);

  if (!parkingLocationId) {
    errors.parkingLocationId = 'Parking location is required.';
  }
  if (!VEHICLE_TYPES.includes(vehicleType)) {
    errors.vehicleType = 'Vehicle type must be CAR or BIKE.';
  }
  if (!VEHICLE_NUMBER_REGEX.test(vehicleNumber)) {
    errors.vehicleNumber = 'Enter a valid vehicle number (e.g., MH-31-AB-4821).';
  }
  if (Number.isNaN(arrivalDate.getTime())) {
    errors.arrivalTime = 'Please select a valid arrival date and time.';
  } else {
    const nowMs = Date.now();
    const minMs = nowMs - 5 * 60 * 1000; // 5-minute clock skew allowance
    const maxMs = nowMs + 7 * 24 * 60 * 60 * 1000; // up to 7 days ahead
    if (arrivalDate.getTime() < minMs) {
      errors.arrivalTime = 'Arrival time cannot be in the past.';
    } else if (arrivalDate.getTime() > maxMs) {
      errors.arrivalTime = 'Advance bookings can be made up to 7 days ahead.';
    }
  }

  if (!Number.isInteger(durationMinutes) || durationMinutes < 30 || durationMinutes > 720) {
    errors.durationMinutes = 'Duration must be between 30 minutes and 12 hours (720 minutes).';
  }

  if (Object.keys(errors).length > 0) {
    throw new ApiError(400, 'Please fix the highlighted booking details.', errors);
  }

  return {
    parkingLocationId,
    vehicleType,
    vehicleNumber,
    arrivalTime: arrivalDate,
    durationMinutes,
  };
}

export function validateCheckInPayload(payload = {}) {
  const errors = {};
  const bookingId = typeof payload.bookingId === 'string' ? payload.bookingId.trim() : '';

  if (bookingId) {
    return { bookingId };
  }

  const parkingLocationId =
    typeof payload.parkingLocationId === 'string' ? payload.parkingLocationId.trim() : '';
  const vehicleType =
    typeof payload.vehicleType === 'string' ? payload.vehicleType.trim().toUpperCase() : '';
  const vehicleNumber = normalizeVehicleNumber(payload.vehicleNumber);
  const driverName = typeof payload.driverName === 'string' ? payload.driverName.trim() : '';

  if (!parkingLocationId) {
    errors.parkingLocationId = 'Parking location is required for walk-in check-in.';
  }
  if (!VEHICLE_TYPES.includes(vehicleType)) {
    errors.vehicleType = 'Vehicle type must be CAR or BIKE.';
  }
  if (!VEHICLE_NUMBER_REGEX.test(vehicleNumber)) {
    errors.vehicleNumber = 'Enter a valid vehicle number (e.g., MH-31-AB-4821).';
  }
  if (driverName && (driverName.length < 2 || driverName.length > 80)) {
    errors.driverName = 'Driver name must be between 2 and 80 characters.';
  }

  if (Object.keys(errors).length > 0) {
    throw new ApiError(400, 'Please provide valid check-in details.', errors);
  }

  return {
    bookingId: null,
    parkingLocationId,
    vehicleType,
    vehicleNumber,
    driverName: driverName || null,
  };
}

const CONGESTION_LEVELS = ['LOW', 'MODERATE', 'HIGH', 'CRITICAL'];
const PILOT_PHASES = ['BEFORE_PILOT', 'AFTER_PILOT'];

export function validateMainRoadObservationPayload(payload = {}) {
  const errors = {};
  const corridorName =
    typeof payload.corridorName === 'string' ? payload.corridorName.trim() : '';
  const area = typeof payload.area === 'string' ? payload.area.trim() : '';
  const latitude =
    payload.latitude !== undefined && payload.latitude !== '' ? Number(payload.latitude) : 21.1458;
  const longitude =
    payload.longitude !== undefined && payload.longitude !== ''
      ? Number(payload.longitude)
      : 79.0882;
  const observedParkedCount = Number(payload.observedParkedCount);
  const congestionLevel =
    typeof payload.congestionLevel === 'string'
      ? payload.congestionLevel.trim().toUpperCase()
      : 'MODERATE';
  const pilotPhase =
    typeof payload.pilotPhase === 'string'
      ? payload.pilotPhase.trim().toUpperCase()
      : 'AFTER_PILOT';
  const notes = typeof payload.notes === 'string' ? payload.notes.trim().slice(0, 400) : null;

  if (corridorName.length < 3 || corridorName.length > 140) {
    errors.corridorName = 'Corridor name must be between 3 and 140 characters.';
  }
  if (area.length < 2 || area.length > 80) {
    errors.area = 'Area name is required.';
  }
  if (!isValidCoordinatePair(latitude, longitude)) {
    errors.latitude = 'Enter valid latitude and longitude coordinates.';
  }
  if (!Number.isInteger(observedParkedCount) || observedParkedCount < 0 || observedParkedCount > 5000) {
    errors.observedParkedCount = 'Observed main-road parked count must be 0 or greater.';
  }
  if (!CONGESTION_LEVELS.includes(congestionLevel)) {
    errors.congestionLevel = `Congestion level must be one of: ${CONGESTION_LEVELS.join(', ')}`;
  }
  if (!PILOT_PHASES.includes(pilotPhase)) {
    errors.pilotPhase = `Pilot phase must be one of: ${PILOT_PHASES.join(', ')}`;
  }

  if (Object.keys(errors).length > 0) {
    throw new ApiError(400, 'Please fix the highlighted observation errors.', errors);
  }

  return {
    corridorName,
    area,
    latitude,
    longitude,
    observedParkedCount,
    congestionLevel,
    pilotPhase,
    isSimulated: false,
    notes,
  };
}

export const REPORT_CATEGORIES = Object.freeze({
  INCORRECT_AVAILABILITY: 'Incorrect availability',
  BLOCKED_ENTRANCE: 'Blocked parking entrance',
  UNAUTHORIZED_PARKING: 'Unauthorized parking',
  INCORRECT_INFORMATION: 'Incorrect parking information',
  OTHER: 'Other issue',
});

export function validateSubmitReportPayload(payload = {}) {
  const errors = {};
  const parkingLocationId =
    typeof payload.parkingLocationId === 'string' && payload.parkingLocationId.trim()
      ? payload.parkingLocationId.trim()
      : null;
  const category =
    typeof payload.category === 'string' ? payload.category.trim().toUpperCase() : '';
  const description = typeof payload.description === 'string' ? payload.description.trim() : '';

  if (!Object.keys(REPORT_CATEGORIES).includes(category)) {
    errors.category = 'Please select a valid report category.';
  }
  if (description.length < 8 || description.length > 600) {
    errors.description = 'Please write a short description (8–600 characters).';
  }

  if (Object.keys(errors).length > 0) {
    throw new ApiError(400, 'Please fix the highlighted report form errors.', errors);
  }

  return {
    parkingLocationId,
    category,
    issueType: REPORT_CATEGORIES[category],
    description,
  };
}
