/**
 * @file authRoutes.js
 * @description Express router for authentication endpoints.
 */

const express = require('express');
const router = express.Router();
const controller = require('../controllers/authController');
const { authenticate } = require('../middleware/authMiddleware');

/**
 * @route POST /api/auth/login
 * @desc  Authenticate user, return JWT token
 * @access Public
 */
router.post('/login', controller.login);

/**
 * @route POST /api/auth/register
 * @desc  Register a new user
 * @access Public
 */
router.post('/register', controller.register);

/**
 * @route GET /api/auth/me
 * @desc  Return current user info
 * @access Private
 */
router.get('/me', authenticate, controller.getMe);

module.exports = router;
