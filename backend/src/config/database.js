/**
 * @file database.js
 * @description PostgreSQL connection pool configuration using node-postgres (pg).
 *              Uses environment variables for secure credential management.
 */

const { Pool } = require('pg');
require('dotenv').config();

/**
 * PostgreSQL connection pool.
 * Pool reuses connections for better performance compared to creating
 * a new connection per query.
 */
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME || 'fleet_db',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  max: 20,          // maximum number of clients in pool
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Log successful connection on startup
pool.on('connect', () => {
  console.log('✅ Connected to PostgreSQL database');
});

pool.on('error', (err) => {
  console.error('❌ Unexpected PostgreSQL pool error:', err);
});

/**
 * Execute a parameterized SQL query.
 * @param {string} text - SQL query string with $1, $2... placeholders
 * @param {Array}  params - Query parameters
 * @returns {Promise<QueryResult>} pg QueryResult object
 */
const query = (text, params) => pool.query(text, params);

/**
 * Get a client from the pool for transactions.
 * Remember to call client.release() when done.
 * @returns {Promise<PoolClient>}
 */
const getClient = () => pool.connect();

module.exports = { query, getClient, pool };
