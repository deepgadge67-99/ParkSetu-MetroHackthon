import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import {
  ApprovalStatus,
  AvailabilitySource,
  BookingStatus,
  ComplaintStatus,
  NotificationType,
  ParkingType,
  PilotPhase,
  PrismaClient,
  ReportCategory,
  Role,
  SessionStatus,
  VehicleType,
} from '@prisma/client';

const prisma = new PrismaClient();

const SEED_USERS = [
  {
    fullName: 'Aarav Deshmukh',
    email: 'driver@parksmartnagpur.in',
    phone: '9823011101',
    password: 'Password@123',
    role: Role.DRIVER,
  },
  {
    fullName: 'Sitabuldi Hub Solutions',
    email: 'provider@parksmartnagpur.in',
    phone: '9823011102',
    password: 'Password@123',
    role: Role.PARKING_PROVIDER,
  },
  {
    fullName: 'ParkSmart System Admin',
    email: 'admin@parksmartnagpur.in',
    phone: '9823011103',
    password: 'Password@123',
    role: Role.ADMIN,
  },
  {
    fullName: 'Nagpur Traffic Control Desk',
    email: 'authority@parksmartnagpur.in',
    phone: '9823011104',
    password: 'Password@123',
    role: Role.TRAFFIC_AUTHORITY,
  },
];

const now = Date.now();
const minsAgo = (m) => new Date(now - m * 60 * 1000);
const hoursAgo = (h) => new Date(now - h * 60 * 60 * 1000);

const SEED_PARKING_LOCATIONS = [
  {
    name: 'Modi Lane Corner Parking',
    slug: 'modi-lane-corner-sitabuldi',
    address: 'Modi No. 2, Behind Variety Square, Sitabuldi, Nagpur 440012',
    area: 'Sitabuldi',
    latitude: 21.1449,
    longitude: 79.0825,
    parkingType: ParkingType.SIDE_STREET_BAY,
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
    openingTime: '07:00',
    closingTime: '23:00',
    operatingHours: '7:00 AM – 11:00 PM',
    parkingRules: 'No overnight heavy commercial vehicles. Keep lane exit clear.',
    approvalStatus: ApprovalStatus.APPROVED,
    isVerified: true,
    submittedForApprovalAt: hoursAgo(72),
    reviewedAt: hoursAgo(70),
    lastAvailabilityAt: minsAgo(2),
  },
  {
    name: 'Zero Mile Metro Park & Ride',
    slug: 'zero-mile-metro-park-and-ride',
    address: 'Near Zero Mile Freedom Park, Civil Lines, Nagpur 440001',
    area: 'Civil Lines',
    latitude: 21.1498,
    longitude: 79.0806,
    parkingType: ParkingType.METRO_PARK_AND_RIDE,
    totalCapacity: 140,
    carCapacity: 65,
    bikeCapacity: 75,
    availableCarSpaces: 32,
    availableBikeSpaces: 45,
    supportsCar: true,
    supportsBike: true,
    supportsBooking: true,
    isFree: true,
    carRatePerHour: 0,
    bikeRatePerHour: 0,
    openingTime: '06:00',
    closingTime: '23:30',
    operatingHours: '6:00 AM – 11:30 PM',
    parkingRules: 'Free with valid Nagpur Metro ticket or MahaCard.',
    approvalStatus: ApprovalStatus.APPROVED,
    isVerified: true,
    submittedForApprovalAt: hoursAgo(96),
    reviewedAt: hoursAgo(94),
    lastAvailabilityAt: minsAgo(1),
  },
  {
    name: 'Dharampeth WHC Corner Annex',
    slug: 'dharampeth-whc-corner-annex',
    address: 'Lane 2, Off West High Court Rd, Dharampeth, Nagpur 440010',
    area: 'Dharampeth',
    latitude: 21.1415,
    longitude: 79.0631,
    parkingType: ParkingType.COVERED_LOT,
    totalCapacity: 65,
    carCapacity: 30,
    bikeCapacity: 35,
    availableCarSpaces: 4,
    availableBikeSpaces: 8,
    supportsCar: true,
    supportsBike: true,
    isFree: false,
    carRatePerHour: 25,
    bikeRatePerHour: 10,
    openingTime: '08:00',
    closingTime: '22:30',
    operatingHours: '8:00 AM – 10:30 PM',
    parkingRules: 'Speed limit 10 km/h inside covered bay. Helmet lock provided.',
    approvalStatus: ApprovalStatus.APPROVED,
    isVerified: true,
    submittedForApprovalAt: hoursAgo(48),
    reviewedAt: hoursAgo(46),
    lastAvailabilityAt: minsAgo(4),
  },
  {
    name: 'Sadar Residency Corner Bay',
    slug: 'sadar-residency-corner-bay',
    address: 'Behind Liberty Cinema, Mount Road, Sadar, Nagpur 440001',
    area: 'Sadar',
    latitude: 21.1586,
    longitude: 79.0764,
    parkingType: ParkingType.MULTI_LEVEL,
    totalCapacity: 55,
    carCapacity: 30,
    bikeCapacity: 25,
    availableCarSpaces: 0,
    availableBikeSpaces: 6,
    supportsCar: true,
    supportsBike: true,
    isFree: false,
    carRatePerHour: 30,
    bikeRatePerHour: 15,
    openingTime: '00:00',
    closingTime: '23:59',
    operatingHours: '24 Hours Open',
    parkingRules: '24/7 CCTV surveillance. Follow marked ramp direction.',
    approvalStatus: ApprovalStatus.APPROVED,
    isVerified: true,
    submittedForApprovalAt: hoursAgo(60),
    reviewedAt: hoursAgo(58),
    lastAvailabilityAt: minsAgo(1),
  },
  {
    name: 'Ramdaspeth Hospital Side Lot',
    slug: 'ramdaspeth-hospital-side-lot',
    address: 'Central Bazar Side Lane, Ramdaspeth, Nagpur 440010',
    area: 'Ramdaspeth',
    latitude: 21.1362,
    longitude: 79.0738,
    parkingType: ParkingType.OPEN_LOT,
    totalCapacity: 90,
    carCapacity: 40,
    bikeCapacity: 50,
    availableCarSpaces: 19,
    availableBikeSpaces: 28,
    supportsCar: true,
    supportsBike: true,
    isFree: false,
    carRatePerHour: 20,
    bikeRatePerHour: 10,
    openingTime: '00:00',
    closingTime: '23:59',
    operatingHours: '24 Hours Open',
    parkingRules: 'Keep ambulance corridor unobstructed at all times.',
    approvalStatus: ApprovalStatus.APPROVED,
    isVerified: true,
    submittedForApprovalAt: hoursAgo(60),
    reviewedAt: hoursAgo(58),
    lastAvailabilityAt: minsAgo(3),
  },
  {
    name: 'Shankar Nagar Square Side Bay',
    slug: 'shankar-nagar-square-side-bay',
    address: 'North Ambazari Corner Lane, Shankar Nagar, Nagpur 440010',
    area: 'Shankar Nagar',
    latitude: 21.1338,
    longitude: 79.0574,
    parkingType: ParkingType.SIDE_STREET_BAY,
    totalCapacity: 50,
    carCapacity: 25,
    bikeCapacity: 25,
    availableCarSpaces: 11,
    availableBikeSpaces: 0,
    supportsCar: true,
    supportsBike: true,
    supportsBooking: false,
    isFree: true,
    carRatePerHour: 0,
    bikeRatePerHour: 0,
    openingTime: '07:00',
    closingTime: '22:00',
    operatingHours: '7:00 AM – 10:00 PM',
    parkingRules: 'Maximum 4-hour stay during market peak hours.',
    approvalStatus: ApprovalStatus.APPROVED,
    isVerified: true,
    submittedForApprovalAt: hoursAgo(80),
    reviewedAt: hoursAgo(78),
    lastAvailabilityAt: minsAgo(7),
  },
  {
    name: 'Ajni Square Metro Corner Lot',
    slug: 'ajni-square-metro-corner-lot',
    address: 'Near Ajni Square Metro Station, Wardha Road, Nagpur 440015',
    area: 'Wardha Road',
    latitude: 21.1235,
    longitude: 79.0728,
    parkingType: ParkingType.METRO_PARK_AND_RIDE,
    totalCapacity: 110,
    carCapacity: 50,
    bikeCapacity: 60,
    availableCarSpaces: 0,
    availableBikeSpaces: 0,
    supportsCar: true,
    supportsBike: true,
    isFree: false,
    carRatePerHour: 15,
    bikeRatePerHour: 10,
    openingTime: '06:00',
    closingTime: '23:00',
    operatingHours: '6:00 AM – 11:00 PM',
    parkingRules: 'Entry closes at 10:45 PM; exits permitted until 11:15 PM.',
    approvalStatus: ApprovalStatus.APPROVED,
    isVerified: true,
    submittedForApprovalAt: hoursAgo(80),
    reviewedAt: hoursAgo(78),
    lastAvailabilityAt: minsAgo(12),
  },
  {
    name: 'Unverified Itwari Private Plot',
    slug: 'unverified-itwari-private-plot',
    address: 'Near Shahid Chowk, Itwari, Nagpur 440002',
    area: 'Itwari',
    latitude: 21.1539,
    longitude: 79.1045,
    parkingType: ParkingType.OPEN_LOT,
    totalCapacity: 40,
    carCapacity: 20,
    bikeCapacity: 20,
    availableCarSpaces: 18,
    availableBikeSpaces: 18,
    supportsCar: true,
    supportsBike: true,
    supportsBooking: false,
    isFree: true,
    carRatePerHour: 0,
    bikeRatePerHour: 0,
    openingTime: '08:00',
    closingTime: '21:00',
    operatingHours: '8:00 AM – 9:00 PM',
    parkingRules: 'Awaiting NMC and Traffic Authority site inspection.',
    approvalStatus: ApprovalStatus.PENDING,
    isVerified: false,
    submittedForApprovalAt: hoursAgo(3),
    lastAvailabilityAt: minsAgo(1),
  },
];

async function seed() {
  console.log('[Seed] Seeding ParkSmart Nagpur users, locations, sessions, complaints & logs...');

  let driverUser = null;
  let providerUser = null;
  let adminUser = null;
  let authorityUser = null;

  for (const account of SEED_USERS) {
    const passwordHash = await bcrypt.hash(account.password, 12);

    const user = await prisma.user.upsert({
      where: { email: account.email },
      update: {
        fullName: account.fullName,
        phone: account.phone,
        passwordHash,
        role: account.role,
        isActive: true,
      },
      create: {
        fullName: account.fullName,
        email: account.email,
        phone: account.phone,
        passwordHash,
        role: account.role,
        isActive: true,
      },
    });

    if (account.role === Role.DRIVER) driverUser = user;
    if (account.role === Role.PARKING_PROVIDER) providerUser = user;
    if (account.role === Role.ADMIN) adminUser = user;
    if (account.role === Role.TRAFFIC_AUTHORITY) authorityUser = user;
  }

  let modiLocation = null;
  let dharampethLocation = null;

  for (const location of SEED_PARKING_LOCATIONS) {
    const upserted = await prisma.parkingLocation.upsert({
      where: { slug: location.slug },
      update: {
        ...location,
        providerId: providerUser?.id ?? null,
        reviewedById: location.approvalStatus === ApprovalStatus.APPROVED ? adminUser?.id ?? null : null,
      },
      create: {
        ...location,
        qrTokenSecret: crypto.randomBytes(24).toString('hex'),
        providerId: providerUser?.id ?? null,
        reviewedById: location.approvalStatus === ApprovalStatus.APPROVED ? adminUser?.id ?? null : null,
      },
    });

    if (upserted.slug === 'modi-lane-corner-sitabuldi') modiLocation = upserted;
    if (upserted.slug === 'dharampeth-whc-corner-annex') dharampethLocation = upserted;
  }

  if (modiLocation && dharampethLocation) {
    const existingBookings = await prisma.booking.count();
    if (existingBookings === 0 && driverUser) {
      const upcomingArrival = new Date(now + 60 * 60 * 1000);
      const upcomingEnd = new Date(upcomingArrival.getTime() + 120 * 60 * 1000);

      await prisma.booking.create({
        data: {
          bookingCode: 'BK-NGP-4082',
          parkingLocationId: modiLocation.id,
          driverId: driverUser.id,
          vehicleType: VehicleType.CAR,
          vehicleNumber: 'MH-31-AB-4821',
          arrivalTime: upcomingArrival,
          durationMinutes: 120,
          endTime: upcomingEnd,
          expiresAt: new Date(upcomingArrival.getTime() + 30 * 60 * 1000),
          estimatedAmount: 40,
          status: BookingStatus.CONFIRMED,
        },
      });
    }

    const existingSessions = await prisma.parkingSession.count();
    if (existingSessions === 0) {
      await prisma.parkingSession.createMany({
        data: [
          {
            parkingLocationId: modiLocation.id,
            driverId: driverUser?.id ?? null,
            driverName: 'Aarav Deshmukh',
            vehicleNumber: 'MH-31-AB-4821',
            vehicleType: VehicleType.CAR,
            bayCode: 'C-14',
            status: SessionStatus.ACTIVE,
            entryTime: minsAgo(45),
            feeAmount: 20,
          },
          {
            parkingLocationId: dharampethLocation.id,
            driverName: 'Sneha Joshi',
            vehicleNumber: 'MH-31-DX-9034',
            vehicleType: VehicleType.BIKE,
            bayCode: 'B-07',
            status: SessionStatus.ACTIVE,
            entryTime: minsAgo(25),
            feeAmount: 10,
          },
          {
            parkingLocationId: modiLocation.id,
            driverName: 'Vikram Gadkari',
            vehicleNumber: 'MH-49-F-2210',
            vehicleType: VehicleType.CAR,
            bayCode: 'C-04',
            status: SessionStatus.COMPLETED,
            entryTime: hoursAgo(5),
            exitTime: hoursAgo(3),
            durationMinutes: 120,
            feeAmount: 40,
          },
          {
            parkingLocationId: dharampethLocation.id,
            driverId: driverUser?.id ?? null,
            driverName: 'Aarav Deshmukh',
            vehicleNumber: 'MH-31-AB-4821',
            vehicleType: VehicleType.CAR,
            bayCode: 'C-11',
            status: SessionStatus.COMPLETED,
            entryTime: hoursAgo(26),
            exitTime: hoursAgo(24),
            durationMinutes: 120,
            feeAmount: 50,
          },
        ],
      });
    }

    const existingComplaints = await prisma.complaint.count();
    if (existingComplaints === 0) {
      await prisma.complaint.createMany({
        data: [
          {
            parkingLocationId: modiLocation.id,
            reportedById: driverUser?.id ?? null,
            reporterName: 'Aarav Deshmukh',
            category: ReportCategory.INCORRECT_AVAILABILITY,
            issueType: 'Incorrect availability',
            description: 'Display showed 14 open car spaces but 2 bays were blocked for maintenance.',
            status: ComplaintStatus.OPEN,
          },
          {
            parkingLocationId: dharampethLocation.id,
            reportedById: driverUser?.id ?? null,
            reporterName: 'Pranav Kulkarni',
            category: ReportCategory.BLOCKED_ENTRANCE,
            issueType: 'Blocked parking entrance',
            description: 'Corner bay entry near lane 2 was temporarily blocked by a delivery van.',
            status: ComplaintStatus.IN_REVIEW,
            adminNotes: 'Assigned to provider maintenance contact.',
          },
        ],
      });
    }

    const existingNotifications = await prisma.notification.count();
    if (existingNotifications === 0 && driverUser) {
      await prisma.notification.createMany({
        data: [
          {
            userId: driverUser.id,
            type: NotificationType.BOOKING_CONFIRMED,
            title: 'Booking Confirmed: Modi Lane Corner Parking',
            message: 'Reservation BK-NGP-4082 is confirmed for your Car (MH-31-AB-4821).',
            isRead: false,
          },
          {
            userId: driverUser.id,
            type: NotificationType.SESSION_REMINDER,
            title: 'Active Parking Session Reminder',
            message: 'Your Car has been parked at Modi Lane Corner Parking (Bay C-14) for 45 mins.',
            isRead: false,
          },
          {
            userId: driverUser.id,
            type: NotificationType.REPORT_STATUS_UPDATE,
            title: 'Report Update: Blocked parking entrance',
            message: 'Your report for Dharampeth WHC Corner Annex is currently IN_REVIEW.',
            isRead: true,
          },
          ...(providerUser
            ? [
                {
                  userId: providerUser.id,
                  type: NotificationType.PARKING_APPROVAL,
                  title: 'Parking Location Approved',
                  message: 'Modi Lane Corner Parking is verified and live on the Nagpur Smart Map.',
                  isRead: false,
                },
              ]
            : []),
        ],
      });
    }
  }

  const existingLogs = await prisma.activityLog.count();
  if (existingLogs === 0 && adminUser) {
    await prisma.activityLog.createMany({
      data: [
        {
          actorId: adminUser.id,
          actorName: adminUser.fullName,
          actorRole: Role.ADMIN,
          action: 'PARKING_APPROVED',
          targetType: 'PARKING_LOCATION',
          targetId: modiLocation?.id ?? null,
          details: 'Approved Modi Lane Corner Parking after Sitabuldi site verification.',
        },
        {
          actorId: providerUser?.id ?? null,
          actorName: providerUser?.fullName ?? 'Sitabuldi Hub Solutions',
          actorRole: Role.PARKING_PROVIDER,
          action: 'PARKING_SUBMITTED',
          targetType: 'PARKING_LOCATION',
          details: 'Submitted Unverified Itwari Private Plot for administrator approval.',
        },
      ],
    });
  }

  const daysAgo = (d) => new Date(now - d * 24 * 60 * 60 * 1000);

  if (modiLocation && dharampethLocation) {
    const existingHistory = await prisma.availabilityHistory.count();
    if (existingHistory === 0) {
      await prisma.availabilityHistory.createMany({
        data: [
          {
            parkingLocationId: modiLocation.id,
            availableCarSpaces: 22,
            availableBikeSpaces: 34,
            occupiedSpaces: 24,
            totalCapacity: 80,
            source: AvailabilitySource.PROVIDER_MANUAL,
            actorId: providerUser?.id ?? null,
            note: 'Morning baseline snapshot',
            recordedAt: daysAgo(6),
          },
          {
            parkingLocationId: modiLocation.id,
            availableCarSpaces: 18,
            availableBikeSpaces: 30,
            occupiedSpaces: 32,
            totalCapacity: 80,
            source: AvailabilitySource.QR_SCAN,
            actorId: driverUser?.id ?? null,
            note: 'Midday QR gate activity',
            recordedAt: daysAgo(4),
          },
          {
            parkingLocationId: modiLocation.id,
            availableCarSpaces: 12,
            availableBikeSpaces: 22,
            occupiedSpaces: 46,
            totalCapacity: 80,
            source: AvailabilitySource.QR_SCAN,
            actorId: driverUser?.id ?? null,
            note: 'Evening market rush',
            recordedAt: daysAgo(2),
          },
          {
            parkingLocationId: dharampethLocation.id,
            availableCarSpaces: 10,
            availableBikeSpaces: 16,
            occupiedSpaces: 39,
            totalCapacity: 65,
            source: AvailabilitySource.BOOKING_SYSTEM,
            actorId: providerUser?.id ?? null,
            note: 'Dharampeth evening shift',
            recordedAt: daysAgo(1),
          },
          {
            parkingLocationId: modiLocation.id,
            availableCarSpaces: 14,
            availableBikeSpaces: 26,
            occupiedSpaces: 40,
            totalCapacity: 80,
            source: AvailabilitySource.QR_SCAN,
            actorId: driverUser?.id ?? null,
            note: 'Current active day snapshot',
            recordedAt: hoursAgo(2),
          },
        ],
      });
    }
  }

  const existingObservations = await prisma.mainRoadObservation.count();
  if (existingObservations === 0) {
    await prisma.mainRoadObservation.createMany({
      data: [
        {
          corridorName: 'Sitabuldi Main Road (Variety Sq – Jhansi Rani Sq)',
          area: 'Sitabuldi',
          latitude: 21.1458,
          longitude: 79.0882,
          observedParkedCount: 44,
          congestionLevel: 'HIGH',
          pilotPhase: PilotPhase.BEFORE_PILOT,
          isSimulated: false,
          notes: 'Pre-pilot manual count during 6–8 PM market rush.',
          observedAt: daysAgo(20),
          recordedById: authorityUser?.id ?? null,
        },
        {
          corridorName: 'West High Court Road (Dharampeth)',
          area: 'Dharampeth',
          latitude: 21.1419,
          longitude: 79.0645,
          observedParkedCount: 31,
          congestionLevel: 'HIGH',
          pilotPhase: PilotPhase.BEFORE_PILOT,
          isSimulated: false,
          notes: 'Pre-pilot field survey outside retail stretch.',
          observedAt: daysAgo(18),
          recordedById: authorityUser?.id ?? null,
        },
        {
          corridorName: 'Mount Road Corridor (Sadar)',
          area: 'Sadar',
          latitude: 21.1582,
          longitude: 79.0772,
          observedParkedCount: 28,
          congestionLevel: 'MODERATE',
          pilotPhase: PilotPhase.BEFORE_PILOT,
          isSimulated: false,
          notes: 'Pre-pilot kerbside survey.',
          observedAt: daysAgo(16),
          recordedById: authorityUser?.id ?? null,
        },
        {
          corridorName: 'Sitabuldi Main Road (Variety Sq – Jhansi Rani Sq)',
          area: 'Sitabuldi',
          latitude: 21.1458,
          longitude: 79.0882,
          observedParkedCount: 21,
          congestionLevel: 'MODERATE',
          pilotPhase: PilotPhase.AFTER_PILOT,
          isSimulated: false,
          notes: 'Post-pilot field observation after Modi Lane corner bay signage.',
          observedAt: daysAgo(3),
          recordedById: authorityUser?.id ?? null,
        },
        {
          corridorName: 'West High Court Road (Dharampeth)',
          area: 'Dharampeth',
          latitude: 21.1419,
          longitude: 79.0645,
          observedParkedCount: 16,
          congestionLevel: 'LOW',
          pilotPhase: PilotPhase.AFTER_PILOT,
          isSimulated: false,
          notes: 'Post-pilot survey showing partial shift to WHC Corner Annex.',
          observedAt: daysAgo(2),
          recordedById: authorityUser?.id ?? null,
        },
        {
          corridorName: 'Central Bazar Road (Ramdaspeth)',
          area: 'Ramdaspeth',
          latitude: 21.1368,
          longitude: 79.0745,
          observedParkedCount: 14,
          congestionLevel: 'LOW',
          pilotPhase: PilotPhase.AFTER_PILOT,
          isSimulated: false,
          notes: 'Field check near hospital side lane.',
          observedAt: daysAgo(1),
          recordedById: authorityUser?.id ?? null,
        },
      ],
    });
  }

  console.log('[Seed] Seeding completed successfully.');
}

seed()
  .catch((error) => {
    console.error('[Seed] Failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
