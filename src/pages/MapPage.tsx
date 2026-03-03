import { useEffect, useState, useRef } from 'react';
import {
    MapContainer, TileLayer, Marker, Popup, Polyline,
    Circle, useMap, useMapEvents
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { positionAPI, vehicleAPI, type Vehicle, type Position } from '../services/api';
import './MapPage.css';

// Fix Leaflet default icon issue with Vite
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

/** Create custom colored icon for each vehicle type */
function createVehicleIcon(type: string, status: string) {
    const colors: Record<string, string> = {
        truck: '#f59e0b', car: '#6366f1', van: '#10b981', motorcycle: '#ef4444'
    };
    const icons: Record<string, string> = {
        truck: '🚚', car: '🚗', van: '🚐', motorcycle: '🏍️'
    };
    const color = status === 'active' ? (colors[type] || '#6366f1') : '#6b7280';
    const emoji = icons[type] || '🚗';

    return L.divIcon({
        className: '',
        html: `<div style="
      background:${color};
      border:3px solid white;
      border-radius:50% 50% 50% 0;
      transform:rotate(-45deg);
      width:36px;height:36px;
      display:flex;align-items:center;justify-content:center;
      box-shadow:0 4px 12px rgba(0,0,0,0.35);
    ">
      <span style="transform:rotate(45deg);font-size:16px">${emoji}</span>
    </div>`,
        iconSize: [36, 36],
        iconAnchor: [18, 36],
        popupAnchor: [0, -38],
    });
}

/** Click handler to pick a point on the map */
function MapClickHandler({ onMapClick }: { onMapClick: (latlng: { lat: number, lng: number }) => void }) {
    useMapEvents({ click: (e) => onMapClick(e.latlng) });
    return null;
}

/** Flies to a new center */
function MapFlyTo({ center }: { center: [number, number] | null }) {
    const map = useMap();
    useEffect(() => {
        if (center) map.flyTo(center, 13, { animate: true, duration: 1.2 });
    }, [center, map]);
    return null;
}

interface MapPageProps {
    onNavigate: (page: string) => void;
}

export default function MapPage({ onNavigate }: MapPageProps) {
    const [vehicles, setVehicles] = useState<Vehicle[]>([]);
    const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
    const [trajectory, setTrajectory] = useState<Position[]>([]);
    const [loading, setLoading] = useState(true);
    const [flyTo, setFlyTo] = useState<[number, number] | null>(null);
    const [searchCenter, setSearchCenter] = useState<{ lat: number, lng: number } | null>(null);
    const [searchRadius, setSearchRadius] = useState<number>(5);
    const [searchMode, setSearchMode] = useState(false);
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [nearestVehicle, setNearestVehicle] = useState<any | null>(null);
    const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
    const intervalRef = useRef<ReturnType<typeof setInterval>>();

    // Abidjan, Côte d'Ivoire default center
    const DEFAULT_CENTER: [number, number] = [5.3484, -4.0197];

    async function fetchVehicles() {
        try {
            const res = await vehicleAPI.getAll();
            setVehicles(res.data);
            setLastUpdate(new Date());
        } catch (e) {
            console.error('Failed to fetch vehicles:', e);
        } finally {
            setLoading(false);
        }
    }

    async function loadTrajectory(vehicleId: number) {
        try {
            const res = await positionAPI.getHistory(vehicleId, { limit: 200 });
            setTrajectory(res.data);
        } catch (e) { console.error(e); }
    }

    async function handleSearchRadius() {
        if (!searchCenter) return;
        try {
            const res = await positionAPI.searchRadius(searchCenter.lat, searchCenter.lng, searchRadius);
            setSearchResults(res.data.vehicles);
        } catch (e) { console.error(e); }
    }

    async function handleSearchNearest() {
        if (!searchCenter) return;
        try {
            const res = await positionAPI.searchNearest(searchCenter.lat, searchCenter.lng);
            setNearestVehicle(res.data);
            if (res.data) {
                setFlyTo([res.data.latitude, res.data.longitude]);
            }
        } catch (e) { console.error(e); }
    }

    function handleMapClick(latlng: { lat: number, lng: number }) {
        if (searchMode) {
            setSearchCenter(latlng);
            setSearchResults([]);
            setNearestVehicle(null);
        }
    }

    function selectVehicle(v: Vehicle) {
        setSelectedVehicle(v);
        if (v.latitude && v.longitude) {
            setFlyTo([v.latitude, v.longitude]);
        }
        loadTrajectory(v.id);
    }

    useEffect(() => {
        fetchVehicles();
        intervalRef.current = setInterval(fetchVehicles, 15000); // auto-refresh every 15s
        return () => clearInterval(intervalRef.current);
    }, []);

    const activeCount = vehicles.filter(v => v.status === 'active').length;
    const polylinePoints: [number, number][] = trajectory
        .filter(p => p.latitude && p.longitude)
        .map(p => [p.latitude, p.longitude]);

    return (
        <div className="map-page">
            {/* Left Panel */}
            <div className="map-left-panel">
                <div className="panel-header">
                    <div>
                        <h2 className="panel-title">Carte en Direct</h2>
                        <p className="panel-subtitle">
                            <span className="live-dot" />
                            {activeCount} véhicules actifs · Mis à jour {lastUpdate.toLocaleTimeString('fr-FR')}
                        </p>
                    </div>
                    <div className="panel-actions" style={{ display: 'flex', gap: '8px' }}>
                        <button
                            className="search-toggle-btn"
                            onClick={() => onNavigate('vehicles')}
                            title="Ajouter un véhicule"
                        >
                            + Nouveau
                        </button>
                        <button
                            className={`search-toggle-btn ${searchMode ? 'active' : ''}`}
                            onClick={() => { setSearchMode(!searchMode); setSearchCenter(null); }}
                        >
                            {searchMode ? '✕' : '🔍'}
                        </button>
                    </div>
                </div>

                {/* Vehicle List */}
                <div className="vehicle-list-section">
                    {loading ? (
                        <div className="loading-state">
                            <div className="loading-spinner" />
                            <span>Chargement des véhicules...</span>
                        </div>
                    ) : (
                        <div className="vehicle-list">
                            {vehicles.map(v => (
                                <button
                                    key={v.id}
                                    className={`vehicle-card ${selectedVehicle?.id === v.id ? 'selected' : ''} status-${v.status}`}
                                    onClick={() => selectVehicle(v)}
                                >
                                    <div className="vc-icon">
                                        {v.type === 'truck' ? '🚚' : v.type === 'van' ? '🚐' : v.type === 'motorcycle' ? '🏍️' : '🚗'}
                                    </div>
                                    <div className="vc-info">
                                        <span className="vc-name">{v.name}</span>
                                        <span className="vc-plate">{v.license_plate}</span>
                                        {v.driver_name && <span className="vc-driver">👤 {v.driver_name}</span>}
                                    </div>
                                    <div className="vc-right">
                                        <span className={`status-badge status-${v.status}`}>
                                            {v.status === 'active' ? '🟢' : v.status === 'maintenance' ? '🟡' : '⚫'}
                                        </span>
                                        {v.speed != null && (
                                            <span className="vc-speed">{Math.round(v.speed)} km/h</span>
                                        )}
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* Search Panel */}
                {searchMode && (
                    <div className="search-panel">
                        <p className="search-hint">
                            📍 Cliquez sur la carte pour définir le centre de recherche
                        </p>
                        {searchCenter && (
                            <p className="search-center-info">
                                Centre : {searchCenter.lat.toFixed(5)}, {searchCenter.lng.toFixed(5)}
                            </p>
                        )}
                        <div className="search-radius-ctrl">
                            <label>Rayon : <strong>{searchRadius} km</strong></label>
                            <input
                                type="range" min="1" max="100" value={searchRadius}
                                onChange={e => setSearchRadius(Number(e.target.value))}
                            />
                        </div>
                        <div className="search-actions">
                            <button
                                className="search-btn radius-btn"
                                onClick={handleSearchRadius}
                                disabled={!searchCenter}
                            >
                                Recherche dans rayon
                            </button>
                            <button
                                className="search-btn nearest-btn"
                                onClick={handleSearchNearest}
                                disabled={!searchCenter}
                            >
                                Véhicule le plus proche
                            </button>
                        </div>

                        {/* Radius search results */}
                        {searchResults.length > 0 && (
                            <div className="search-results">
                                <h4>{searchResults.length} véhicule(s) dans un rayon de {searchRadius} km</h4>
                                {searchResults.map((r, i) => (
                                    <div key={i} className="search-result-item">
                                        <span>{r.vehicle_name}</span>
                                        <span className="dist-badge">{r.distance_km} km</span>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Nearest vehicle result */}
                        {nearestVehicle && (
                            <div className="search-results">
                                <h4>🏆 Véhicule le plus proche</h4>
                                <div className="nearest-result">
                                    <div className="nearest-name">{nearestVehicle.vehicle_name}</div>
                                    <div className="nearest-meta">
                                        <span>{nearestVehicle.license_plate}</span>
                                        <span className="dist-badge">{nearestVehicle.distance_km} km</span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Selected vehicle trajectory info */}
                {selectedVehicle && trajectory.length > 0 && (
                    <div className="trajectory-info">
                        <h4>🛣️ Trajectoire — {selectedVehicle.name}</h4>
                        <p>{trajectory.length} points GPS</p>
                        <button className="clear-traj-btn" onClick={() => { setTrajectory([]); setSelectedVehicle(null); }}>
                            Effacer trajectoire
                        </button>
                    </div>
                )}
            </div>

            {/* Map */}
            <div className="map-container-wrapper">
                <MapContainer
                    center={DEFAULT_CENTER}
                    zoom={12}
                    style={{ height: '100%', width: '100%' }}
                    zoomControl={false}
                >
                    <TileLayer
                        url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                        attribution='&copy; <a href="https://carto.com/">CARTO</a>'
                        maxZoom={19}
                    />

                    <MapClickHandler onMapClick={handleMapClick} />
                    <MapFlyTo center={flyTo} />

                    {/* Vehicle markers */}
                    {vehicles.map(v =>
                        v.latitude && v.longitude ? (
                            <Marker
                                key={v.id}
                                position={[v.latitude, v.longitude]}
                                icon={createVehicleIcon(v.type, v.status)}
                                eventHandlers={{ click: () => selectVehicle(v) }}
                            >
                                <Popup className="vehicle-popup">
                                    <div className="popup-content">
                                        <div className="popup-header">
                                            <strong>{v.name}</strong>
                                            <span className={`popup-status status-${v.status}`}>{v.status}</span>
                                        </div>
                                        <div className="popup-details">
                                            <div>🪪 {v.license_plate}</div>
                                            {v.driver_name && <div>👤 {v.driver_name}</div>}
                                            {v.speed != null && <div>⚡ {Math.round(v.speed)} km/h</div>}
                                            <div>📍 {v.latitude?.toFixed(5)}, {v.longitude?.toFixed(5)}</div>
                                            {v.last_seen && (
                                                <div>🕐 {new Date(v.last_seen).toLocaleString('fr-FR')}</div>
                                            )}
                                        </div>
                                    </div>
                                </Popup>
                            </Marker>
                        ) : null
                    )}

                    {/* Trajectory polyline */}
                    {polylinePoints.length > 1 && (
                        <Polyline
                            positions={polylinePoints}
                            pathOptions={{ color: '#6366f1', weight: 3, opacity: 0.85, dashArray: '6 4' }}
                        />
                    )}

                    {/* Start/End markers for trajectory */}
                    {polylinePoints.length > 0 && (
                        <>
                            <Marker position={polylinePoints[0]} icon={L.divIcon({
                                className: '',
                                html: '<div style="background:#10b981;width:14px;height:14px;border-radius:50%;border:2px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.4)"></div>',
                                iconSize: [14, 14], iconAnchor: [7, 7]
                            })} />
                            <Marker position={polylinePoints[polylinePoints.length - 1]} icon={L.divIcon({
                                className: '',
                                html: '<div style="background:#ef4444;width:14px;height:14px;border-radius:50%;border:2px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.4)"></div>',
                                iconSize: [14, 14], iconAnchor: [7, 7]
                            })} />
                        </>
                    )}

                    {/* Search radius circle */}
                    {searchCenter && searchMode && (
                        <Circle
                            center={[searchCenter.lat, searchCenter.lng]}
                            radius={searchRadius * 1000}
                            pathOptions={{ color: '#f59e0b', fillColor: '#f59e0b', fillOpacity: 0.08, weight: 2, dashArray: '8 4' }}
                        />
                    )}
                </MapContainer>

                {/* Map overlay stats */}
                <div className="map-stats-overlay">
                    <div className="map-stat">
                        <span className="map-stat-value">{vehicles.length}</span>
                        <span className="map-stat-label">Total</span>
                    </div>
                    <div className="map-stat">
                        <span className="map-stat-value text-green">{vehicles.filter(v => v.status === 'active').length}</span>
                        <span className="map-stat-label">Actifs</span>
                    </div>
                    <div className="map-stat">
                        <span className="map-stat-value text-yellow">{vehicles.filter(v => v.status === 'maintenance').length}</span>
                        <span className="map-stat-label">Maintenance</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
