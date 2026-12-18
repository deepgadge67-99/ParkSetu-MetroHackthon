import { NotificationType } from '@prisma/client';
import { adminModel } from '../models/admin.model.js';
import { notificationModel } from '../models/notification.model.js';
import { reportModel } from '../models/report.model.js';
import ApiError from '../utils/ApiError.js';
import {
  validateComplaintUpdatePayload,
  validateSubmitReportPayload,
} from '../utils/validators.js';
import { createAndEmitNotification } from './notification.service.js';

export async function submitReport(user, payload) {
  const { parkingLocationId, category, issueType, description } =
    validateSubmitReportPayload(payload);

  const report = await reportModel.create({
    parkingLocationId,
    reportedById: user.id,
    reporterName: user.fullName,
    category,
    issueType,
    description,
    status: 'OPEN',
  });

  // Notify admins so new reports appear immediately
  try {
    const admins = await notificationModel.findAdmins();
    for (const admin of admins) {
      await createAndEmitNotification({
        userId: admin.id,
        type: NotificationType.REPORT_STATUS_UPDATE,
        title: `New Report: ${issueType}`,
        message: `${user.fullName} reported "${issueType}"${
          report.parkingLocation?.name ? ` at ${report.parkingLocation.name}` : ''
        }.`,
        relatedId: report.id,
      });
    }
  } catch {
    // Non-blocking admin notification
  }

  return report;
}

export async function getMyReports(userId) {
  return reportModel.findByUser(userId);
}

export async function resolveReport(reportId, actingAdmin, payload) {
  const { status, adminNotes } = validateComplaintUpdatePayload(payload);

  const existing = await reportModel.findById(reportId);
  if (!existing) {
    throw new ApiError(404, 'Submitted report not found.');
  }

  const updated = await reportModel.updateResolution(reportId, {
    status,
    adminNotes,
    resolvedAt: status === 'RESOLVED' || status === 'DISMISSED' ? new Date() : null,
  });

  try {
    await adminModel.createActivityLog({
      actorId: actingAdmin.id,
      actorName: actingAdmin.fullName,
      actorRole: actingAdmin.role,
      action: 'REPORT_UPDATED',
      targetType: 'COMPLAINT',
      targetId: reportId,
      details: `Marked report "${existing.issueType}" as ${status}.`,
    });
  } catch {
    // Non-blocking log
  }

  if (existing.reportedById) {
    await createAndEmitNotification({
      userId: existing.reportedById,
      type: NotificationType.REPORT_STATUS_UPDATE,
      title: `Report Status Updated: ${status}`,
      message: `Your "${existing.issueType}" report${
        existing.parkingLocation?.name ? ` (${existing.parkingLocation.name})` : ''
      } is now ${status}.${adminNotes ? ` Note: ${adminNotes}` : ''}`,
      relatedId: reportId,
    });
  }

  return updated;
}
