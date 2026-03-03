/**
 * @file vehicleController.js
 * @description HTTP handlers for vehicle CRUD operations.
 */

const vehicleService = require('../services/vehicleService');

/**
 * GET /api/vehicles
 * Return all vehicles with their latest position.
 */
async function getAll(req, res) {
    try {
        const vehicles = await vehicleService.getAllVehicles();
        res.json(vehicles);
    } catch (err) {
        console.error('[vehicleController.getAll]', err.message);
        res.status(500).json({ error: 'Erreur lors de la récupération des véhicules' });
    }
}

/**
 * GET /api/vehicles/:id
 * Return a single vehicle by ID.
 */
async function getOne(req, res) {
    try {
        const vehicle = await vehicleService.getVehicleById(parseInt(req.params.id));
        if (!vehicle) {
            return res.status(404).json({ error: 'Véhicule non trouvé' });
        }
        res.json(vehicle);
    } catch (err) {
        console.error('[vehicleController.getOne]', err.message);
        res.status(500).json({ error: 'Erreur lors de la récupération du véhicule' });
    }
}

/**
 * POST /api/vehicles
 * Create a new vehicle.
 */
async function create(req, res) {
    try {
        const { name, license_plate, type, status, driver_name, description } = req.body;

        if (!name || !license_plate) {
            return res.status(400).json({ error: 'Nom et plaque d\'immatriculation requis' });
        }

        const vehicle = await vehicleService.createVehicle({ name, license_plate, type, status, driver_name, description });
        res.status(201).json({ message: 'Véhicule créé avec succès', vehicle });
    } catch (err) {
        console.error('[vehicleController.create]', err.message);
        if (err.code === '23505') { // PostgreSQL unique violation
            return res.status(409).json({ error: 'Cette plaque d\'immatriculation existe déjà' });
        }
        res.status(500).json({ error: 'Erreur lors de la création du véhicule' });
    }
}

/**
 * PUT /api/vehicles/:id
 * Update an existing vehicle.
 */
async function update(req, res) {
    try {
        const vehicle = await vehicleService.updateVehicle(parseInt(req.params.id), req.body);
        if (!vehicle) {
            return res.status(404).json({ error: 'Véhicule non trouvé' });
        }
        res.json({ message: 'Véhicule mis à jour', vehicle });
    } catch (err) {
        console.error('[vehicleController.update]', err.message);
        res.status(500).json({ error: 'Erreur lors de la mise à jour du véhicule' });
    }
}

/**
 * DELETE /api/vehicles/:id
 * Delete a vehicle and all its positions.
 */
async function remove(req, res) {
    try {
        const deleted = await vehicleService.deleteVehicle(parseInt(req.params.id));
        if (!deleted) {
            return res.status(404).json({ error: 'Véhicule non trouvé' });
        }
        res.json({ message: 'Véhicule supprimé avec succès' });
    } catch (err) {
        console.error('[vehicleController.remove]', err.message);
        res.status(500).json({ error: 'Erreur lors de la suppression du véhicule' });
    }
}

module.exports = { getAll, getOne, create, update, remove };
