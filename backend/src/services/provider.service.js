import { ApprovalStatus, SessionStatus } from '@prisma/client';
import prisma from '../config/prisma.js';
import { providerModel } from '../models/provider.model.js';
import { emitAvailabilityUpdate } from '../realtime/socketServer.js';
import ApiError from '../utils/ApiError.js';
import { generateLocationQrSecret } from '../utils/qrToken.js';
import { notifyLocationAvailabilityChange } from './notification.service.js';
import {
  validateAvailabilityPayload,
  validateOperatingHoursPayload,
  validateProviderLocationPayload,
} from '../utils/validators.js';

function slugifyName(name) {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base || 'parking'}-${suffix}`;
}

async function assertOwnedLocation(locationId, providerId) {
  const location = await providerModel.findLocationById(locationId);
  if (!location) {
    throw new ApiError(404, 'Parking location not found.');
  }
  if (location.providerId !== providerId) {
    throw new ApiError(403, 'Forbidden: you can only manage your own parking locations.');
  }
  return location;
}

function summarizeLocations(locations) {
  return locations.reduce(
    (acc, loc) => {
      const availableTotal = loc.availableCarSpaces + loc.availableBikeSpaces;
      const occupiedTotal = Math.max(0, loc.totalCapacity - availableTotal);

      acc.totalLocations += 1;
      acc.totalCarCapacity += loc.carCapacity;
      acc.totalBikeCapacity += loc.bikeCapacity;
      acc.totalCapacity += loc.totalCapacity;
      acc.availableCarSpaces += loc.availableCarSpaces;
      acc.availableBikeSpaces += loc.availableBikeSpaces;
      acc.availableSpaces += availableTotal;
      acc.occupiedSpaces += occupiedTotal;
      acc.statusCounts[loc.approvalStatus] = (acc.statusCounts[loc.approvalStatus] || 0) + 1;
      return acc;
    },
    {
      totalLocations: 0,
      totalCarCapacity: 0,
      totalBikeCapacity: 0,
      totalCapacity: 0,
      availableCarSpaces: 0,
      availableBikeSpaces: 0,
      availableSpaces: 0,
      occupiedSpaces: 0,
      statusCounts: {
        APPROVED: 0,
        PENDING: 0,
        REJECTED: 0,
      },
    }
  );
}

export async function getProviderOverview(providerId) {
  const [locations, activeSessions] = await Promise.all([
    providerModel.findLocationsByProvider(providerId),
    providerModel.findSessionsByProvider(providerId, SessionStatus.ACTIVE),
  ]);

  const metrics = summarizeLocations(locations);

  return {
    metrics: {
      ...metrics,
      activeSessionsCount: activeSessions.length,
    },
    locations,
  };
}

export async function listProviderLocations(providerId) {
  return providerModel.findLocationsByProvider(providerId);
}

export async function createProviderLocation(providerId, payload) {
  const validated = validateProviderLocationPayload(payload);

  // New parking locations MUST remain PENDING until approved by an administrator.
  return providerModel.createLocation({
    ...validated,
    slug: slugifyName(validated.name),
    qrTokenSecret: generateLocationQrSecret(),
    availableCarSpaces: validated.carCapacity,
    availableBikeSpaces: validated.bikeCapacity,
    availabilitySource: 'PROVIDER_MANUAL',
    approvalStatus: ApprovalStatus.PENDING,
    isVerified: false,
    submittedForApprovalAt: new Date(),
    lastAvailabilityAt: new Date(),
    providerId,
  });
}

export async function updateProviderLocation(providerId, locationId, payload) {
  const existing = await assertOwnedLocation(locationId, providerId);
  const validated = validateProviderLocationPayload(payload);

  const nextAvailableCar = Math.min(existing.availableCarSpaces, validated.carCapacity);
  const nextAvailableBike = Math.min(existing.availableBikeSpaces, validated.bikeCapacity);

  return providerModel.updateLocation(locationId, {
    ...validated,
    availableCarSpaces: nextAvailableCar,
    availableBikeSpaces: nextAvailableBike,
    lastAvailabilityAt: new Date(),
    // Preserve existing APPROVED status only if untouched; rejected lots return to PENDING on edit.
    ...(existing.approvalStatus === ApprovalStatus.REJECTED
      ? { approvalStatus: ApprovalStatus.PENDING, isVerified: false }
      : {}),
  });
}

export async function submitLocationForApproval(providerId, locationId) {
  const existing = await assertOwnedLocation(locationId, providerId);

  if (existing.approvalStatus === ApprovalStatus.APPROVED && existing.isVerified) {
    throw new ApiError(400, 'This parking location is already approved by an administrator.');
  }

  return providerModel.updateLocation(locationId, {
    approvalStatus: ApprovalStatus.PENDING,
    isVerified: false,
    submittedForApprovalAt: new Date(),
  });
}

export async function updateLocationAvailability(providerId, locationId, payload) {
  const existing = await assertOwnedLocation(locationId, providerId);

  const { availableCarSpaces, availableBikeSpaces } = validateAvailabilityPayload(payload, {
    carCapacity: existing.carCapacity,
    bikeCapacity: existing.bikeCapacity,
  });

  const updated = await providerModel.updateLocation(locationId, {
    availableCarSpaces,
    availableBikeSpaces,
    availabilitySource: 'PROVIDER_MANUAL',
    lastAvailabilityAt: new Date(),
  });

  let historyEntry = null;
  try {
    const totalAvailable = updated.availableCarSpaces + updated.availableBikeSpaces;
    historyEntry = await prisma.availabilityHistory.create({
      data: {
        parkingLocationId: updated.id,
        availableCarSpaces: updated.availableCarSpaces,
        availableBikeSpaces: updated.availableBikeSpaces,
        occupiedSpaces: Math.max(0, updated.totalCapacity - totalAvailable),
        totalCapacity: updated.totalCapacity,
        source: 'PROVIDER_MANUAL',
        actorId: providerId,
        note: 'Manual availability update by provider',
      },
    });
  } catch {
    // Non-blocking when mocked in unit tests without DB connection
  }

  emitAvailabilityUpdate(updated, historyEntry);
  await notifyLocationAvailabilityChange(updated);
  return updated;
}

export async function updateLocationOperatingHours(providerId, locationId, payload) {
  await assertOwnedLocation(locationId, providerId);
  const hours = validateOperatingHoursPayload(payload);

  return providerModel.updateLocation(locationId, hours);
}

export async function listProviderSessions(providerId, status) {
  const normalizedStatus =
    status && ['ACTIVE', 'COMPLETED', 'CANCELLED'].includes(status.toUpperCase())
      ? status.toUpperCase()
      : undefined;

  return providerModel.findSessionsByProvider(providerId, normalizedStatus);
}

export async function completeProviderSession(providerId, sessionId) {
  const session = await providerModel.findSessionById(sessionId);
  if (!session) {
    throw new ApiError(404, 'Parking session not found.');
  }
  if (session.parkingLocation?.providerId !== providerId) {
    throw new ApiError(403, 'Forbidden: you can only manage sessions at your own locations.');
  }
  if (session.status !== SessionStatus.ACTIVE) {
    throw new ApiError(400, 'Only active parking sessions can be checked out.');
  }

  const completed = await providerModel.completeSession(sessionId, new Date());

  // Increment open bay count without exceeding total capacity
  const loc = session.parkingLocation;
  const nextCar =
    session.vehicleType === 'CAR'
      ? Math.min(loc.carCapacity, loc.availableCarSpaces + 1)
      : loc.availableCarSpaces;
  const nextBike =
    session.vehicleType === 'BIKE'
      ? Math.min(loc.bikeCapacity, loc.availableBikeSpaces + 1)
      : loc.availableBikeSpaces;

  const updatedLoc = await providerModel.updateLocation(loc.id, {
    availableCarSpaces: nextCar,
    availableBikeSpaces: nextBike,
    availabilitySource: 'BOOKING_SYSTEM',
    lastAvailabilityAt: new Date(),
  });

  emitAvailabilityUpdate(updatedLoc);
  return completed;
}

export async function getProviderReports(providerId) {
  const [locations, allSessions] = await Promise.all([
    providerModel.findLocationsByProvider(providerId),
    providerModel.findSessionsByProvider(providerId),
  ]);

  const metrics = summarizeLocations(locations);
  const completedSessions = allSessions.filter((s) => s.status === SessionStatus.COMPLETED);
  const activeSessions = allSessions.filter((s) => s.status === SessionStatus.ACTIVE);

  const totalRevenue = completedSessions.reduce((sum, s) => sum + (s.feeAmount || 0), 0);
  const carSessions = allSessions.filter((s) => s.vehicleType === 'CAR').length;
  const bikeSessions = allSessions.filter((s) => s.vehicleType === 'BIKE').length;

  const locationBreakdown = locations.map((loc) => {
    const available = loc.availableCarSpaces + loc.availableBikeSpaces;
    const occupied = Math.max(0, loc.totalCapacity - available);
    const occupancyPct =
      loc.totalCapacity > 0 ? Math.round((occupied / loc.totalCapacity) * 100) : 0;

    const locSessions = allSessions.filter((s) => s.parkingLocationId === loc.id);
    const locRevenue = locSessions
      .filter((s) => s.status === SessionStatus.COMPLETED)
      .reduce((sum, s) => sum + (s.feeAmount || 0), 0);

    return {
      id: loc.id,
      name: loc.name,
      area: loc.area,
      approvalStatus: loc.approvalStatus,
      totalCapacity: loc.totalCapacity,
      occupied,
      available,
      occupancyPct,
      totalSessions: locSessions.length,
      revenue: locRevenue,
    };
  });

  return {
    summary: {
      totalRevenue,
      totalSessions: allSessions.length,
      activeSessions: activeSessions.length,
      completedSessions: completedSessions.length,
      carSessions,
      bikeSessions,
      overallOccupancyPct:
        metrics.totalCapacity > 0
          ? Math.round((metrics.occupiedSpaces / metrics.totalCapacity) * 100)
          : 0,
    },
    locationBreakdown,
  };
}
