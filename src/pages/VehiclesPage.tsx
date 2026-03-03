import { useState, useEffect } from 'react';
import { vehicleAPI, positionAPI, type Vehicle } from '../services/api';
import './VehiclesPage.css';

const VEHICLE_TYPES = ['car', 'truck', 'van', 'motorcycle'];
const STATUSES = ['active', 'inactive', 'maintenance'];
const TYPE_ICONS: Record<string, string> = {
    car: '🚗', truck: '🚚', van: '🚐', motorcycle: '🏍️'
};
const STATUS_COLORS: Record<string, string> = {
    active: '#22c55e', inactive: '#6b7280', maintenance: '#f59e0b'
};

interface FormState {
    name: string; license_plate: string; type: string;
    status: string; driver_name: string; description: string;
}

const EMPTY_FORM: FormState = {
    name: '', license_plate: '', type: 'car',
    status: 'active', driver_name: '', description: ''
};

export default function VehiclesPage() {
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editVehicle, setEdit] = useState<Vehicle | null>(null);
    const [form, setForm] = useState<FormState>(EMPTY_FORM);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState<number | null>(null);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [filter, setFilter] = useState('all');
    const [searchQ, setSearchQ] = useState('');

    // Position recording
    const [showPosModal, setShowPosModal] = useState(false);
    const [posVehicle, setPosVehicle] = useState<Vehicle | null>(null);
    const [posForm, setPosForm] = useState({ latitude: '', longitude: '', speed: '', heading: '' });
    const [posSaving, setPosSaving] = useState(false);

    async function load() {
        try {
            setLoading(true);
            const res = await vehicleAPI.getAll();
            setVehicles(res.data);
        } catch { setError('Erreur de chargement des véhicules'); }
        finally { setLoading(false); }
    }

    useEffect(() => { load(); }, []);

    function openCreate() {
        setEdit(null);
        setForm(EMPTY_FORM);
        setError('');
        setShowModal(true);
    }

    function openEdit(v: Vehicle) {
        setEdit(v);
        setForm({
            name: v.name, license_plate: v.license_plate, type: v.type,
            status: v.status, driver_name: v.driver_name || '', description: v.description || ''
        });
        setError('');
        setShowModal(true);
    }

    async function handleSave() {
        if (!form.name.trim() || !form.license_plate.trim()) {
            setError('Nom et plaque d\'immatriculation sont requis');
            return;
        }
        setSaving(true);
        setError('');
        try {
            if (editVehicle) {
                await vehicleAPI.update(editVehicle.id, form);
                flash('✅ Véhicule mis à jour avec succès');
            } else {
                await vehicleAPI.create(form);
                flash('✅ Véhicule créé avec succès');
            }
            setShowModal(false);
            load();
        } catch (e: any) {
            setError(e.response?.data?.error || 'Erreur lors de la sauvegarde');
        } finally { setSaving(false); }
    }

    async function handleDelete(id: number) {
        if (!confirm('Supprimer ce véhicule et tout son historique GPS ?')) return;
        setDeleting(id);
        try {
            await vehicleAPI.delete(id);
            flash('✅ Véhicule supprimé');
            load();
        } catch { setError('Erreur lors de la suppression'); }
        finally { setDeleting(null); }
    }

    function openRecordPos(v: Vehicle) {
        setPosVehicle(v);
        setPosForm({ latitude: '', longitude: '', speed: '', heading: '' });
        setShowPosModal(true);
    }

    async function handleRecordPos() {
        if (!posVehicle || !posForm.latitude || !posForm.longitude) return;
        setPosSaving(true);
        try {
            await positionAPI.record({
                vehicle_id: posVehicle.id,
                latitude: parseFloat(posForm.latitude),
                longitude: parseFloat(posForm.longitude),
                speed: posForm.speed ? parseFloat(posForm.speed) : undefined,
                heading: posForm.heading ? parseFloat(posForm.heading) : undefined,
            });
            flash('📍 Position GPS enregistrée');
            setShowPosModal(false);
            load();
        } catch (e: any) {
            setError(e.response?.data?.error || 'Erreur d\'enregistrement');
        } finally { setPosSaving(false); }
    }

    function flash(msg: string) {
        setSuccess(msg);
        setTimeout(() => setSuccess(''), 3500);
    }

    // Filtered vehicles
    const filtered = vehicles.filter(v => {
        const matchStatus = filter === 'all' || v.status === filter;
        const matchSearch = !searchQ ||
            v.name.toLowerCase().includes(searchQ.toLowerCase()) ||
            v.license_plate.toLowerCase().includes(searchQ.toLowerCase()) ||
            (v.driver_name || '').toLowerCase().includes(searchQ.toLowerCase());
        return matchStatus && matchSearch;
    });

    return (
        <div className="vehicles-page">
            {/* Page header */}
            <div className="vp-header">
                <div className="vp-header-left">
                    <h1 className="vp-title">🚛 Gestion des Véhicules</h1>
                    <p className="vp-subtitle">{vehicles.length} véhicule(s) dans la flotte</p>
                </div>
                <button className="btn-create" onClick={openCreate}>
                    + Nouveau véhicule
                </button>
            </div>

            {/* Alerts */}
            {success && <div className="alert alert-success">{success}</div>}
            {error && !showModal && !showPosModal && (
                <div className="alert alert-error">{error} <button onClick={() => setError('')}>✕</button></div>
            )}

            {/* Filters & Search */}
            <div className="vp-toolbar">
                <div className="filter-tabs">
                    {['all', 'active', 'inactive', 'maintenance'].map(s => (
                        <button
                            key={s}
                            className={`filter-tab ${filter === s ? 'active' : ''}`}
                            onClick={() => setFilter(s)}
                        >
                            {s === 'all' ? 'Tous' : s === 'active' ? '🟢 Actifs' :
                                s === 'maintenance' ? '🟡 Maintenance' : '⚫ Inactifs'}
                            <span className="tab-count">
                                {s === 'all' ? vehicles.length : vehicles.filter(v => v.status === s).length}
                            </span>
                        </button>
                    ))}
                </div>
                <div className="search-input-wrapper">
                    <span>🔍</span>
                    <input
                        type="text"
                        placeholder="Rechercher par nom, plaque, chauffeur..."
                        value={searchQ}
                        onChange={e => setSearchQ(e.target.value)}
                    />
                    {searchQ && <button className="clear-search" onClick={() => setSearchQ('')}>✕</button>}
                </div>
            </div>

            {/* Table */}
            <div className="vehicles-table-wrapper">
                {loading ? (
                    <div className="loading-center">
                        <div className="spinner" />
                        <span>Chargement...</span>
                    </div>
                ) : filtered.length === 0 ? (
                    <div className="empty-state">
                        <div className="empty-icon">🚫</div>
                        <p>Aucun véhicule trouvé</p>
                        {!vehicles.length && (
                            <button className="btn-create" onClick={openCreate}>Ajouter un véhicule</button>
                        )}
                    </div>
                ) : (
                    <table className="vehicles-table">
                        <thead>
                            <tr>
                                <th>Véhicule</th>
                                <th>Plaque</th>
                                <th>Chauffeur</th>
                                <th>Statut</th>
                                <th>Dernière position</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map(v => (
                                <tr key={v.id} className={`vrow status-row-${v.status}`}>
                                    <td>
                                        <div className="vehicle-cell">
                                            <span className="vt-icon">{TYPE_ICONS[v.type] || '🚗'}</span>
                                            <div>
                                                <div className="vt-name">{v.name}</div>
                                                <div className="vt-type">{v.type}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td>
                                        <code className="plate-code">{v.license_plate}</code>
                                    </td>
                                    <td className="driver-cell">
                                        {v.driver_name ? `👤 ${v.driver_name}` : <span className="muted">—</span>}
                                    </td>
                                    <td>
                                        <span className="status-pill" style={{ '--sc': STATUS_COLORS[v.status] } as any}>
                                            {v.status}
                                        </span>
                                    </td>
                                    <td className="pos-cell">
                                        {v.latitude && v.longitude ? (
                                            <div className="pos-info">
                                                <span className="pos-coords">
                                                    {v.latitude.toFixed(4)}, {v.longitude.toFixed(4)}
                                                </span>
                                                {v.speed != null && (
                                                    <span className="pos-speed">{Math.round(v.speed)} km/h</span>
                                                )}
                                                {v.last_seen && (
                                                    <span className="pos-time">
                                                        {new Date(v.last_seen).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}
                                                    </span>
                                                )}
                                            </div>
                                        ) : (
                                            <span className="muted">Aucune position</span>
                                        )}
                                    </td>
                                    <td>
                                        <div className="action-btns">
                                            <button
                                                className="action-btn pos-btn"
                                                onClick={() => openRecordPos(v)}
                                                title="Enregistrer position GPS"
                                            >📍</button>
                                            <button
                                                className="action-btn edit-btn"
                                                onClick={() => openEdit(v)}
                                                title="Modifier"
                                            >✏️</button>
                                            <button
                                                className="action-btn delete-btn"
                                                onClick={() => handleDelete(v.id)}
                                                disabled={deleting === v.id}
                                                title="Supprimer"
                                            >
                                                {deleting === v.id ? '⏳' : '🗑️'}
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </div>

            {/* ── Vehicle Form Modal ─────────────────────────────────────────── */}
            {showModal && (
                <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
                    <div className="modal">
                        <div className="modal-header">
                            <h2>{editVehicle ? 'Modifier le véhicule' : 'Nouveau véhicule'}</h2>
                            <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
                        </div>

                        {error && <div className="modal-error">{error}</div>}

                        <div className="modal-form">
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Nom du véhicule *</label>
                                    <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
                                        placeholder="Camion Livraison A" />
                                </div>
                                <div className="form-group">
                                    <label>Plaque d'immatriculation *</label>
                                    <input value={form.license_plate} onChange={e => setForm({ ...form, license_plate: e.target.value })}
                                        placeholder="12-AB-34" style={{ textTransform: 'uppercase' }} />
                                </div>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Type de véhicule</label>
                                    <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                                        {VEHICLE_TYPES.map(t => (
                                            <option key={t} value={t}>{TYPE_ICONS[t]} {t}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Statut</label>
                                    <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                                        {STATUSES.map(s => (
                                            <option key={s} value={s}>{s}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div className="form-group">
                                <label>Nom du chauffeur</label>
                                <input value={form.driver_name} onChange={e => setForm({ ...form, driver_name: e.target.value })}
                                    placeholder="Mohammed Alami" />
                            </div>
                            <div className="form-group">
                                <label>Description</label>
                                <textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
                                    placeholder="Description optionnelle..." rows={3} />
                            </div>
                        </div>

                        <div className="modal-footer">
                            <button className="btn-cancel" onClick={() => setShowModal(false)}>Annuler</button>
                            <button className="btn-save" onClick={handleSave} disabled={saving}>
                                {saving ? <><span className="btn-spinner" /> Sauvegarde...</> : (editVehicle ? 'Mettre à jour' : 'Créer le véhicule')}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Record Position Modal ──────────────────────────────────────── */}
            {showPosModal && posVehicle && (
                <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowPosModal(false)}>
                    <div className="modal modal-sm">
                        <div className="modal-header">
                            <h2>📍 Enregistrer Position GPS</h2>
                            <button className="modal-close" onClick={() => setShowPosModal(false)}>✕</button>
                        </div>
                        <p className="modal-vehicle-name">{posVehicle.name} — {posVehicle.license_plate}</p>

                        {error && <div className="modal-error">{error}</div>}

                        <div className="modal-form">
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Latitude *</label>
                                    <input type="number" step="0.000001" value={posForm.latitude}
                                        onChange={e => setPosForm({ ...posForm, latitude: e.target.value })}
                                        placeholder="33.5731" />
                                </div>
                                <div className="form-group">
                                    <label>Longitude *</label>
                                    <input type="number" step="0.000001" value={posForm.longitude}
                                        onChange={e => setPosForm({ ...posForm, longitude: e.target.value })}
                                        placeholder="-7.5898" />
                                </div>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>Vitesse (km/h)</label>
                                    <input type="number" step="0.1" value={posForm.speed}
                                        onChange={e => setPosForm({ ...posForm, speed: e.target.value })}
                                        placeholder="60" />
                                </div>
                                <div className="form-group">
                                    <label>Cap (degrés 0-360)</label>
                                    <input type="number" step="1" value={posForm.heading}
                                        onChange={e => setPosForm({ ...posForm, heading: e.target.value })}
                                        placeholder="180" />
                                </div>
                            </div>
                            <p className="pos-hint">
                                💡 Astuce : Casablanca ≈ 33.5731, -7.5898
                            </p>
                        </div>

                        <div className="modal-footer">
                            <button className="btn-cancel" onClick={() => setShowPosModal(false)}>Annuler</button>
                            <button className="btn-save" onClick={handleRecordPos} disabled={posSaving || !posForm.latitude || !posForm.longitude}>
                                {posSaving ? <><span className="btn-spinner" /> Enregistrement...</> : 'Enregistrer Position'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
