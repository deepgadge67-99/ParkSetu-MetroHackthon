import { after, before, describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.js';
import { parkingModel } from '../src/models/parking.model.js';
import { calculateHaversineDistanceKm } from '../src/utils/geo.js';

let server;
let baseUrl;

const now = Date.now();
const minsAgo = (m) => new Date(now - m * 60 * 1000);

const SAMPLE_LOCATIONS = [
  {
    id: 'lot-approved-1',
    name: 'Modi Lane Corner Parking',
    slug: 'modi-lane-corner',
    address: 'Modi No. 2, Sitabuldi, Nagpur',
    area: 'Sitabuldi',
    latitude: 21.1449,
    longitude: 79.0825,
    totalCapacity: 80,
    carCapacity: 35,
    bikeCapacity: 45,
    availableCarSpaces: 14,
    availableBikeSpaces: 26,
    supportsCar: true,
    supportsBike: true,
    isFree: false,
    carRatePerHour: 20,
    bikeRatePerHour: 10,
    operatingHours: '7:00 AM – 11:00 PM',
    approvalStatus: 'APPROVED',
    isVerified: true,
    lastAvailabilityAt: minsAgo(2),
  },
  {
    id: 'lot-approved-2',
    name: 'Zero Mile Metro Park & Ride',
    slug: 'zero-mile-metro',
    address: 'Freedom Park, Civil Lines, Nagpur',
    area: 'Civil Lines',
    latitude: 21.1498,
    longitude: 79.0806,
    totalCapacity: 140,
    carCapacity: 65,
    bikeCapacity: 75,
    availableCarSpaces: 32,
    availableBikeSpaces: 45,
    supportsCar: true,
    supportsBike: true,
    isFree: true,
    carRatePerHour: 0,
    bikeRatePerHour: 0,
    operatingHours: '6:00 AM – 11:30 PM',
    approvalStatus: 'APPROVED',
    isVerified: true,
    lastAvailabilityAt: minsAgo(1),
  },
  {
    id: 'lot-approved-full',
    name: 'Ajni Square Metro Lot',
    slug: 'ajni-square-metro',
    address: 'Wardha Road, Nagpur',
    area: 'Wardha Road',
    latitude: 21.1235,
    longitude: 79.0728,
    totalCapacity: 100,
    carCapacity: 50,
    bikeCapacity: 50,
    availableCarSpaces: 0,
    availableBikeSpaces: 0,
    supportsCar: true,
    supportsBike: true,
    isFree: false,
    carRatePerHour: 15,
    bikeRatePerHour: 10,
    operatingHours: '6:00 AM – 11:00 PM',
    approvalStatus: 'APPROVED',
    isVerified: true,
    lastAvailabilityAt: minsAgo(10),
  },
  {
    id: 'lot-unverified-1',
    name: 'Unverified Itwari Private Plot',
    slug: 'unverified-itwari',
    address: 'Shahid Chowk, Itwari, Nagpur',
    area: 'Itwari',
    latitude: 21.146,
    longitude: 79.0885,
    totalCapacity: 40,
    carCapacity: 20,
    bikeCapacity: 20,
    availableCarSpaces: 18,
    availableBikeSpaces: 18,
    supportsCar: true,
    supportsBike: true,
    isFree: true,
    carRatePerHour: 0,
    bikeRatePerHour: 0,
    operatingHours: '8:00 AM – 9:00 PM',
    approvalStatus: 'PENDING',
    isVerified: false,
    lastAvailabilityAt: minsAgo(1),
  },
];

describe('Smart Parking Discovery, Haversine & Recommendation APIs', () => {
  before(async () => {
    mock.method(parkingModel, 'findApprovedLocations', async ({ vehicleType, freeOnly, search } = {}) => {
      return SAMPLE_LOCATIONS.filter((loc) => {
        if (loc.approvalStatus !== 'APPROVED' || !loc.isVerified) return false;
        if (vehicleType === 'CAR' && !loc.supportsCar) return false;
        if (vehicleType === 'BIKE' && !loc.supportsBike) return false;
        if (freeOnly && !loc.isFree) return false;
        if (search) {
          const q = search.toLowerCase();
          const match =
            loc.name.toLowerCase().includes(q) ||
            loc.area.toLowerCase().includes(q) ||
            loc.address.toLowerCase().includes(q);
          if (!match) return false;
        }
        return true;
      });
    });

    mock.method(parkingModel, 'findById', async (id) => {
      return SAMPLE_LOCATIONS.find((loc) => loc.id === id) || null;
    });

    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}/api/v1`;
        resolve();
      });
    });
  });

  after(async () => {
    mock.restoreAll();
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('computes Haversine straight-line distance accurately for Nagpur coordinates', () => {
    // Variety Square (21.1458, 79.0882) to Zero Mile (21.1498, 79.0806) ~ 0.90 km
    const km = calculateHaversineDistanceKm(21.1458, 79.0882, 21.1498, 79.0806);
    assert.ok(km > 0.7 && km < 1.1, `Expected ~0.9km, got ${km}`);
  });

  it('never exposes unverified locations in /approved, /nearby, or /:id', async () => {
    const approvedRes = await fetch(`${baseUrl}/parking/approved`).then((r) => r.json());
    assert.equal(approvedRes.success, true);
    assert.equal(
      approvedRes.data.locations.some((loc) => loc.id === 'lot-unverified-1'),
      false
    );
    assert.ok(approvedRes.data.locations.every((loc) => loc.isLegallyApproved === true));

    const nearbyRes = await fetch(
      `${baseUrl}/parking/nearby?lat=21.1458&lng=79.0882&radiusKm=10`
    ).then((r) => r.json());
    assert.equal(nearbyRes.success, true);
    assert.equal(
      nearbyRes.data.locations.some((loc) => loc.id === 'lot-unverified-1'),
      false
    );

    const detailRes = await fetch(`${baseUrl}/parking/lot-unverified-1`);
    assert.equal(detailRes.status, 404);
  });

  it('filters by vehicleType, distinguishes straight-line distance, and ranks recommendations', async () => {
    const nearbyRes = await fetch(
      `${baseUrl}/parking/nearby?lat=21.1458&lng=79.0882&vehicleType=CAR&radiusKm=5`
    ).then((r) => r.json());

    assert.equal(nearbyRes.success, true);
    assert.ok(nearbyRes.data.distanceNote.includes('Straight-line'));
    assert.equal(nearbyRes.data.locations[0].distance.type, 'haversine_straight_line');

    const recRes = await fetch(
      `${baseUrl}/parking/recommended?lat=21.1458&lng=79.0882&vehicleType=CAR`
    ).then((r) => r.json());

    assert.equal(recRes.success, true);
    assert.equal(recRes.data.locations[0].id, 'lot-approved-2'); // Free, freshest, high capacity
    assert.equal(
      recRes.data.locations.some((loc) => loc.id === 'lot-approved-full'),
      false
    );
  });
});
