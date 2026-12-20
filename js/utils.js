/**
 * Utility helpers for Open Study Spaces.
 * Kept framework-free so both the browser app and Node.js unit tests can import it directly.
 */

const EARTH_RADIUS_KM = 6371;

/**
 * Convert degrees to radians.
 * @param {number} deg
 * @returns {number}
 */
function toRad(deg) {
  return (deg * Math.PI) / 180;
}

/**
 * Calculate great-circle distance between two lat/lng points using the Haversine formula.
 * @param {number} lat1
 * @param {number} lng1
 * @param {number} lat2
 * @param {number} lng2
 * @returns {number} Distance in kilometers
 */
export function calculateDistanceKm(lat1, lng1, lat2, lng2) {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 100) / 100;
}

/**
 * Filter study spaces by search query, district, and amenity toggles.
 * @param {Array<Object>} spaces
 * @param {Object} filters
 * @param {string} [filters.query]
 * @param {string} [filters.district]
 * @param {boolean} [filters.wifi]
 * @param {boolean} [filters.outlets]
 * @param {boolean} [filters.open24h]
 * @param {boolean} [filters.quietZone]
 * @param {boolean} [filters.favoritesOnly]
 * @param {Set<string>} [filters.favoriteIds]
 * @returns {Array<Object>}
 */
export function filterSpaces(spaces, filters = {}) {
  const query = (filters.query || "").trim().toLowerCase();
  const district = filters.district || "all";
  const favoriteIds = filters.favoriteIds || new Set();

  return spaces.filter((space) => {
    if (district !== "all" && space.district !== district) return false;
    if (filters.wifi && !space.wifi) return false;
    if (filters.outlets && !space.outlets) return false;
    if (filters.open24h && !space.open24h) return false;
    if (filters.quietZone && !space.quietZone) return false;
    if (filters.favoritesOnly && !favoriteIds.has(space.id)) return false;

    if (query) {
      const searchable = [
        space.name,
        space.district,
        space.city,
        space.type,
        space.address,
        space.notes,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      if (!searchable.includes(query)) return false;
    }

    return true;
  });
}

/**
 * Validate a study space record for schema compliance (used by CI tests).
 * @param {Object} space
 * @returns {string[]} Array of validation error messages (empty if valid)
 */
export function validateSpace(space) {
  const errors = [];
  const requiredStrings = ["id", "name", "city", "district", "type", "address", "hours"];

  for (const field of requiredStrings) {
    if (typeof space[field] !== "string" || space[field].trim().length === 0) {
      errors.push(`Missing or invalid string field: "${field}"`);
    }
  }

  if (typeof space.lat !== "number" || space.lat < -90 || space.lat > 90) {
    errors.push(`Invalid latitude for "${space.id || "unknown"}"`);
  }
  if (typeof space.lng !== "number" || space.lng < -180 || space.lng > 180) {
    errors.push(`Invalid longitude for "${space.id || "unknown"}"`);
  }

  const requiredBooleans = ["open24h", "wifi", "outlets", "quietZone", "freeEntry"];
  for (const field of requiredBooleans) {
    if (typeof space[field] !== "boolean") {
      errors.push(`Field "${field}" must be boolean for "${space.id || "unknown"}"`);
    }
  }

  return errors;
}
