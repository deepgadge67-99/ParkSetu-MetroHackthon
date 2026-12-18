import { authorityModel } from '../models/authority.model.js';
import ApiError from '../utils/ApiError.js';
import { validateMainRoadObservationPayload } from '../utils/validators.js';

function parseDateRange(query = {}) {
  const now = new Date();
  let endDate = query.endDate ? new Date(`${query.endDate}T23:59:59.999Z`) : now;
  let startDate = query.startDate
    ? new Date(`${query.startDate}T00:00:00.000Z`)
    : new Date(endDate.getTime() - 14 * 24 * 60 * 60 * 1000);

  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    throw new ApiError(400, 'Invalid date range provided.');
  }

  if (startDate > endDate) {
    throw new ApiError(400, 'Start date cannot be after end date.');
  }

  return { startDate, endDate };
}

function toDateKey(value) {
  const d = new Date(value);
  return d.toISOString().slice(0, 10);
}

function buildHeatmapPoints(locations, observations) {
  const obsByArea = new Map();
  for (const obs of observations) {
    if (obs.isSimulated) continue;
    const prev = obsByArea.get(obs.area) || { count: 0, entries: 0 };
    prev.count += obs.observedParkedCount;
    prev.entries += 1;
    obsByArea.set(obs.area, prev);
  }

  const locationPoints = locations.map((loc) => {
    const available = loc.availableCarSpaces + loc.availableBikeSpaces;
    const occupied = Math.max(0, loc.totalCapacity - available);
    const occupancyPct =
      loc.totalCapacity > 0 ? Math.round((occupied / loc.totalCapacity) * 100) : 0;
    const areaObs = obsByArea.get(loc.area);
    const avgRoadParked = areaObs ? Math.round(areaObs.count / areaObs.entries) : 0;

    // Pressure combines bay occupancy and observed main-road overflow
    const pressureScore = Math.min(100, Math.round(occupancyPct * 0.75 + Math.min(40, avgRoadParked) * 0.65));

    return {
      id: loc.id,
      name: loc.name,
      area: loc.area,
      latitude: loc.latitude,
      longitude: loc.longitude,
      parkingType: loc.parkingType,
      totalCapacity: loc.totalCapacity,
      occupiedSpaces: occupied,
      availableSpaces: available,
      occupancyPct,
      avgObservedRoadParked: avgRoadParked,
      pressureScore,
      kind: 'APPROVED_PARKING_HUB',
      isMeasured: true,
    };
  });

  const roadHotspots = observations
    .filter((obs) => !obs.isSimulated)
    .slice(0, 12)
    .map((obs) => ({
      id: obs.id,
      name: obs.corridorName,
      area: obs.area,
      latitude: obs.latitude,
      longitude: obs.longitude,
      observedParkedCount: obs.observedParkedCount,
      congestionLevel: obs.congestionLevel,
      pilotPhase: obs.pilotPhase,
      pressureScore: Math.min(100, Math.round((obs.observedParkedCount / 50) * 100)),
      kind: 'MAIN_ROAD_OBSERVATION',
      isMeasured: true,
    }));

  return { locationPoints, roadHotspots };
}

function buildPilotComparison(allObservations, sideLaneUtilizationPct) {
  const measuredBefore = allObservations.filter(
    (o) => o.pilotPhase === 'BEFORE_PILOT' && !o.isSimulated
  );
  const measuredAfter = allObservations.filter(
    (o) => o.pilotPhase === 'AFTER_PILOT' && !o.isSimulated
  );

  const avg = (list) =>
    list.length === 0
      ? null
      : Number(
          (list.reduce((sum, o) => sum + o.observedParkedCount, 0) / list.length).toFixed(1)
        );

  const beforeAvg = avg(measuredBefore);
  const afterAvg = avg(measuredAfter);

  const measuredReductionPct =
    beforeAvg !== null && afterAvg !== null && beforeAvg > 0
      ? Number((((beforeAvg - afterAvg) / beforeAvg) * 100).toFixed(1))
      : null;

  // Area-level before/after comparison from actual measured observations
  const areaPairsMap = new Map();
  for (const obs of [...measuredBefore, ...measuredAfter]) {
    const entry = areaPairsMap.get(obs.area) || {
      area: obs.area,
      beforeTotal: 0,
      beforeCount: 0,
      afterTotal: 0,
      afterCount: 0,
    };
    if (obs.pilotPhase === 'BEFORE_PILOT') {
      entry.beforeTotal += obs.observedParkedCount;
      entry.beforeCount += 1;
    } else {
      entry.afterTotal += obs.observedParkedCount;
      entry.afterCount += 1;
    }
    areaPairsMap.set(obs.area, entry);
  }

  const areaComparison = Array.from(areaPairsMap.values()).map((row) => ({
    area: row.area,
    beforeAvgParked:
      row.beforeCount > 0 ? Number((row.beforeTotal / row.beforeCount).toFixed(1)) : null,
    afterAvgParked:
      row.afterCount > 0 ? Number((row.afterTotal / row.afterCount).toFixed(1)) : null,
    beforeSampleCount: row.beforeCount,
    afterSampleCount: row.afterCount,
    dataOrigin: 'MEASURED_FIELD_OBSERVATION',
  }));

  // Explicitly labeled simulated target benchmark (never presented as measured)
  const simulatedTargetBenchmark = {
    isSimulated: true,
    label: 'Simulated Pilot Target Benchmark (Estimated Model — Not Measured)',
    targetRoadReductionPct: 38,
    targetSideLaneUtilizationPct: 75,
    currentMeasuredSideLanePct: sideLaneUtilizationPct,
  };

  return {
    hasMeasuredBefore: measuredBefore.length > 0,
    hasMeasuredAfter: measuredAfter.length > 0,
    beforeSampleCount: measuredBefore.length,
    afterSampleCount: measuredAfter.length,
    beforeAvgMainRoadParked: beforeAvg,
    afterAvgMainRoadParked: afterAvg,
    measuredReductionPct,
    areaComparison,
    simulatedTargetBenchmark,
  };
}

export async function getAuthorityAnalytics(query = {}) {
  const { startDate, endDate } = parseDateRange(query);
  const area = typeof query.area === 'string' && query.area.trim() ? query.area.trim() : 'ALL';

  const [
    locations,
    historyRecords,
    sessions,
    bookings,
    complaints,
    filteredObservations,
    allPilotObservations,
  ] = await Promise.all([
    authorityModel.findApprovedLocations({ area }),
    authorityModel.findAvailabilityHistory({ startDate, endDate, area }),
    authorityModel.findSessionsInRange({ startDate, endDate, area }),
    authorityModel.findBookingsInRange({ startDate, endDate, area }),
    authorityModel.findComplaints({ startDate, endDate, area }),
    authorityModel.findMainRoadObservations({ startDate, endDate, area }),
    authorityModel.findAllPilotObservations({ area }),
  ]);

  const totalApprovedLocations = locations.length;
  let totalCapacity = 0;
  let availableSpaces = 0;
  let occupiedSpaces = 0;

  let sideLaneLocationsCount = 0;
  let sideLaneCapacity = 0;
  let sideLaneOccupied = 0;

  const occupancyByLocation = [];
  const areaStatsMap = new Map();

  for (const loc of locations) {
    const available = loc.availableCarSpaces + loc.availableBikeSpaces;
    const occupied = Math.max(0, loc.totalCapacity - available);
    const occupancyPct =
      loc.totalCapacity > 0 ? Math.round((occupied / loc.totalCapacity) * 100) : 0;

    totalCapacity += loc.totalCapacity;
    availableSpaces += available;
    occupiedSpaces += occupied;

    const isSideLane = loc.parkingType === 'SIDE_STREET_BAY';
    if (isSideLane) {
      sideLaneLocationsCount += 1;
      sideLaneCapacity += loc.totalCapacity;
      sideLaneOccupied += occupied;
    }

    occupancyByLocation.push({
      id: loc.id,
      name: loc.name,
      area: loc.area,
      parkingType: loc.parkingType,
      totalCapacity: loc.totalCapacity,
      occupiedSpaces: occupied,
      availableSpaces: available,
      occupancyPct,
    });

    const areaBucket = areaStatsMap.get(loc.area) || {
      area: loc.area,
      locationsCount: 0,
      sideLaneCount: 0,
      totalCapacity: 0,
      occupiedSpaces: 0,
      availableSpaces: 0,
      sideLaneCapacity: 0,
      sideLaneOccupied: 0,
      sessionsCount: 0,
      bookingsCount: 0,
      complaintsCount: 0,
      roadObservedCount: 0,
      roadObservationSamples: 0,
    };

    areaBucket.locationsCount += 1;
    areaBucket.totalCapacity += loc.totalCapacity;
    areaBucket.occupiedSpaces += occupied;
    areaBucket.availableSpaces += available;
    if (isSideLane) {
      areaBucket.sideLaneCount += 1;
      areaBucket.sideLaneCapacity += loc.totalCapacity;
      areaBucket.sideLaneOccupied += occupied;
    }
    areaStatsMap.set(loc.area, areaBucket);
  }

  for (const session of sessions) {
    const locArea = session.parkingLocation?.area;
    if (locArea && areaStatsMap.has(locArea)) {
      areaStatsMap.get(locArea).sessionsCount += 1;
    }
  }

  for (const booking of bookings) {
    const locArea = booking.parkingLocation?.area;
    if (locArea && areaStatsMap.has(locArea)) {
      areaStatsMap.get(locArea).bookingsCount += 1;
    }
  }

  for (const complaint of complaints) {
    const locArea = complaint.parkingLocation?.area;
    if (locArea && areaStatsMap.has(locArea)) {
      areaStatsMap.get(locArea).complaintsCount += 1;
    }
  }

  for (const obs of filteredObservations) {
    if (obs.isSimulated) continue;
    const bucket = areaStatsMap.get(obs.area);
    if (bucket) {
      bucket.roadObservedCount += obs.observedParkedCount;
      bucket.roadObservationSamples += 1;
    }
  }

  const areaStatistics = Array.from(areaStatsMap.values()).map((row) => ({
    ...row,
    occupancyPct:
      row.totalCapacity > 0 ? Math.round((row.occupiedSpaces / row.totalCapacity) * 100) : 0,
    sideLaneUtilizationPct:
      row.sideLaneCapacity > 0
        ? Math.round((row.sideLaneOccupied / row.sideLaneCapacity) * 100)
        : 0,
    avgMainRoadParked:
      row.roadObservationSamples > 0
        ? Number((row.roadObservedCount / row.roadObservationSamples).toFixed(1))
        : 0,
  }));

  const occupancyPercentage =
    totalCapacity > 0 ? Number(((occupiedSpaces / totalCapacity) * 100).toFixed(1)) : 0;
  const sideLaneUtilizationPct =
    sideLaneCapacity > 0 ? Number(((sideLaneOccupied / sideLaneCapacity) * 100).toFixed(1)) : 0;

  // Date-wise availability trends from actual AvailabilityHistory records
  const trendMap = new Map();
  for (const entry of historyRecords) {
    const dateKey = toDateKey(entry.recordedAt);
    const bucket = trendMap.get(dateKey) || {
      date: dateKey,
      totalOccupied: 0,
      totalCapacity: 0,
      snapshots: 0,
    };
    bucket.totalOccupied += entry.occupiedSpaces;
    bucket.totalCapacity += entry.totalCapacity;
    bucket.snapshots += 1;
    trendMap.set(dateKey, bucket);
  }

  const availabilityTrends = Array.from(trendMap.values()).map((row) => ({
    date: row.date,
    avgOccupiedSpaces: Math.round(row.totalOccupied / row.snapshots),
    utilizationPct:
      row.totalCapacity > 0 ? Math.round((row.totalOccupied / row.totalCapacity) * 100) : 0,
    snapshots: row.snapshots,
    isMeasured: true,
  }));

  // Date-wise parking demand from actual sessions + bookings
  const demandMap = new Map();
  for (const session of sessions) {
    const dateKey = toDateKey(session.entryTime);
    const bucket = demandMap.get(dateKey) || {
      date: dateKey,
      carDemand: 0,
      bikeDemand: 0,
      bookingsCount: 0,
      sessionsCount: 0,
    };
    if (session.vehicleType === 'CAR') bucket.carDemand += 1;
    if (session.vehicleType === 'BIKE') bucket.bikeDemand += 1;
    bucket.sessionsCount += 1;
    demandMap.set(dateKey, bucket);
  }

  for (const booking of bookings) {
    const dateKey = toDateKey(booking.arrivalTime);
    const bucket = demandMap.get(dateKey) || {
      date: dateKey,
      carDemand: 0,
      bikeDemand: 0,
      bookingsCount: 0,
      sessionsCount: 0,
    };
    if (booking.vehicleType === 'CAR') bucket.carDemand += 1;
    if (booking.vehicleType === 'BIKE') bucket.bikeDemand += 1;
    bucket.bookingsCount += 1;
    demandMap.set(dateKey, bucket);
  }

  const demandTrends = Array.from(demandMap.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  const heatmap = buildHeatmapPoints(locations, filteredObservations);
  const pilotComparison = buildPilotComparison(allPilotObservations, sideLaneUtilizationPct);

  const availableAreas = Array.from(new Set(locations.map((l) => l.area))).sort();

  return {
    filters: {
      startDate: startDate.toISOString().slice(0, 10),
      endDate: endDate.toISOString().slice(0, 10),
      area,
      availableAreas,
    },
    overview: {
      totalApprovedLocations,
      totalCapacity,
      currentOccupancy: occupiedSpaces,
      availableSpaces,
      occupancyPercentage,
      sideLaneLocationsCount,
      sideLaneCapacity,
      sideLaneOccupied,
      sideLaneUtilizationPct,
      totalObservationsInRange: filteredObservations.filter((o) => !o.isSimulated).length,
      totalComplaintsInRange: complaints.length,
      openComplaintsCount: complaints.filter((c) => c.status === 'OPEN').length,
    },
    occupancyByLocation,
    availabilityTrends,
    areaStatistics,
    demandTrends,
    mainRoadObservations: filteredObservations,
    complaints,
    heatmap,
    pilotComparison,
  };
}

export async function recordMainRoadObservation(authorityUser, payload) {
  const validated = validateMainRoadObservationPayload(payload);
  return authorityModel.createMainRoadObservation({
    ...validated,
    observedAt: new Date(),
    recordedById: authorityUser.id,
  });
}

export function formatAnalyticsCsv(analytics) {
  const lines = [];
  lines.push('ParkSmart Nagpur - Traffic Authority Analytics Report');
  lines.push(
    `Date Range,${analytics.filters.startDate} to ${analytics.filters.endDate},Area Filter,${analytics.filters.area}`
  );
  lines.push('');
  lines.push('OVERVIEW METRICS');
  lines.push('Metric,Value');
  lines.push(`Total Approved Locations,${analytics.overview.totalApprovedLocations}`);
  lines.push(`Total Parking Capacity,${analytics.overview.totalCapacity}`);
  lines.push(`Current Occupancy,${analytics.overview.currentOccupancy}`);
  lines.push(`Occupancy Percentage,${analytics.overview.occupancyPercentage}%`);
  lines.push(`Side-Lane Utilization Percentage,${analytics.overview.sideLaneUtilizationPct}%`);
  lines.push(`Measured Main-Road Observations,${analytics.overview.totalObservationsInRange}`);
  lines.push(`Complaints in Range,${analytics.overview.totalComplaintsInRange}`);
  lines.push('');
  lines.push('AREA-WISE STATISTICS');
  lines.push(
    'Area,Approved Lots,Total Capacity,Occupied,Available,Occupancy %,Side-Lane Utilization %,Sessions,Bookings,Complaints,Avg Observed Main-Road Parked'
  );
  for (const row of analytics.areaStatistics) {
    lines.push(
      [
        `"${row.area}"`,
        row.locationsCount,
        row.totalCapacity,
        row.occupiedSpaces,
        row.availableSpaces,
        `${row.occupancyPct}%`,
        `${row.sideLaneUtilizationPct}%`,
        row.sessionsCount,
        row.bookingsCount,
        row.complaintsCount,
        row.avgMainRoadParked,
      ].join(',')
    );
  }
  lines.push('');
  lines.push('PILOT COMPARISON (MEASURED FIELD OBSERVATIONS ONLY)');
  lines.push(
    `Before Pilot Avg Main-Road Parked,${analytics.pilotComparison.beforeAvgMainRoadParked ?? 'No Measured Data'}`
  );
  lines.push(
    `After Pilot Avg Main-Road Parked,${analytics.pilotComparison.afterAvgMainRoadParked ?? 'No Measured Data'}`
  );
  lines.push(
    `Measured Change %,${
      analytics.pilotComparison.measuredReductionPct !== null
        ? `${analytics.pilotComparison.measuredReductionPct}%`
        : 'Insufficient Measured Data'
    }`
  );
  lines.push(
    `Simulated Benchmark Target (Not Measured),${analytics.pilotComparison.simulatedTargetBenchmark.targetRoadReductionPct}%`
  );

  return lines.join('\n');
}
