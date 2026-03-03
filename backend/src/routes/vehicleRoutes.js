/**
 * @file vehicleRoutes.js
 * @description Express router for vehicle CRUD endpoints.
 *              All routes require authentication.
 */

const express = require('express');
const router = express.Router();
const controller = require('../controllers/vehicleController');
const { authenticate } = require('../middleware/authMiddleware');

// All vehicle routes require authentication
router.use(authenticate);

/**
 * @route GET /api/vehicles
 * @desc  Get all vehicles with their latest GPS position
 * @access Private
 */
router.get('/', controller.getAll);

/**
 * @route GET /api/vehicles/:id
 * @desc  Get a single vehicle by ID
 * @access Private
 */
router.get('/:id', controller.getOne);

/**
 * @route POST /api/vehicles
 * @desc  Create a new vehicle
 * @access Private
 */
router.post('/', controller.create);

/**
 * @route PUT /api/vehicles/:id
 * @desc  Update an existing vehicle
 * @access Private
 */
router.put('/:id', controller.update);

/**
 * @route DELETE /api/vehicles/:id
 * @desc  Delete a vehicle and all its GPS history
 * @access Private
 */
router.delete('/:id', controller.remove);

module.exports = router;
