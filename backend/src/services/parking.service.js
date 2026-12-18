import { parkingModel } from '../models/parking.model.js';
import ApiError from '../utils/ApiError.js';
import {
  calculateHaversineDistanceKm,
  formatStraightLineDistance,
  isValidCoordinatePair,
} from '../utils/geo.js';

// Default center: Variety Square, Sitabuldi, Nagpur
export const NAGPUR_DEFAULT_CENTER = Object.freeze({
  latitude: 21.1458,
  longitude: 79.0882,
});

const ROAD_NAVIGATION_NOTE =
  'Straight-line (Haversine) distance shown; actual road-navigation distance depends on street routing.';

function normalizeVehicleType(value) {
  const upper = typeof value === 'string' ? value.trim().toUpperCase() : 'ALL';
  if (upper === 'CAR' || upper === 'BIKE') return upper;
  return 'ALL';
}

function getVehicleAvailability(location, vehicleType) {
  if (vehicleType === 'CAR') {
    return {
      compatible: location.supportsCar && location.carCapacity > 0,
      available: location.availableCarSpaces,
      capacity: location.carCapacity,
      ratePerHour: location.carRatePerHour,
    };
  }
  if (vehicleType === 'BIKE') {
    return {
      compatible: location.supportsBike && location.bikeCapacity > 0,
      available: location.availableBikeSpaces,
      capacity: location.bikeCapacity,
      ratePerHour: location.bikeRatePerHour,
    };
  }
  return {
    compatible: location.supportsCar || location.supportsBike,
    available: location.availableCarSpaces + location.availableBikeSpaces,
    capacity: location.totalCapacity,
    ratePerHour: Math.min(
      location.supportsCar ? location.carRatePerHour : Infinity,
      location.supportsBike ? location.bikeRatePerHour : Infinity
    ),
  };
}

function getAvailabilityStatus(available, capacity) {
  if (available <= 0) return 'full';
  const ratio = capacity > 0 ? available / capacity : 0;
  if (available <= 10 || ratio <= 0.25) return 'limited';
  return 'available';
}

function getSourceLabel(source) {
  switch (source) {
    case 'QR_SCAN':
      return 'QR Gate Check-In/Out';
    case 'BOOKING_SYSTEM':
      return 'Booking System';
    case 'ADMIN_OVERRIDE':
      return 'Admin Update';
    default:
      return 'Provider Manual Update (not sensor-based)';
  }
}

function getFreshnessInfo(lastAvailabilityAt, availabilitySource = 'PROVIDER_MANUAL') {
  const updatedMs = new Date(lastAvailabilityAt).getTime();
  const ageMinutes = Math.max(0, Math.round((Date.now() - updatedMs) / 60000));

  let label = 'Just now';
  if (ageMinutes === 1) label = '1 min ago';
  else if (ageMinutes > 1 && ageMinutes < 60) label = `${ageMinutes} mins ago`;
  else if (ageMinutes >= 60) {
    const hours = Math.round(ageMinutes / 60);
    label = `${hours} hr${hours > 1 ? 's' : ''} ago`;
  }

  const tier = ageMinutes <= 5 ? 'fresh' : ageMinutes <= 30 ? 'recent' : 'stale';

  // Freshness score out of 100 (decays smoothly over 2 hours)
  const freshnessScore = Math.max(0, Math.round(100 - (ageMinutes / 120) * 100));

  return {
    ageMinutes,
    label,
    tier,
    source: availabilitySource,
    sourceLabel: getSourceLabel(availabilitySource),
    freshnessScore,
  };
}

function computeRecommendation(location, vehicleType, straightLineKm) {
  const isLegallyApproved =
    location.approvalStatus === 'APPROVED' && location.isVerified === true;

  if (!isLegallyApproved) {
    return { score: 0, reasons: [] };
  }

  const { compatible, available, capacity, ratePerHour } = getVehicleAvailability(
    location,
    vehicleType
  );
  if (!compatible) {
    return { score: 0, reasons: [] };
  }

  const { ageMinutes, freshnessScore } = getFreshnessInfo(location.lastAvailabilityAt);

  // Weighted multi-factor score (max 100):
  // 1. Availability (35 pts)
  const availabilityRatio = capacity > 0 ? Math.min(1, available / Math.max(1, capacity)) : 0;
  const availabilityPoints =
    available <= 0 ? 0 : Math.min(35, Math.round(15 + availabilityRatio * 20));

  // 2. Distance (30 pts) — closer straight-line distance scores higher up to 10 km
  const distancePoints =
    straightLineKm === null
      ? 15
      : Math.max(0, Math.round(30 * (1 - Math.min(straightLineKm, 10) / 10)));

  // 3. Price (20 pts) — free parking scores 20, lower INR rate scores higher
  const effectiveRate = Number.isFinite(ratePerHour) ? ratePerHour : 30;
  const pricePoints = location.isFree
    ? 20
    : Math.max(4, Math.round(20 - (Math.min(effectiveRate, 50) / 50) * 16));

  // 4. Freshness of availability info (15 pts)
  const freshnessPoints = Math.round((freshnessScore / 100) * 15);

  const score = availabilityPoints + distancePoints + pricePoints + freshnessPoints;

  const reasons = ['Legally Approved'];
  if (available > 0) reasons.push(`${available} open spaces`);
  if (location.isFree) reasons.push('Free Parking');
  else if (effectiveRate <= 20) reasons.push('Budget Friendly');
  if (ageMinutes <= 5) reasons.push('Live Fresh Update');
  if (straightLineKm !== null && straightLineKm <= 1) reasons.push('Very Close (< 1 km)');

  return { score, reasons };
}

function formatParkingResponse(location, { originLat, originLng, vehicleType }) {
  const isLegallyApproved =
    location.approvalStatus === 'APPROVED' && location.isVerified === true;
  const { compatible, available, capacity } = getVehicleAvailability(location, vehicleType);
  const availabilityStatus = getAvailabilityStatus(available, capacity);
  const freshness = getFreshnessInfo(
    location.lastAvailabilityAt,
    location.availabilitySource || 'PROVIDER_MANUAL'
  );

  let distance = null;
  let straightLineKm = null;

  if (isValidCoordinatePair(originLat, originLng)) {
    straightLineKm = calculateHaversineDistanceKm(
      originLat,
      originLng,
      location.latitude,
      location.longitude
    );
    distance = {
      type: 'haversine_straight_line',
      ...formatStraightLineDistance(straightLineKm),
      roadNavigationNote: ROAD_NAVIGATION_NOTE,
    };
  }

  const recommendation = computeRecommendation(location, vehicleType, straightLineKm);

  return {
    id: location.id,
    name: location.name,
    slug: location.slug,
    address: location.address,
    area: location.area,
    latitude: location.latitude,
    longitude: location.longitude,
    totalCapacity: location.totalCapacity,
    carCapacity: location.carCapacity,
    bikeCapacity: location.bikeCapacity,
    availableCarSpaces: location.availableCarSpaces,
    availableBikeSpaces: location.availableBikeSpaces,
    availableForSelectedVehicle: available,
    vehicleCompatible: compatible,
    availabilityStatus,
    supportsCar: location.supportsCar,
    supportsBike: location.supportsBike,
    supportsBooking: location.supportsBooking ?? true,
    parkingType: location.parkingType,
    parkingRules: location.parkingRules ?? null,
    openingTime: location.openingTime,
    closingTime: location.closingTime,
    isFree: location.isFree,
    carRatePerHour: location.carRatePerHour,
    bikeRatePerHour: location.bikeRatePerHour,
    operatingHours: location.operatingHours,
    approvalStatus: isLegallyApproved ? 'APPROVED' : 'UNVERIFIED',
    isLegallyApproved,
    availabilitySource: location.availabilitySource || 'PROVIDER_MANUAL',
    lastAvailabilityAt: location.lastAvailabilityAt,
    freshness,
    distance,
    recommendationScore: recommendation.score,
    recommendationReasons: recommendation.reasons,
  };
}

export async function getApprovedParking(query = {}) {
  const vehicleType = normalizeVehicleType(query.vehicleType);
  const freeOnly = query.freeOnly === 'true' || query.freeOnly === true;
  const availableOnly = query.availableOnly === 'true' || query.availableOnly === true;
  const search = typeof query.search === 'string' ? query.search.trim() : '';

  const originLat = query.lat !== undefined ? Number(query.lat) : undefined;
  const originLng = query.lng !== undefined ? Number(query.lng) : undefined;

  const locations = await parkingModel.findApprovedLocations({
    vehicleType,
    freeOnly,
    search,
  });

  // Extra defense-in-depth guard: never return unverified/unapproved locations.
  let formatted = locations
    .filter((loc) => loc.approvalStatus === 'APPROVED' && loc.isVerified === true)
    .map((loc) => formatParkingResponse(loc, { originLat, originLng, vehicleType }));

  if (availableOnly) {
    formatted = formatted.filter((item) => item.availableForSelectedVehicle > 0);
  }

  return formatted;
}

export async function findNearbyParking(query = {}) {
  const lat =
    query.lat !== undefined && query.lat !== '' ? Number(query.lat) : NAGPUR_DEFAULT_CENTER.latitude;
  const lng =
    query.lng !== undefined && query.lng !== '' ? Number(query.lng) : NAGPUR_DEFAULT_CENTER.longitude;

  if (!isValidCoordinatePair(lat, lng)) {
    throw new ApiError(400, 'Invalid latitude or longitude coordinates provided.');
  }

  const radiusKm = query.radiusKm !== undefined ? Number(query.radiusKm) : 10;
  if (!Number.isFinite(radiusKm) || radiusKm <= 0 || radiusKm > 100) {
    throw new ApiError(400, 'radiusKm must be a positive number up to 100 km.');
  }

  const vehicleType = normalizeVehicleType(query.vehicleType);
  const freeOnly = query.freeOnly === 'true' || query.freeOnly === true;
  const availableOnly = query.availableOnly === 'true' || query.availableOnly === true;
  const search = typeof query.search === 'string' ? query.search.trim() : '';

  const locations = await parkingModel.findApprovedLocations({
    vehicleType,
    freeOnly,
    search,
  });

  let results = locations
    .filter((loc) => loc.approvalStatus === 'APPROVED' && loc.isVerified === true)
    .map((loc) =>
      formatParkingResponse(loc, { originLat: lat, originLng: lng, vehicleType })
    )
    .filter((item) => item.distance && item.distance.kilometers <= radiusKm);

  if (availableOnly) {
    results = results.filter((item) => item.availableForSelectedVehicle > 0);
  }

  // Sort by straight-line distance ascending, breaking ties by recommendation score
  results.sort((a, b) => {
    const distDiff = a.distance.meters - b.distance.meters;
    if (distDiff !== 0) return distDiff;
    return b.recommendationScore - a.recommendationScore;
  });

  return {
    origin: {
      latitude: lat,
      longitude: lng,
      isDefaultNagpurCenter:
        query.lat === undefined || query.lng === undefined || query.lat === '' || query.lng === '',
    },
    radiusKm,
    vehicleType,
    distanceNote: ROAD_NAVIGATION_NOTE,
    locations: results,
  };
}

export async function getRecommendedParking(query = {}) {
  const nearby = await findNearbyParking({
    ...query,
    availableOnly: query.availableOnly ?? true,
  });

  const sorted = [...nearby.locations].sort(
    (a, b) => b.recommendationScore - a.recommendationScore
  );

  return {
    ...nearby,
    locations: sorted,
  };
}

export async function getParkingDetails(id, query = {}) {
  const location = await parkingModel.findById(id);

  // Never expose unverified or unapproved locations as approved parking.
  if (!location || location.approvalStatus !== 'APPROVED' || location.isVerified !== true) {
    throw new ApiError(404, 'Approved parking location not found.');
  }

  const originLat = query.lat !== undefined ? Number(query.lat) : undefined;
  const originLng = query.lng !== undefined ? Number(query.lng) : undefined;
  const vehicleType = normalizeVehicleType(query.vehicleType);

  return formatParkingResponse(location, { originLat, originLng, vehicleType });
}
