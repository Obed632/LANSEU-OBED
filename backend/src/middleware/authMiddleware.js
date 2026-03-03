/**
 * @file authMiddleware.js
 * @description JWT authentication middleware.
 *              Protects routes by validating Bearer tokens.
 */

const authService = require('../services/authService');

/**
 * Middleware that verifies the JWT token from Authorization header.
 * Sets req.user with the decoded payload if valid.
 * @param {Request}  req
 * @param {Response} res
 * @param {Function} next
 */
function authenticate(req, res, next) {
    const authHeader = req.headers['authorization'];

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Token d\'authentification manquant' });
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = authService.verifyToken(token);
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(401).json({ error: 'Token invalide ou expiré' });
    }
}

/**
 * Middleware that checks if the authenticated user has ADMIN role.
 * Must be used AFTER authenticate middleware.
 */
function requireAdmin(req, res, next) {
    if (!req.user || req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Accès réservé aux administrateurs' });
    }
    next();
}

module.exports = { authenticate, requireAdmin };
