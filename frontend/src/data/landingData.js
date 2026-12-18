export const NAGPUR_PARKING_ZONES = [
  {
    id: 'sitabuldi-corner',
    name: 'Sitabuldi Modi Lane Smart Bay',
    area: 'Sitabuldi',
    corridor: 'Off Main Road • 90m from Variety Square',
    availableSlots: 28,
    totalSlots: 60,
    pricePerHour: 20,
    vehicleTypes: ['2-Wheeler', '4-Wheeler'],
    walkingTime: '2 min walk',
    evReady: false,
    tag: 'High Demand',
  },
  {
    id: 'dharampeth-lane',
    name: 'Dharampeth West High Court Annex',
    area: 'Dharampeth',
    corridor: 'Corner Lane 2 • 120m off WHC Road',
    availableSlots: 42,
    totalSlots: 75,
    pricePerHour: 25,
    vehicleTypes: ['2-Wheeler', '4-Wheeler', 'EV'],
    walkingTime: '2 min walk',
    evReady: true,
    tag: 'EV Charging',
  },
  {
    id: 'sadar-residency',
    name: 'Sadar Mount Road Corner Hub',
    area: 'Sadar',
    corridor: 'Behind Liberty Square • 110m off Main Rd',
    availableSlots: 19,
    totalSlots: 48,
    pricePerHour: 30,
    vehicleTypes: ['4-Wheeler', 'EV'],
    walkingTime: '3 min walk',
    evReady: true,
    tag: 'Covered Lot',
  },
  {
    id: 'civil-lines-metro',
    name: 'Civil Lines Zero Mile Park & Ride',
    area: 'Civil Lines',
    corridor: 'Adjacent to Zero Mile Freedom Park',
    availableSlots: 64,
    totalSlots: 110,
    pricePerHour: 15,
    vehicleTypes: ['2-Wheeler', '4-Wheeler', 'EV'],
    walkingTime: '1 min walk',
    evReady: true,
    tag: 'Metro Linked',
  },
  {
    id: 'wardha-rd-hub',
    name: 'Ramdaspeth Central Bazar Side Lot',
    area: 'Wardha Road',
    corridor: '140m off Wardha Road • Quiet Access',
    availableSlots: 31,
    totalSlots: 55,
    pricePerHour: 20,
    vehicleTypes: ['2-Wheeler', '4-Wheeler'],
    walkingTime: '3 min walk',
    evReady: false,
    tag: 'Quick Exit',
  },
  {
    id: 'itwari-bazar',
    name: 'Itwari Grain Market Corner Deck',
    area: 'Itwari',
    corridor: '160m off Central Avenue',
    availableSlots: 0,
    totalSlots: 40,
    pricePerHour: 15,
    vehicleTypes: ['2-Wheeler', '4-Wheeler'],
    walkingTime: '3 min walk',
    evReady: false,
    tag: 'Full Now',
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Enter Your Nagpur Destination',
    description:
      'Search bustling corridors like Sitabuldi, Dharampeth, Sadar, or Wardha Road before you leave or while approaching.',
    iconName: 'Search',
  },
  {
    step: '02',
    title: 'Discover Corner Bays Off Main Roads',
    description:
      'Skip chaotic kerbside hunting. View verified side-street lots, multi-level decks, and metro park-and-ride bays within a 2-minute walk.',
    iconName: 'Compass',
  },
  {
    step: '03',
    title: 'Check Live Capacity & Vehicle Fit',
    description:
      'Inspect real-time bay counts, hourly rates in INR, and dedicated filters for two-wheelers, four-wheelers, and EV chargers.',
    iconName: 'SlidersHorizontal',
  },
  {
    step: '04',
    title: 'Navigate & Park Seamlessly',
    description:
      'Follow turn-by-turn guidance straight to the corner entry gate, scan your pass, and walk stress-free to your destination.',
    iconName: 'CheckCircle2',
  },
];

export const KEY_FEATURES = [
  {
    title: 'Live Bay Occupancy Tracking',
    description:
      'See exact open slot counts across Nagpur hubs so you never drive into a full lot during evening market hours.',
    iconName: 'Radio',
    badge: 'Real-Time',
  },
  {
    title: 'Around-the-Corner Discovery',
    description:
      'Surfaces organized off-street parking just 80–200 meters off main arterial roads, keeping main carriageways flowing.',
    iconName: 'CornerUpRight',
    badge: 'Smart Routing',
  },
  {
    title: 'Multi-Vehicle & EV Support',
    description:
      'Dedicated slot allocation for two-wheelers, SUVs/sedans, and EV charging bays across commercial and metro zones.',
    iconName: 'Zap',
    badge: 'EV Ready',
  },
  {
    title: 'Transparent Hourly Pricing',
    description:
      'Clear per-hour tariffs upfront with zero surprise surcharges, standardized across partner lots and municipal bays.',
    iconName: 'IndianRupee',
    badge: 'Fair Rates',
  },
  {
    title: 'Digital Pass & Quick Gate Entry',
    description:
      'Fast QR-assisted check-in and exit logging designed to eliminate paper slips and entry-gate queues.',
    iconName: 'QrCode',
    badge: 'Contactless',
  },
  {
    title: 'Metro Park-and-Ride Sync',
    description:
      'Pair corner parking near Zero Mile, Sitabuldi, and Subhash Nagar stations with last-mile Nagpur Metro commutes.',
    iconName: 'TrainFront',
    badge: 'Transit Ready',
  },
];

export const COMMUTER_BENEFITS = [
  'Save 10–15 minutes per trip by avoiding repeated circling in Sitabuldi and Dharampeth.',
  'Protect your vehicle from main-road scrapes, towing zones, and unorganized kerbside parking.',
  'Compare distance, walking time, shade/cover, and EV charging before choosing a bay.',
  'Predictable digital receipts and transparent hourly rates.',
];

export const CITY_BENEFITS = [
  'Reclaim up to 35% of blocked kerbside lane width on Nagpur’s high-density commercial roads.',
  'Higher utilization of underused corner lots, institutional grounds, and multi-level decks.',
  'Real-time occupancy analytics to guide municipal traffic planning and dynamic signage.',
  'Lower idling emissions and smoother bus, auto, and emergency-vehicle movement.',
];

export const PARKING_STATS = [
  {
    value: '24+',
    label: 'Nagpur Micro-Zones',
    detail: 'Covering Sitabuldi, Dharampeth, Sadar, Civil Lines & MIHAN',
  },
  {
    value: '1,850+',
    label: 'Mapped Corner Bays',
    detail: 'Verified 2-wheeler, 4-wheeler & EV-ready off-street slots',
  },
  {
    value: '12 min',
    label: 'Avg. Search Time Saved',
    detail: 'Compared to unguided kerbside cruising during peak hours',
  },
  {
    value: '38%',
    label: 'Main-Road Relief Target',
    detail: 'Reduction in double-parked carriageway bottlenecks',
  },
];

export const ZONE_UTILIZATION_PREVIEW = [
  { zone: 'Sitabuldi', occupancy: 82, status: 'Busy' },
  { zone: 'Dharampeth', occupancy: 64, status: 'Available' },
  { zone: 'Sadar', occupancy: 71, status: 'Moderate' },
  { zone: 'Civil Lines', occupancy: 42, status: 'Ample Space' },
];
