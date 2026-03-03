/**
 * @file vehicleService.js
 * @description Business logic for vehicle CRUD operations.
 */

const db = require('../config/database');

/**
 * Get all vehicles with their latest position.
 * @returns {Promise<Array>} list of vehicles
 */
async function getAllVehicles() {
    const result = await db.query(
        `SELECT 
        v.id, v.name, v.license_plate, v.type, v.status, 
        v.driver_name, v.description, v.created_at, v.updated_at,
        lp.latitude, lp.longitude, lp.speed, lp.heading, lp.recorded_at AS last_seen
     FROM vehicles v
     LEFT JOIN latest_positions lp ON lp.vehicle_id = v.id
     ORDER BY v.created_at DESC`
    );
    return result.rows;
}

/**
 * Get a single vehicle by ID with its latest position.
 * @param {number} id - Vehicle ID
 * @returns {Promise<object|null>}
 */
async function getVehicleById(id) {
    const result = await db.query(
        `SELECT 
        v.id, v.name, v.license_plate, v.type, v.status,
        v.driver_name, v.description, v.created_at, v.updated_at,
        lp.latitude, lp.longitude, lp.speed, lp.heading, lp.recorded_at AS last_seen
     FROM vehicles v
     LEFT JOIN latest_positions lp ON lp.vehicle_id = v.id
     WHERE v.id = $1`,
        [id]
    );
    return result.rows[0] || null;
}

/**
 * Create a new vehicle.
 * @param {object} data - Vehicle data
 * @returns {Promise<object>} created vehicle
 */
async function createVehicle(data) {
    const { name, license_plate, type, status, driver_name, description } = data;

    const result = await db.query(
        `INSERT INTO vehicles (name, license_plate, type, status, driver_name, description)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
        [name, license_plate, type || 'car', status || 'active', driver_name, description]
    );
    return result.rows[0];
}

/**
 * Update an existing vehicle.
 * @param {number} id - Vehicle ID
 * @param {object} data - Fields to update
 * @returns {Promise<object|null>} updated vehicle or null if not found
 */
async function updateVehicle(id, data) {
    const { name, license_plate, type, status, driver_name, description } = data;

    const result = await db.query(
        `UPDATE vehicles
     SET name          = COALESCE($1, name),
         license_plate = COALESCE($2, license_plate),
         type          = COALESCE($3, type),
         status        = COALESCE($4, status),
         driver_name   = COALESCE($5, driver_name),
         description   = COALESCE($6, description),
         updated_at    = NOW()
     WHERE id = $7
     RETURNING *`,
        [name, license_plate, type, status, driver_name, description, id]
    );
    return result.rows[0] || null;
}

/**
 * Delete a vehicle (and all related positions via CASCADE).
 * @param {number} id - Vehicle ID
 * @returns {Promise<boolean>} true if deleted, false if not found
 */
async function deleteVehicle(id) {
    const result = await db.query(
        'DELETE FROM vehicles WHERE id = $1 RETURNING id',
        [id]
    );
    return result.rows.length > 0;
}

module.exports = { getAllVehicles, getVehicleById, createVehicle, updateVehicle, deleteVehicle };
