/**
 * @file positionRoutes.js
 * @description Express router for GPS position and geospatial search endpoints.
 */

const express = require('express');
const router = express.Router();
const controller = require('../controllers/positionController');
const { authenticate } = require('../middleware/authMiddleware');

// All position routes require authentication
router.use(authenticate);

/**
 * @route GET /api/positions/latest
 * @desc  Get latest position of all active vehicles (for real-time map)
 * @access Private
 */
router.get('/latest', controller.getLatest);

/**
 * @route GET /api/positions/search/radius
 * @desc  Find vehicles within radius (PostGIS ST_DWithin)
 * @query lat, lng, radius (km)
 * @access Private
 */
router.get('/search/radius', controller.searchRadius);

/**
 * @route GET /api/positions/search/nearest
 * @desc  Find the nearest active vehicle (PostGIS KNN)
 * @query lat, lng
 * @access Private
 */
router.get('/search/nearest', controller.searchNearest);

/**
 * @route GET /api/positions/vehicle/:vehicleId/history
 * @desc  Get GPS trajectory history for a vehicle
 * @query startDate, endDate, limit
 * @access Private
 */
router.get('/vehicle/:vehicleId/history', controller.getHistory);

/**
 * @route GET /api/positions/vehicle/:vehicleId/stats
 * @desc  Get trip statistics for a vehicle
 * @query startDate, endDate
 * @access Private
 */
router.get('/vehicle/:vehicleId/stats', controller.getStats);

/**
 * @route POST /api/positions
 * @desc  Record a new GPS position for a vehicle
 * @body  { vehicle_id, latitude, longitude, speed, heading, altitude, accuracy }
 * @access Private
 */
router.post('/', controller.recordPosition);

module.exports = router;
