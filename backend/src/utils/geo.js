const EARTH_RADIUS_KM = 6371;

const toRadians = (degrees) => (degrees * Math.PI) / 180;

export function calculateHaversineDistanceKm(lat1, lng1, lat2, lng2) {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

export function formatStraightLineDistance(distanceKm) {
  const meters = Math.round(distanceKm * 1000);
  if (meters < 1000) {
    return {
      meters,
      kilometers: Number(distanceKm.toFixed(2)),
      label: `${meters} m straight-line`,
    };
  }
  return {
    meters,
    kilometers: Number(distanceKm.toFixed(2)),
    label: `${distanceKm.toFixed(2)} km straight-line`,
  };
}

export function isValidCoordinatePair(lat, lng) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}
