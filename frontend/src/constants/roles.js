export const ROLES = Object.freeze({
  DRIVER: 'DRIVER',
  PARKING_PROVIDER: 'PARKING_PROVIDER',
  ADMIN: 'ADMIN',
  TRAFFIC_AUTHORITY: 'TRAFFIC_AUTHORITY',
});

export const ROLE_LABELS = Object.freeze({
  [ROLES.DRIVER]: 'Driver',
  [ROLES.PARKING_PROVIDER]: 'Parking Provider',
  [ROLES.ADMIN]: 'Admin',
  [ROLES.TRAFFIC_AUTHORITY]: 'Traffic Authority',
});

export const ROLE_DASHBOARD_PATHS = Object.freeze({
  [ROLES.DRIVER]: '/dashboard/driver',
  [ROLES.PARKING_PROVIDER]: '/dashboard/provider',
  [ROLES.ADMIN]: '/dashboard/admin',
  [ROLES.TRAFFIC_AUTHORITY]: '/dashboard/authority',
});

export function getDashboardPathByRole(role) {
  return ROLE_DASHBOARD_PATHS[role] || '/';
}
