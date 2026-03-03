-- ============================================================
-- Fleet Management System - Database Initialization Script
-- Uses PostgreSQL + PostGIS for geospatial features
-- ============================================================

-- Enable PostGIS extension for geospatial support
CREATE EXTENSION IF NOT EXISTS postgis;

-- ============================================================
-- TABLE: users
-- Stores user accounts for authentication
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
    id          SERIAL PRIMARY KEY,
    username    VARCHAR(50)  UNIQUE NOT NULL,
    email       VARCHAR(100) UNIQUE NOT NULL,
    password    VARCHAR(255) NOT NULL,         -- bcrypt hashed
    role        VARCHAR(20)  NOT NULL DEFAULT 'operator',
    created_at  TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- ============================================================
-- TABLE: vehicles
-- Stores fleet vehicle information
-- ============================================================
CREATE TABLE IF NOT EXISTS vehicles (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(100) NOT NULL,
    license_plate   VARCHAR(20)  UNIQUE NOT NULL,
    type            VARCHAR(50)  NOT NULL DEFAULT 'car',  -- car, truck, motorcycle, van
    status          VARCHAR(20)  NOT NULL DEFAULT 'active', -- active, inactive, maintenance
    driver_name     VARCHAR(100),
    description     TEXT,
    created_at      TIMESTAMP    NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- ============================================================
-- TABLE: positions
-- Stores GPS positions of vehicles using PostGIS geometry
-- ============================================================
CREATE TABLE IF NOT EXISTS positions (
    id          SERIAL PRIMARY KEY,
    vehicle_id  INTEGER      NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
    -- PostGIS geometry point: SRID 4326 = WGS-84 (GPS standard)
    location    GEOMETRY(POINT, 4326) NOT NULL,
    speed       FLOAT,                         -- km/h
    heading     FLOAT,                         -- degrees (0-360)
    altitude    FLOAT,                         -- meters
    accuracy    FLOAT,                         -- meters
    recorded_at TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- ============================================================
-- INDEXES for performance optimization
-- ============================================================

-- Index on users for login lookups
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_email    ON users(email);

-- Index on vehicles for status filtering
CREATE INDEX IF NOT EXISTS idx_vehicles_status        ON vehicles(status);
CREATE INDEX IF NOT EXISTS idx_vehicles_license_plate ON vehicles(license_plate);

-- Spatial index on positions (GIST index for PostGIS geometry)
-- This dramatically speeds up proximity searches and bounding box queries
CREATE INDEX IF NOT EXISTS idx_positions_location    ON positions USING GIST(location);

-- Index for vehicle + time based queries (trajectory history)
CREATE INDEX IF NOT EXISTS idx_positions_vehicle_time ON positions(vehicle_id, recorded_at DESC);

-- ============================================================
-- SEED DATA: Default admin user
-- Password: admin123 (bcrypt hashed)
-- ============================================================
INSERT INTO users (username, email, password, role)
VALUES (
    'admin',
    'admin@fleet.com',
    '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- password: password
    'admin'
) ON CONFLICT (username) DO NOTHING;

-- Additional test user
INSERT INTO users (username, email, password, role)
VALUES (
    'operator',
    'operator@fleet.com',
    '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', -- password: password
    'operator'
) ON CONFLICT (username) DO NOTHING;

-- ============================================================
-- SEED DATA: Sample vehicles for testing
-- ============================================================
INSERT INTO vehicles (name, license_plate, type, status, driver_name, description)
VALUES 
    ('Camion Livraison A', '12-AB-34', 'truck',    'active',      'Mohammed Alami',   'Camion de livraison nord'),
    ('Voiture Direction',  '56-CD-78', 'car',      'active',      'Fatima Benali',    'Véhicule de direction'),
    ('Fourgon Express',    '90-EF-12', 'van',      'active',      'Youssef Chraibi',  'Fourgon express Casablanca'),
    ('Moto Coursier',      '34-GH-56', 'motorcycle','active',     'Amine Tazi',       'Moto coursier urbain'),
    ('Camion Frigorifique','78-IJ-90', 'truck',    'maintenance',  'Khalid Fassi',     'En maintenance préventive')
ON CONFLICT (license_plate) DO NOTHING;

-- ============================================================
-- SEED DATA: Sample GPS positions (Abidjan area, Côte d'Ivoire)
-- Generating realistic trajectories: each point is a small step from the previous one.
-- ============================================================
DO $$
DECLARE
    v_rec RECORD;
    lat FLOAT;
    lng FLOAT;
    i INTEGER;
    steps INTEGER := 30; -- Number of points per vehicle
BEGIN
    FOR v_rec IN SELECT id FROM vehicles LOOP
        -- Starting point: random location in Abidjan
        lng := -4.0197 + (random() * 0.05 - 0.025);
        lat := 5.3484 + (random() * 0.05 - 0.025);

        FOR i IN 1..steps LOOP
            -- Save current position
            INSERT INTO positions (vehicle_id, location, speed, heading, recorded_at)
            VALUES (
                v_rec.id,
                ST_SetSRID(ST_MakePoint(lng, lat), 4326),
                ROUND((30 + random() * 40)::numeric, 1), -- Speed between 30 and 70 km/h
                ROUND((random() * 360)::numeric, 1),
                NOW() - (i || ' minutes')::interval
            );

            -- Small step for next position (realistic move)
            lng := lng + (random() * 0.004 - 0.002);
            lat := lat + (random() * 0.004 - 0.002);
        END LOOP;
    END LOOP;
END $$;

-- ============================================================
-- VIEW: latest_positions
-- Convenient view to get the most recent position of each vehicle
-- ============================================================
CREATE OR REPLACE VIEW latest_positions AS
SELECT DISTINCT ON (p.vehicle_id)
    p.id,
    p.vehicle_id,
    v.name          AS vehicle_name,
    v.license_plate,
    v.type          AS vehicle_type,
    v.status        AS vehicle_status,
    v.driver_name,
    ST_X(p.location)  AS longitude,
    ST_Y(p.location)  AS latitude,
    p.speed,
    p.heading,
    p.altitude,
    p.recorded_at
FROM positions p
JOIN vehicles v ON v.id = p.vehicle_id
ORDER BY p.vehicle_id, p.recorded_at DESC;

COMMENT ON VIEW latest_positions IS 'Returns the most recent GPS position for each vehicle';
