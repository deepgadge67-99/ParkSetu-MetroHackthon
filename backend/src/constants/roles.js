export const ROLES = Object.freeze({
  DRIVER: 'DRIVER',
  PARKING_PROVIDER: 'PARKING_PROVIDER',
  ADMIN: 'ADMIN',
  TRAFFIC_AUTHORITY: 'TRAFFIC_AUTHORITY',
});

export const ALL_ROLES = Object.freeze(Object.values(ROLES));

export const ROLE_LABELS = Object.freeze({
  [ROLES.DRIVER]: 'Driver',
  [ROLES.PARKING_PROVIDER]: 'Parking Provider',
  [ROLES.ADMIN]: 'Admin',
  [ROLES.TRAFFIC_AUTHORITY]: 'Traffic Authority',
});
