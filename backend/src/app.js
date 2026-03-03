/**
 * @file app.js
 * @description Main Express application entry point.
 *              Sets up middleware, routes, and starts the server.
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { pool } = require('./config/database');

// Route modules
const authRoutes = require('./routes/authRoutes');
const vehicleRoutes = require('./routes/vehicleRoutes');
const positionRoutes = require('./routes/positionRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// ============================================================
// MIDDLEWARE
// ============================================================

// CORS: allow requests from the React frontend
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true
}));

// Parse JSON request bodies
app.use(express.json());

// Request logger
app.use((req, _res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

// ============================================================
// ROUTES
// ============================================================

app.use('/api/auth', authRoutes);
app.use('/api/vehicles', vehicleRoutes);
app.use('/api/positions', positionRoutes);

/**
 * @route GET /api/health
 * @desc  Health check endpoint — verifies DB connection
 */
app.get('/api/health', async (_req, res) => {
    try {
        const result = await pool.query('SELECT NOW() AS time, version() AS pg_version');
        res.json({
            status: 'ok',
            time: result.rows[0].time,
            db: result.rows[0].pg_version.split(' ').slice(0, 2).join(' ')
        });
    } catch (err) {
        console.error('Health check error:', err);
        let errorMsg = err.message || 'Unknown database error';
        if (err.code === 'ECONNREFUSED') {
            errorMsg = 'Database connection refused. Is PostgreSQL running?';
        }
        res.status(500).json({ status: 'error', error: errorMsg });
    }
});

// ============================================================
// 404 & ERROR HANDLERS
// ============================================================

app.use((_req, res) => {
    res.status(404).json({ error: 'Route non trouvée' });
});

app.use((err, _req, res, _next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ error: 'Erreur interne du serveur' });
});

// ============================================================
// START SERVER
// ============================================================

app.listen(PORT, () => {
    console.log(`\n🚀 Fleet Management API running on http://localhost:${PORT}`);
    console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}\n`);
});

module.exports = app;
