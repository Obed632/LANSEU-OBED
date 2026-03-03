import { useState, useEffect } from 'react';
import {
    MapContainer, TileLayer, Polyline, Marker, CircleMarker, Popup, useMap
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { vehicleAPI, positionAPI, type Vehicle, type Position } from '../services/api';
import './HistoryPage.css';

// Fix Leaflet icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

function MapFitBounds({ points }: { points: [number, number][] }) {
    const map = useMap();
    useEffect(() => {
        if (points.length > 1) {
            map.fitBounds(L.latLngBounds(points), { padding: [40, 40] });
        } else if (points.length === 1) {
            map.setView(points[0], 14);
        }
    }, [points, map]);
    return null;
}

export default function HistoryPage() {
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [selected, setSelected] = useState<Vehicle | null>(null);
    const [history, setHistory] = useState<Position[]>([]);
    const [stats, setStats] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [startDate, setStartDate] = useState(() => {
        const d = new Date();
        d.setDate(d.getDate() - 1);
        return d.toISOString().slice(0, 16);
    });
    const [endDate, setEndDate] = useState(() => new Date().toISOString().slice(0, 16));

    useEffect(() => {
        vehicleAPI.getAll().then(r => setVehicles(r.data)).catch(console.error);
    }, []);

    async function loadHistory() {
        if (!selected) return;
        setLoading(true);
        try {
            const [histRes, statsRes] = await Promise.all([
                positionAPI.getHistory(selected.id, { startDate, endDate }),
                positionAPI.getStats(selected.id, startDate, endDate),
            ]);
            setHistory(histRes.data);
            setStats(statsRes.data);
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    }

    const polylinePoints: [number, number][] = history
        .filter(p => p.latitude && p.longitude)
        .map(p => [p.latitude, p.longitude]);

    // Color polyline segments by speed
    function getSpeedColor(speed: number | undefined): string {
        if (!speed) return '#6366f1';
        if (speed < 30) return '#22c55e';
        if (speed < 80) return '#f59e0b';
        return '#ef4444';
    }

    return (
        <div className="history-page">
            {/* Controls panel */}
            <div className="history-panel">
                <h2 className="history-title">📍 Historique des Trajets</h2>

                {/* Vehicle selector */}
                <div className="hist-form-group">
                    <label>Véhicule</label>
                    <select
                        value={selected?.id || ''}
                        onChange={e => {
                            const v = vehicles.find(v => v.id === Number(e.target.value)) || null;
                            setSelected(v);
                            setHistory([]);
                            setStats(null);
                        }}
                    >
                        <option value="">-- Choisir un véhicule --</option>
                        {vehicles.map(v => (
                            <option key={v.id} value={v.id}>
                                {v.name} ({v.license_plate})
                            </option>
                        ))}
                    </select>
                </div>

                {/* Date range */}
                <div className="hist-form-group">
                    <label>Date de début</label>
                    <input
                        type="datetime-local"
                        value={startDate}
                        onChange={e => setStartDate(e.target.value)}
                    />
                </div>
                <div className="hist-form-group">
                    <label>Date de fin</label>
                    <input
                        type="datetime-local"
                        value={endDate}
                        onChange={e => setEndDate(e.target.value)}
                    />
                </div>

                <button
                    className="hist-load-btn"
                    onClick={loadHistory}
                    disabled={!selected || loading}
                >
                    {loading ? <><span className="h-spinner" /> Chargement...</> : '🔍 Charger le Trajet'}
                </button>

                {/* Stats */}
                {stats && (
                    <div className="trip-stats">
                        <h3>📊 Statistiques du Trajet</h3>
                        <div className="stats-grid">
                            <div className="stat-item">
                                <span className="stat-val">{stats.total_points || 0}</span>
                                <span className="stat-lbl">Points GPS</span>
                            </div>
                            <div className="stat-item">
                                <span className="stat-val">{stats.total_distance_km || '—'}</span>
                                <span className="stat-lbl">Distance (km)</span>
                            </div>
                            <div className="stat-item">
                                <span className="stat-val">
                                    {stats.avg_speed ? Math.round(parseFloat(stats.avg_speed)) : '—'}
                                </span>
                                <span className="stat-lbl">Vitesse moy. (km/h)</span>
                            </div>
                            <div className="stat-item">
                                <span className="stat-val" style={{ color: '#ef4444' }}>
                                    {stats.max_speed ? Math.round(parseFloat(stats.max_speed)) : '—'}
                                </span>
                                <span className="stat-lbl">Vitesse max (km/h)</span>
                            </div>
                        </div>

                        {stats.trip_start && (
                            <div className="trip-times">
                                <div>🕐 Début : {new Date(stats.trip_start).toLocaleString('fr-FR')}</div>
                                <div>🕑 Fin   : {new Date(stats.trip_end).toLocaleString('fr-FR')}</div>
                            </div>
                        )}

                        {/* Speed legend */}
                        <div className="speed-legend">
                            <span className="legend-title">Légende vitesse :</span>
                            <span className="leg-item" style={{ color: '#22c55e' }}>■ &lt;30</span>
                            <span className="leg-item" style={{ color: '#f59e0b' }}>■ 30-80</span>
                            <span className="leg-item" style={{ color: '#ef4444' }}>■ &gt;80 km/h</span>
                        </div>
                    </div>
                )}

                {/* Point list */}
                {history.length > 0 && (
                    <div className="point-list">
                        <h4>Points ({history.length})</h4>
                        <div className="point-items">
                            {history.slice(-10).reverse().map((p, i) => (
                                <div key={p.id} className={`point-item ${i === 0 ? 'latest' : ''}`}>
                                    <div className="pi-time">
                                        {new Date(p.recorded_at).toLocaleTimeString('fr-FR')}
                                    </div>
                                    <div className="pi-coords">
                                        {p.latitude.toFixed(5)}, {p.longitude.toFixed(5)}
                                    </div>
                                    {p.speed != null && (
                                        <div className="pi-speed" style={{ color: getSpeedColor(p.speed) }}>
                                            {Math.round(p.speed)} km/h
                                        </div>
                                    )}
                                </div>
                            ))}
                            {history.length > 10 && (
                                <div className="more-points">+ {history.length - 10} points plus anciens</div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Map */}
            <div className="history-map">
                {polylinePoints.length === 0 && (
                    <div className="map-empty-overlay">
                        <div className="map-empty-icon">🗺️</div>
                        <p>Sélectionnez un véhicule et chargez son trajet</p>
                    </div>
                )}
                <MapContainer
                    center={[33.5731, -7.5898]}
                    zoom={11}
                    style={{ height: '100%', width: '100%' }}
                    zoomControl={false}
                >
                    <TileLayer
                        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                        attribution='&copy; CARTO'
                        maxZoom={19}
                    />
                    <MapFitBounds points={polylinePoints} />

                    {/* Trajectory polyline */}
                    {polylinePoints.length > 1 && (
                        <>
                            {/* Draw colored segments */}
                            {history.slice(1).map((p, i) => {
                                const prev = history[i];
                                if (!prev.latitude || !prev.longitude || !p.latitude || !p.longitude) return null;
                                return (
                                    <Polyline
                                        key={p.id}
                                        positions={[[prev.latitude, prev.longitude], [p.latitude, p.longitude]]}
                                        pathOptions={{
                                            color: getSpeedColor(p.speed),
                                            weight: 4,
                                            opacity: 0.85,
                                        }}
                                    />
                                );
                            })}

                            {/* Waypoint circles */}
                            {history.filter((_, i) => i % 5 === 0).map(p => (
                                p.latitude && p.longitude ? (
                                    <CircleMarker
                                        key={`dot-${p.id}`}
                                        center={[p.latitude, p.longitude]}
                                        radius={4}
                                        pathOptions={{ color: getSpeedColor(p.speed), fillColor: '#0d1117', fillOpacity: 1, weight: 2 }}
                                    >
                                        <Popup className="hist-popup">
                                            <div>
                                                <div><strong>{new Date(p.recorded_at).toLocaleString('fr-FR')}</strong></div>
                                                {p.speed != null && <div>⚡ {Math.round(p.speed)} km/h</div>}
                                                <div>📍 {p.latitude.toFixed(5)}, {p.longitude.toFixed(5)}</div>
                                            </div>
                                        </Popup>
                                    </CircleMarker>
                                ) : null
                            ))}

                            {/* Start marker */}
                            <Marker position={polylinePoints[0]} icon={L.divIcon({
                                className: '',
                                html: '<div style="background:#22c55e;color:#fff;width:28px;height:28px;border-radius:50%;border:2px solid white;display:flex;align-items:center;justify-content:center;font-size:14px;box-shadow:0 2px 8px rgba(0,0,0,0.4)">▶</div>',
                                iconSize: [28, 28], iconAnchor: [14, 14]
                            })}>
                                <Popup>Départ</Popup>
                            </Marker>

                            {/* End marker */}
                            <Marker position={polylinePoints[polylinePoints.length - 1]} icon={L.divIcon({
                                className: '',
                                html: '<div style="background:#ef4444;color:#fff;width:28px;height:28px;border-radius:50%;border:2px solid white;display:flex;align-items:center;justify-content:center;font-size:14px;box-shadow:0 2px 8px rgba(0,0,0,0.4)">■</div>',
                                iconSize: [28, 28], iconAnchor: [14, 14]
                            })}>
                                <Popup>Arrivée</Popup>
                            </Marker>
                        </>
                    )}

                    {/* Single point */}
                    {polylinePoints.length === 1 && (
                        <Marker position={polylinePoints[0]}>
                            <Popup>Position unique</Popup>
                        </Marker>
                    )}
                </MapContainer>
            </div>
        </div>
    );
}
