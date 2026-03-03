/**
 * @file positionService.js
 * @description Business logic for GPS positions, trajectory history,
 *              and geospatial queries using PostGIS.
 */

const db = require('../config/database');

/**
 * Record a new GPS position for a vehicle.
 * Uses ST_SetSRID + ST_MakePoint to create a PostGIS geometry.
 * @param {number} vehicleId
 * @param {number} latitude
 * @param {number} longitude
 * @param {object} extras - { speed, heading, altitude, accuracy }
 * @returns {Promise<object>} created position record
 */
async function recordPosition(vehicleId, latitude, longitude, extras = {}) {
    const { speed, heading, altitude, accuracy } = extras;

    const result = await db.query(
        `INSERT INTO positions (vehicle_id, location, speed, heading, altitude, accuracy)
     VALUES ($1, ST_SetSRID(ST_MakePoint($2, $3), 4326), $4, $5, $6, $7)
     RETURNING 
       id, vehicle_id, 
       ST_X(location) AS longitude,
       ST_Y(location) AS latitude,
       speed, heading, altitude, accuracy, recorded_at`,
        [vehicleId, longitude, latitude, speed, heading, altitude, accuracy]
    );
    return result.rows[0];
}

/**
 * Get trajectory history for a vehicle (for polyline rendering).
 * Returns ordered list of positions within an optional time range.
 * @param {number} vehicleId
 * @param {object} options - { startDate, endDate, limit }
 * @returns {Promise<Array>} list of positions
 */
async function getVehicleHistory(vehicleId, options = {}) {
    const { startDate, endDate, limit = 500 } = options;

    let sql = `
    SELECT 
      id,
      vehicle_id,
      ST_X(location) AS longitude,
      ST_Y(location) AS latitude,
      speed,
      heading,
      altitude,
      recorded_at
    FROM positions
    WHERE vehicle_id = $1
  `;
    const params = [vehicleId];

    if (startDate) {
        params.push(startDate);
        sql += ` AND recorded_at >= $${params.length}`;
    }
    if (endDate) {
        params.push(endDate);
        sql += ` AND recorded_at <= $${params.length}`;
    }

    sql += ` ORDER BY recorded_at ASC LIMIT $${params.length + 1}`;
    params.push(limit);

    const result = await db.query(sql, params);
    return result.rows;
}

/**
 * Find all vehicles within a given radius of a point.
 * Uses PostGIS ST_DWithin for efficient spatial radius search.
 * ST_DWithin on geography type uses meters as unit.
 * @param {number} latitude   - Center latitude
 * @param {number} longitude  - Center longitude
 * @param {number} radiusKm   - Search radius in kilometers
 * @returns {Promise<Array>}  vehicles within radius, ordered by distance
 */
async function findVehiclesInRadius(latitude, longitude, radiusKm) {
    const radiusMeters = radiusKm * 1000;

    const result = await db.query(
        `SELECT 
        lp.vehicle_id,
        lp.vehicle_name,
        lp.license_plate,
        lp.vehicle_type,
        lp.vehicle_status,
        lp.driver_name,
        lp.latitude,
        lp.longitude,
        lp.speed,
        lp.recorded_at,
        -- Distance in kilometers
        ROUND(
          (ST_Distance(
            ST_SetSRID(ST_MakePoint(lp.longitude, lp.latitude), 4326)::geography,
            ST_SetSRID(ST_MakePoint($2, $1), 4326)::geography
          ) / 1000)::numeric,
          2
        ) AS distance_km
     FROM latest_positions lp
     WHERE ST_DWithin(
       ST_SetSRID(ST_MakePoint(lp.longitude, lp.latitude), 4326)::geography,
       ST_SetSRID(ST_MakePoint($2, $1), 4326)::geography,
       $3
     )
     ORDER BY distance_km ASC`,
        [latitude, longitude, radiusMeters]
    );
    return result.rows;
}

/**
 * Find the nearest vehicle to a given point.
 * Uses PostGIS ST_Distance with KNN (K-Nearest Neighbor) ordering.
 * @param {number} latitude
 * @param {number} longitude
 * @returns {Promise<object|null>} nearest vehicle or null
 */
async function findNearestVehicle(latitude, longitude) {
    const result = await db.query(
        `SELECT 
        lp.vehicle_id,
        lp.vehicle_name,
        lp.license_plate,
        lp.vehicle_type,
        lp.vehicle_status,
        lp.driver_name,
        lp.latitude,
        lp.longitude,
        lp.speed,
        lp.recorded_at,
        ROUND(
          (ST_Distance(
            ST_SetSRID(ST_MakePoint(lp.longitude, lp.latitude), 4326)::geography,
            ST_SetSRID(ST_MakePoint($2, $1), 4326)::geography
          ) / 1000)::numeric,
          2
        ) AS distance_km
     FROM latest_positions lp
     WHERE lp.vehicle_status = 'active'
     ORDER BY 
       ST_SetSRID(ST_MakePoint(lp.longitude, lp.latitude), 4326)::geography <->
       ST_SetSRID(ST_MakePoint($2, $1), 4326)::geography
     LIMIT 1`,
        [latitude, longitude]
    );
    return result.rows[0] || null;
}

/**
 * Get the latest position of all active vehicles.
 * Used for real-time map display.
 * @returns {Promise<Array>}
 */
async function getAllLatestPositions() {
    const result = await db.query(
        `SELECT * FROM latest_positions WHERE vehicle_status != 'inactive' ORDER BY vehicle_name`
    );
    return result.rows;
}

/**
 * Get position statistics for a vehicle over a time period.
 * @param {number} vehicleId
 * @param {string} startDate
 * @param {string} endDate
 * @returns {Promise<object>} stats object
 */
async function getPositionStats(vehicleId, startDate, endDate) {
    const result = await db.query(
        `SELECT
        COUNT(*)           AS total_points,
        AVG(speed)         AS avg_speed,
        MAX(speed)         AS max_speed,
        MIN(recorded_at)   AS trip_start,
        MAX(recorded_at)   AS trip_end,
        -- Total distance using ST_Length on the trajectory line
        ROUND(
          (ST_Length(
            ST_MakeLine(
              ST_SetSRID(ST_MakePoint(ST_X(location), ST_Y(location)), 4326)
              ORDER BY recorded_at
            )::geography
          ) / 1000)::numeric,
          2
        ) AS total_distance_km
     FROM positions
     WHERE vehicle_id = $1
       AND recorded_at BETWEEN $2 AND $3`,
        [vehicleId, startDate, endDate]
    );
    return result.rows[0];
}

module.exports = {
    recordPosition,
    getVehicleHistory,
    findVehiclesInRadius,
    findNearestVehicle,
    getAllLatestPositions,
    getPositionStats
};
