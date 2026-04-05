/**
 * Calculates the Haversine distance between two sets of coordinates.
 * @param {number} lat1 
 * @param {number} lon1 
 * @param {number} lat2 
 * @param {number} lon2 
 * @returns {number} Distance in kilometers
 */
export function getHaversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Radius of the Earth in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Calculates ETA in minutes.
 * @param {number} distanceKm 
 * @param {number} speedKmh 
 * @returns {number} ETA in minutes
 */
export function calculateETA(distanceKm, speedKmh) {
  if (speedKmh <= 0) return Infinity; // Prevent division by zero
  return (distanceKm / speedKmh) * 60;
}

/**
 * Formats coordinates for display.
 * @param {number} lat 
 * @param {number} lon 
 * @returns {string} Formatted lat/lng
 */
export function formatCoords(lat, lon) {
  return `${lat.toFixed(6)}, ${lon.toFixed(6)}`;
}
