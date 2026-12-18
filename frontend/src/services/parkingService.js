import apiClient from './apiClient.js';

export async function fetchNearbyParking(params = {}) {
  const response = await apiClient.get('/parking/nearby', { params });
  return response.data?.data;
}

export async function fetchApprovedParking(params = {}) {
  const response = await apiClient.get('/parking/approved', { params });
  return response.data?.data;
}

export async function fetchRecommendedParking(params = {}) {
  const response = await apiClient.get('/parking/recommended', { params });
  return response.data?.data;
}

export async function fetchParkingDetails(id, params = {}) {
  const response = await apiClient.get(`/parking/${id}`, { params });
  return response.data?.data?.location;
}

export function buildNavigationLinks(destinationLat, destinationLng, userPosition = null) {
  const dest = `${destinationLat},${destinationLng}`;
  const originParam = userPosition
    ? `&origin=${userPosition.latitude},${userPosition.longitude}`
    : '';

  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${dest}${originParam}&travelmode=driving`;

  const osmUrl = userPosition
    ? `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${userPosition.latitude},${userPosition.longitude};${dest}`
    : `https://www.openstreetmap.org/?mlat=${destinationLat}&mlon=${destinationLng}#map=17/${destinationLat}/${destinationLng}`;

  return { googleMapsUrl, osmUrl };
}
