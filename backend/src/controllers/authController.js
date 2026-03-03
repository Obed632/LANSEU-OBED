/**
 * @file authController.js
 * @description HTTP request handlers for authentication endpoints.
 *              Delegates business logic to authService.
 */

const authService = require('../services/authService');

/**
 * POST /api/auth/login
 * Authenticate user and return JWT token.
 */
async function login(req, res) {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ error: 'Nom d\'utilisateur et mot de passe requis' });
        }

        const result = await authService.login(username, password);
        res.json({
            message: 'Connexion réussie',
            ...result
        });
    } catch (err) {
        console.error('[authController.login]', err);
        let errorMsg = err.message || 'Échec de l\'authentification';
        if (err.code === 'ECONNREFUSED') {
            errorMsg = 'Impossible de contacter la base de données. Vérifiez si PostgreSQL est lancé.';
        }
        res.status(401).json({ error: errorMsg });
    }
}

/**
 * POST /api/auth/register
 * Create a new user account.
 */
async function register(req, res) {
    try {
        const { username, email, password, role } = req.body;

        if (!username || !email || !password) {
            return res.status(400).json({ error: 'Tous les champs sont requis' });
        }

        const user = await authService.register(username, email, password, role);
        res.status(201).json({
            message: 'Inscription réussie',
            user
        });
    } catch (err) {
        console.error('[authController.register]', err.message);
        res.status(400).json({ error: err.message });
    }
}

/**
 * GET /api/auth/me
 * Return the current authenticated user's info.
 */
async function getMe(req, res) {
    res.json({ user: req.user });
}

module.exports = { login, register, getMe };
