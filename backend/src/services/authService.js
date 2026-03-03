/**
 * @file authService.js
 * @description Business logic for authentication: login, token generation/verification.
 */

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');

const JWT_SECRET = process.env.JWT_SECRET || 'fleet_secret';
const JWT_EXPIRES = process.env.JWT_EXPIRES || '24h';

/**
 * Authenticate a user with username + password.
 * @param {string} username
 * @param {string} password - plain text password
 * @returns {Promise<{token: string, user: object}>}
 * @throws {Error} if credentials are invalid
 */
async function login(username, password) {
    // Fetch user from database
    const result = await db.query(
        'SELECT id, username, email, password, role FROM users WHERE username = $1',
        [username]
    );

    if (result.rows.length === 0) {
        throw new Error('Identifiants invalides');
    }

    const user = result.rows[0];

    // Verify password against bcrypt hash
    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
        throw new Error('Identifiants invalides');
    }

    // Generate JWT token
    const token = jwt.sign(
        { id: user.id, username: user.username, role: user.role },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES }
    );

    // Return token + user info (excluding password)
    const { password: _, ...userWithoutPassword } = user;
    return { token, user: userWithoutPassword };
}

/**
 * Register a new user.
 * @param {string} username
 * @param {string} email
 * @param {string} password - plain text password (will be hashed)
 * @param {string} role
 * @returns {Promise<object>} created user (without password)
 */
async function register(username, email, password, role = 'operator') {
    // Check for duplicate username or email
    const existing = await db.query(
        'SELECT id FROM users WHERE username = $1 OR email = $2',
        [username, email]
    );
    if (existing.rows.length > 0) {
        throw new Error('Nom d\'utilisateur ou email déjà utilisé');
    }

    // Hash the password with bcrypt (salt rounds: 10)
    const hashed = await bcrypt.hash(password, 10);

    const result = await db.query(
        `INSERT INTO users (username, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, username, email, role, created_at`,
        [username, email, hashed, role]
    );

    return result.rows[0];
}

/**
 * Verify a JWT token and return the decoded payload.
 * @param {string} token
 * @returns {object} decoded token payload
 * @throws {Error} if token is invalid or expired
 */
function verifyToken(token) {
    return jwt.verify(token, JWT_SECRET);
}

module.exports = { login, register, verifyToken };
