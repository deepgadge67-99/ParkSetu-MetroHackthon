import bcrypt from 'bcryptjs';
import { ApprovalStatus, NotificationType, Role } from '@prisma/client';
import { adminModel } from '../models/admin.model.js';
import { userModel, sanitizeUser } from '../models/user.model.js';
import ApiError from '../utils/ApiError.js';
import {
  validateAdminCreateUserPayload,
  validateComplaintUpdatePayload,
  validatePaginationQuery,
  validateReasonPayload,
  validateRoleUpdatePayload,
} from '../utils/validators.js';
import { createAndEmitNotification } from './notification.service.js';

const BCRYPT_SALT_ROUNDS = 12;

function buildPaginationMeta(page, limit, total) {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

async function logAdminAction(actor, action, targetType, targetId, details) {
  try {
    await adminModel.createActivityLog({
      actorId: actor?.id ?? null,
      actorName: actor?.fullName ?? 'System Admin',
      actorRole: actor?.role ?? Role.ADMIN,
      action,
      targetType,
      targetId: targetId ?? null,
      details,
    });
  } catch {
    // Non-blocking audit log write fallback
  }
}

export async function getAdminOverview(actingAdmin) {
  const { usersByRole, locations, totalComplaints, openComplaints } =
    await adminModel.getOverviewAggregates();

  const roleCounts = {
    DRIVER: 0,
    PARKING_PROVIDER: 0,
    ADMIN: 0,
    TRAFFIC_AUTHORITY: 0,
  };

  let totalUsers = 0;
  for (const row of usersByRole) {
    roleCounts[row.role] = row._count.id;
    totalUsers += row._count.id;
  }

  const locationStats = locations.reduce(
    (acc, loc) => {
      acc.totalLocations += 1;
      if (loc.approvalStatus === ApprovalStatus.PENDING) acc.pendingApprovals += 1;
      if (loc.approvalStatus === ApprovalStatus.APPROVED) acc.approvedLocations += 1;
      if (loc.approvalStatus === ApprovalStatus.REJECTED) acc.rejectedLocations += 1;
      if (loc.approvalStatus === ApprovalStatus.SUSPENDED) acc.suspendedLocations += 1;

      const available = loc.availableCarSpaces + loc.availableBikeSpaces;
      const occupied = Math.max(0, loc.totalCapacity - available);
      acc.totalCapacity += loc.totalCapacity;
      acc.availableSpaces += available;
      acc.occupiedSpaces += occupied;
      return acc;
    },
    {
      totalLocations: 0,
      pendingApprovals: 0,
      approvedLocations: 0,
      rejectedLocations: 0,
      suspendedLocations: 0,
      totalCapacity: 0,
      occupiedSpaces: 0,
      availableSpaces: 0,
    }
  );

  return {
    portal: 'Admin Control Center',
    authenticatedAs: actingAdmin,
    totalUsers,
    totalDrivers: roleCounts.DRIVER,
    totalProviders: roleCounts.PARKING_PROVIDER,
    roleCounts,
    ...locationStats,
    submittedComplaints: totalComplaints,
    openComplaints,
  };
}

export async function listAllUsers(query = {}) {
  const { page, limit, search } = validatePaginationQuery(query, 8);
  const role = Object.values(Role).includes(query.role) ? query.role : undefined;
  const isActive =
    query.status === 'active' ? true : query.status === 'suspended' ? false : undefined;

  const { items, total } = await adminModel.findUsersPaginated({
    page,
    limit,
    search,
    role,
    isActive,
  });

  return {
    users: items.map(sanitizeUser),
    pagination: buildPaginationMeta(page, limit, total),
  };
}

export async function createUserWithRole(payload, actingAdmin) {
  const { fullName, email, phone, password, role } = validateAdminCreateUserPayload(payload);

  const existing = await userModel.findByEmail(email);
  if (existing) {
    throw new ApiError(409, 'A user with this email already exists.', {
      email: 'This email is already registered.',
    });
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

  const created = await userModel.createUser({
    fullName,
    email,
    phone,
    passwordHash,
    role,
  });

  await logAdminAction(
    actingAdmin,
    'USER_PROVISIONED',
    'USER',
    created.id,
    `Provisioned ${role} account for ${created.email}.`
  );

  return sanitizeUser(created);
}

export async function changeUserRole(targetUserId, actingAdmin, payload) {
  const { role } = validateRoleUpdatePayload(payload);

  if (targetUserId === actingAdmin.id) {
    throw new ApiError(400, 'Administrators cannot modify their own role here.');
  }

  const existing = await userModel.findSafeById(targetUserId);
  if (!existing) {
    throw new ApiError(404, 'User not found.');
  }

  const updated = await userModel.updateRole(targetUserId, role);

  await logAdminAction(
    actingAdmin,
    'USER_ROLE_UPDATED',
    'USER',
    targetUserId,
    `Changed role for ${existing.email} from ${existing.role} to ${role}.`
  );

  return sanitizeUser(updated);
}

export async function changeUserActiveStatus(targetUserId, actingAdmin, payload) {
  if (targetUserId === actingAdmin.id) {
    throw new ApiError(400, 'Administrators cannot suspend their own account.');
  }

  if (typeof payload?.isActive !== 'boolean') {
    throw new ApiError(400, 'isActive boolean value is required.');
  }

  const existing = await userModel.findSafeById(targetUserId);
  if (!existing) {
    throw new ApiError(404, 'User not found.');
  }

  const updated = await adminModel.updateUserActiveStatus(targetUserId, payload.isActive);

  await logAdminAction(
    actingAdmin,
    payload.isActive ? 'USER_ACTIVATED' : 'USER_SUSPENDED',
    'USER',
    targetUserId,
    `${payload.isActive ? 'Activated' : 'Suspended'} user account ${existing.email}.`
  );

  return sanitizeUser(updated);
}

export async function listProviders(query = {}) {
  const { page, limit, search } = validatePaginationQuery(query, 8);
  const { items, total } = await adminModel.findProvidersPaginated({ page, limit, search });

  const providers = items.map((provider) => {
    const locs = provider.parkingLocations || [];
    const totalCapacity = locs.reduce((sum, l) => sum + l.totalCapacity, 0);
    const availableSpaces = locs.reduce(
      (sum, l) => sum + l.availableCarSpaces + l.availableBikeSpaces,
      0
    );
    const approvedCount = locs.filter((l) => l.approvalStatus === ApprovalStatus.APPROVED).length;
    const pendingCount = locs.filter((l) => l.approvalStatus === ApprovalStatus.PENDING).length;

    return {
      ...sanitizeUser(provider),
      totalLocations: locs.length,
      approvedCount,
      pendingCount,
      totalCapacity,
      availableSpaces,
    };
  });

  return {
    providers,
    pagination: buildPaginationMeta(page, limit, total),
  };
}

export async function listAdminLocations(query = {}) {
  const { page, limit, search } = validatePaginationQuery(query, 8);
  const validStatuses = Object.values(ApprovalStatus);
  const status = validStatuses.includes(query.status) ? query.status : undefined;

  const { items, total } = await adminModel.findLocationsPaginated({
    page,
    limit,
    search,
    status,
  });

  return {
    locations: items,
    pagination: buildPaginationMeta(page, limit, total),
  };
}

export async function approveParkingLocation(locationId, actingAdmin) {
  const existing = await adminModel.findLocationById(locationId);
  if (!existing) {
    throw new ApiError(404, 'Parking location not found.');
  }

  const updated = await adminModel.updateLocationApproval(locationId, {
    approvalStatus: ApprovalStatus.APPROVED,
    isVerified: true,
    rejectionReason: null,
    suspensionReason: null,
    reviewedAt: new Date(),
    reviewedById: actingAdmin.id,
  });

  await logAdminAction(
    actingAdmin,
    'PARKING_APPROVED',
    'PARKING_LOCATION',
    locationId,
    `Approved parking location "${existing.name}" (${existing.area}).`
  );

  if (existing.providerId) {
    await createAndEmitNotification({
      userId: existing.providerId,
      type: NotificationType.PARKING_APPROVAL,
      title: `Parking Approved: ${existing.name}`,
      message: `Your parking location "${existing.name}" (${existing.area}) is now verified and live for Nagpur drivers.`,
      relatedId: locationId,
    });
  }

  return updated;
}

export async function rejectParkingLocation(locationId, actingAdmin, payload) {
  const { reason } = validateReasonPayload(payload, 'Rejection reason');
  const existing = await adminModel.findLocationById(locationId);
  if (!existing) {
    throw new ApiError(404, 'Parking location not found.');
  }

  const updated = await adminModel.updateLocationApproval(locationId, {
    approvalStatus: ApprovalStatus.REJECTED,
    isVerified: false,
    rejectionReason: reason,
    suspensionReason: null,
    reviewedAt: new Date(),
    reviewedById: actingAdmin.id,
  });

  await logAdminAction(
    actingAdmin,
    'PARKING_REJECTED',
    'PARKING_LOCATION',
    locationId,
    `Rejected parking location "${existing.name}": ${reason}`
  );

  if (existing.providerId) {
    await createAndEmitNotification({
      userId: existing.providerId,
      type: NotificationType.PARKING_APPROVAL,
      title: `Parking Submission Rejected: ${existing.name}`,
      message: `Your submission for "${existing.name}" was rejected. Reason: ${reason}`,
      relatedId: locationId,
    });
  }

  return updated;
}

export async function suspendParkingLocation(locationId, actingAdmin, payload) {
  const { reason } = validateReasonPayload(payload, 'Suspension reason');
  const existing = await adminModel.findLocationById(locationId);
  if (!existing) {
    throw new ApiError(404, 'Parking location not found.');
  }
  if (existing.approvalStatus !== ApprovalStatus.APPROVED) {
    throw new ApiError(400, 'Only approved parking locations can be suspended.');
  }

  const updated = await adminModel.updateLocationApproval(locationId, {
    approvalStatus: ApprovalStatus.SUSPENDED,
    isVerified: false,
    suspensionReason: reason,
    reviewedAt: new Date(),
    reviewedById: actingAdmin.id,
  });

  await logAdminAction(
    actingAdmin,
    'PARKING_SUSPENDED',
    'PARKING_LOCATION',
    locationId,
    `Suspended approved location "${existing.name}": ${reason}`
  );

  if (existing.providerId) {
    await createAndEmitNotification({
      userId: existing.providerId,
      type: NotificationType.PARKING_APPROVAL,
      title: `Parking Location Suspended: ${existing.name}`,
      message: `"${existing.name}" has been suspended. Reason: ${reason}`,
      relatedId: locationId,
    });
  }

  return updated;
}

export async function listAvailabilityMonitor(query = {}) {
  const { page, limit, search } = validatePaginationQuery(query, 8);
  const validStatuses = Object.values(ApprovalStatus);
  const status = validStatuses.includes(query.status) ? query.status : undefined;

  const { items, total } = await adminModel.findLocationsPaginated({
    page,
    limit,
    search,
    status,
  });

  const monitorItems = items.map((loc) => {
    const available = loc.availableCarSpaces + loc.availableBikeSpaces;
    const occupied = Math.max(0, loc.totalCapacity - available);
    const occupancyPct =
      loc.totalCapacity > 0 ? Math.round((occupied / loc.totalCapacity) * 100) : 0;

    return {
      id: loc.id,
      name: loc.name,
      area: loc.area,
      approvalStatus: loc.approvalStatus,
      totalCapacity: loc.totalCapacity,
      carCapacity: loc.carCapacity,
      bikeCapacity: loc.bikeCapacity,
      availableCarSpaces: loc.availableCarSpaces,
      availableBikeSpaces: loc.availableBikeSpaces,
      available,
      occupied,
      occupancyPct,
      lastAvailabilityAt: loc.lastAvailabilityAt,
      providerName: loc.provider?.fullName || 'Municipal / Unassigned',
    };
  });

  return {
    locations: monitorItems,
    pagination: buildPaginationMeta(page, limit, total),
  };
}

export async function listComplaints(query = {}) {
  const { page, limit, search } = validatePaginationQuery(query, 8);
  const validStatuses = ['OPEN', 'IN_REVIEW', 'RESOLVED', 'DISMISSED'];
  const status = validStatuses.includes(query.status) ? query.status : undefined;

  const { items, total } = await adminModel.findComplaintsPaginated({
    page,
    limit,
    search,
    status,
  });

  return {
    complaints: items,
    pagination: buildPaginationMeta(page, limit, total),
  };
}

export async function updateComplaint(complaintId, actingAdmin, payload) {
  const { status, adminNotes } = validateComplaintUpdatePayload(payload);
  const existing = await adminModel.findComplaintById(complaintId);
  if (!existing) {
    throw new ApiError(404, 'Complaint report not found.');
  }

  const updated = await adminModel.updateComplaint(complaintId, { status, adminNotes });

  await logAdminAction(
    actingAdmin,
    'COMPLAINT_UPDATED',
    'COMPLAINT',
    complaintId,
    `Updated complaint "${existing.issueType}" to ${status}.`
  );

  if (existing.reportedById) {
    await createAndEmitNotification({
      userId: existing.reportedById,
      type: NotificationType.REPORT_STATUS_UPDATE,
      title: `Report Status Updated: ${status}`,
      message: `Your report "${existing.issueType}" has been marked as ${status}.${
        adminNotes ? ` Admin note: ${adminNotes}` : ''
      }`,
      relatedId: complaintId,
    });
  }

  return updated;
}

export async function listActivityLogs(query = {}) {
  const { page, limit, search } = validatePaginationQuery(query, 12);
  const action = typeof query.action === 'string' && query.action.trim() ? query.action.trim() : undefined;

  const { items, total } = await adminModel.findActivityLogsPaginated({
    page,
    limit,
    search,
    action,
  });

  return {
    logs: items,
    pagination: buildPaginationMeta(page, limit, total),
  };
}

export async function getSystemStatistics() {
  const { locations, sessions, complaintsByStatus } = await adminModel.getSystemStatsData();

  const areaMap = new Map();
  for (const loc of locations) {
    const existing = areaMap.get(loc.area) || {
      area: loc.area,
      locations: 0,
      totalCapacity: 0,
      available: 0,
      occupied: 0,
    };
    const available = loc.availableCarSpaces + loc.availableBikeSpaces;
    const occupied = Math.max(0, loc.totalCapacity - available);

    existing.locations += 1;
    existing.totalCapacity += loc.totalCapacity;
    existing.available += available;
    existing.occupied += occupied;
    areaMap.set(loc.area, existing);
  }

  const areaDistribution = Array.from(areaMap.values()).map((item) => ({
    ...item,
    occupancyPct:
      item.totalCapacity > 0 ? Math.round((item.occupied / item.totalCapacity) * 100) : 0,
  }));

  const completedSessions = sessions.filter((s) => s.status === 'COMPLETED');
  const totalRevenue = completedSessions.reduce((sum, s) => sum + (s.feeAmount || 0), 0);

  return {
    areaDistribution,
    sessionMetrics: {
      totalSessions: sessions.length,
      activeSessions: sessions.filter((s) => s.status === 'ACTIVE').length,
      completedSessions: completedSessions.length,
      carSessions: sessions.filter((s) => s.vehicleType === 'CAR').length,
      bikeSessions: sessions.filter((s) => s.vehicleType === 'BIKE').length,
      totalRevenue,
    },
    complaintsBreakdown: complaintsByStatus.reduce((acc, row) => {
      acc[row.status] = row._count.id;
      return acc;
    }, {}),
  };
}
