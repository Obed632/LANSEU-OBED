/**
 * @file positionController.js
 * @description HTTP handlers for GPS position recording and geospatial queries.
 */

const positionService = require('../services/positionService');

/**
 * GET /api/positions/latest
 * Get the latest position of all active vehicles (for map display).
 */
async function getLatest(req, res) {
    try {
        const positions = await positionService.getAllLatestPositions();
        res.json(positions);
    } catch (err) {
        console.error('[positionController.getLatest]', err.message);
        res.status(500).json({ error: 'Erreur lors de la récupération des positions' });
    }
}

/**
 * GET /api/positions/vehicle/:vehicleId/history
 * Get trajectory history for a specific vehicle.
 * Query params: startDate, endDate, limit
 */
async function getHistory(req, res) {
    try {
        const vehicleId = parseInt(req.params.vehicleId);
        const { startDate, endDate, limit } = req.query;

        const history = await positionService.getVehicleHistory(vehicleId, {
            startDate,
            endDate,
            limit: limit ? parseInt(limit) : 500
        });

        res.json(history);
    } catch (err) {
        console.error('[positionController.getHistory]', err.message);
        res.status(500).json({ error: 'Erreur lors de la récupération de l\'historique' });
    }
}

/**
 * POST /api/positions
 * Record a new GPS position for a vehicle.
 * Body: { vehicle_id, latitude, longitude, speed, heading, altitude, accuracy }
 */
async function recordPosition(req, res) {
    try {
        const { vehicle_id, latitude, longitude, speed, heading, altitude, accuracy } = req.body;

        if (!vehicle_id || latitude == null || longitude == null) {
            return res.status(400).json({ error: 'vehicle_id, latitude et longitude requis' });
        }

        // Validate coordinates
        if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
            return res.status(400).json({ error: 'Coordonnées GPS invalides' });
        }

        const position = await positionService.recordPosition(
            parseInt(vehicle_id),
            parseFloat(latitude),
            parseFloat(longitude),
            { speed, heading, altitude, accuracy }
        );

        res.status(201).json({ message: 'Position enregistrée', position });
    } catch (err) {
        console.error('[positionController.recordPosition]', err.message);
        res.status(500).json({ error: 'Erreur lors de l\'enregistrement de la position' });
    }
}

/**
 * GET /api/positions/search/radius
 * Find vehicles within a specified radius of a point.
 * Query params: lat, lng, radius (km)
 */
async function searchRadius(req, res) {
    try {
        const { lat, lng, radius } = req.query;

        if (!lat || !lng || !radius) {
            return res.status(400).json({ error: 'Paramètres lat, lng et radius requis' });
        }

        const vehicles = await positionService.findVehiclesInRadius(
            parseFloat(lat),
            parseFloat(lng),
            parseFloat(radius)
        );

        res.json({
            center: { lat: parseFloat(lat), lng: parseFloat(lng) },
            radius_km: parseFloat(radius),
            count: vehicles.length,
            vehicles
        });
    } catch (err) {
        console.error('[positionController.searchRadius]', err.message);
        res.status(500).json({ error: 'Erreur lors de la recherche géographique' });
    }
}

/**
 * GET /api/positions/search/nearest
 * Find the nearest active vehicle to a point.
 * Query params: lat, lng
 */
async function searchNearest(req, res) {
    try {
        const { lat, lng } = req.query;

        if (!lat || !lng) {
            return res.status(400).json({ error: 'Paramètres lat et lng requis' });
        }

        const vehicle = await positionService.findNearestVehicle(
            parseFloat(lat),
            parseFloat(lng)
        );

        if (!vehicle) {
            return res.status(404).json({ error: 'Aucun véhicule actif trouvé' });
        }

        res.json(vehicle);
    } catch (err) {
        console.error('[positionController.searchNearest]', err.message);
        res.status(500).json({ error: 'Erreur lors de la recherche du véhicule le plus proche' });
    }
}

/**
 * GET /api/positions/vehicle/:vehicleId/stats
 * Get statistics for a vehicle's trip.
 * Query params: startDate, endDate
 */
async function getStats(req, res) {
    try {
        const vehicleId = parseInt(req.params.vehicleId);
        const { startDate, endDate } = req.query;

        if (!startDate || !endDate) {
            return res.status(400).json({ error: 'startDate et endDate requis' });
        }

        const stats = await positionService.getPositionStats(vehicleId, startDate, endDate);
        res.json(stats);
    } catch (err) {
        console.error('[positionController.getStats]', err.message);
        res.status(500).json({ error: 'Erreur lors du calcul des statistiques' });
    }
}

module.exports = { getLatest, getHistory, recordPosition, searchRadius, searchNearest, getStats };
