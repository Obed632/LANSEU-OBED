const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    connectionTimeoutMillis: 5000,
});

console.log('Testing connection with:', {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER
});

pool.connect((err, client, release) => {
    if (err) {
        console.error('❌ Connection error object:', err);
        process.exit(1);
    } else {
        console.log('✅ Connected successfully');
        release();
        process.exit(0);
    }
});
