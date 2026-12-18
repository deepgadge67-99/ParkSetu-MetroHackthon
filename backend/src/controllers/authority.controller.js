import {
  formatAnalyticsCsv,
  getAuthorityAnalytics,
  recordMainRoadObservation,
} from '../services/authority.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getAnalytics = asyncHandler(async (req, res) => {
  const data = await getAuthorityAnalytics(req.query);
  res.status(200).json({
    success: true,
    data,
  });
});

export const createObservation = asyncHandler(async (req, res) => {
  const observation = await recordMainRoadObservation(req.user, req.body);
  res.status(201).json({
    success: true,
    message: 'Main-road field observation recorded.',
    data: { observation },
  });
});

export const exportAnalyticsReport = asyncHandler(async (req, res) => {
  const analytics = await getAuthorityAnalytics(req.query);
  const format = req.query.format === 'json' ? 'json' : 'csv';

  if (format === 'json') {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="parksmart-nagpur-authority-report-${analytics.filters.startDate}.json"`
    );
    return res.status(200).send(JSON.stringify(analytics, null, 2));
  }

  const csv = formatAnalyticsCsv(analytics);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="parksmart-nagpur-authority-report-${analytics.filters.startDate}.csv"`
  );
  return res.status(200).send(csv);
});
