import {
  getMyReports,
  resolveReport,
  submitReport,
} from '../services/report.service.js';
import { reportModel } from '../models/report.model.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createReport = asyncHandler(async (req, res) => {
  const report = await submitReport(req.user, req.body);
  res.status(201).json({
    success: true,
    message: 'Report submitted successfully. You can track its status below.',
    data: { report },
  });
});

export const listMyReports = asyncHandler(async (req, res) => {
  const reports = await getMyReports(req.user.id);
  res.status(200).json({
    success: true,
    data: { reports },
  });
});

export const listAllReportsForAdmin = asyncHandler(async (req, res) => {
  const status = typeof req.query.status === 'string' && req.query.status.trim() ? req.query.status.trim() : undefined;
  const category = typeof req.query.category === 'string' && req.query.category.trim() ? req.query.category.trim() : undefined;
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : undefined;

  const reports = await reportModel.findAll({ status, category, search });
  res.status(200).json({
    success: true,
    data: { reports },
  });
});

export const adminResolveReport = asyncHandler(async (req, res) => {
  const report = await resolveReport(req.params.id, req.user, req.body);
  res.status(200).json({
    success: true,
    message: `Report updated to ${report.status}.`,
    data: { report },
  });
});
