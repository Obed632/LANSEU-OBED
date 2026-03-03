import { useState, useCallback } from 'react';
import { MapContainer, TileLayer, Circle, Marker, Popup, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { positionAPI } from '../services/api';
import './SearchPage.css';

// Fix Leaflet icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

function ClickPicker({ onPick }: { onPick: (lat: number, lng: number) => void }) {
    useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
    return null;
}

interface SearchResult {
    vehicle_id: number;
    vehicle_name: string;
    license_plate: string;
    vehicle_type: string;
    vehicle_status: string;
    driver_name?: string;
    latitude: number;
    longitude: number;
    speed?: number;
    recorded_at: string;
    distance_km: number;
}

const TYPE_ICONS: Record<string, string> = {
    car: '🚗', truck: '🚚', van: '🚐', motorcycle: '🏍️'
};

export default function SearchPage() {
    const [center, setCenter] = useState<{ lat: number, lng: number } | null>(null);
    const [radius, setRadius] = useState(10);
    const [searchMode, setSearchMode] = useState<'radius' | 'nearest'>('radius');
    const [results, setResults] = useState<SearchResult[]>([]);
    const [nearest, setNearest] = useState<SearchResult | null>(null);
    const [loading, setLoading] = useState(false);
    const [searched, setSearched] = useState(false);
    const [latInput, setLatInput] = useState('');
    const [lngInput, setLngInput] = useState('');

    const handleMapClick = useCallback((lat: number, lng: number) => {
        setCenter({ lat, lng });
        setLatInput(lat.toFixed(6));
        setLngInput(lng.toFixed(6));
        setResults([]);
        setNearest(null);
        setSearched(false);
    }, []);

    function applyManualCoords() {
        const la = parseFloat(latInput);
        const ln = parseFloat(lngInput);
        if (!isNaN(la) && !isNaN(ln)) {
            setCenter({ lat: la, lng: ln });
            setResults([]);
            setNearest(null);
            setSearched(false);
        }
    }

    async function doSearch() {
        if (!center) return;
        setLoading(true);
        setSearched(false);
        try {
            if (searchMode === 'radius') {
                const res = await positionAPI.searchRadius(center.lat, center.lng, radius);
                setResults(res.data.vehicles);
                setNearest(null);
            } else {
                const res = await positionAPI.searchNearest(center.lat, center.lng);
                setNearest(res.data);
                setResults([]);
            }
            setSearched(true);
        } catch (e) { console.error(e); }
        finally { setLoading(false); }
    }

    // Build vehicle icons for search result markers
    function makeMarker(type: string, isNearest = false) {
        const color = isNearest ? '#f59e0b' : '#6366f1';
        return L.divIcon({
            className: '',
            html: `<div style="
        background:${color};border:2px solid white;
        border-radius:50% 50% 50% 0;transform:rotate(-45deg);
        width:30px;height:30px;display:flex;align-items:center;
        justify-content:center;box-shadow:0 3px 8px rgba(0,0,0,0.4);
      ">
        <span style="transform:rotate(45deg);font-size:13px">${TYPE_ICONS[type] || '🚗'}</span>
      </div>`,
            iconSize: [30, 30], iconAnchor: [15, 30], popupAnchor: [0, -32],
        });
    }

    return (
        <div className="search-page">
            {/* Left panel */}
            <div className="sp-panel">
                <h2 className="sp-title">🔍 Recherche Géographique</h2>
                <p className="sp-desc">
                    Cliquez sur la carte ou entrez des coordonnées pour définir le point de référence.
                </p>

                {/* Manual coords input */}
                <div className="coord-inputs">
                    <div className="coord-group">
                        <label>Latitude</label>
                        <input
                            type="number" step="0.000001"
                            value={latInput}
                            onChange={e => setLatInput(e.target.value)}
                            placeholder="33.5731"
                        />
                    </div>
                    <div className="coord-group">
                        <label>Longitude</label>
                        <input
                            type="number" step="0.000001"
                            value={lngInput}
                            onChange={e => setLngInput(e.target.value)}
                            placeholder="-7.5898"
                        />
                    </div>
                    <button className="apply-btn" onClick={applyManualCoords}>✓ Appliquer</button>
                </div>

                {center && (
                    <div className="center-badge">
                        📍 {center.lat.toFixed(5)}, {center.lng.toFixed(5)}
                    </div>
                )}

                {/* Search mode tabs */}
                <div className="mode-tabs">
                    <button
                        className={`mode-tab ${searchMode === 'radius' ? 'active' : ''}`}
                        onClick={() => setSearchMode('radius')}
                    >
                        ⭕ Recherche par rayon
                    </button>
                    <button
                        className={`mode-tab ${searchMode === 'nearest' ? 'active' : ''}`}
                        onClick={() => setSearchMode('nearest')}
                    >
                        🎯 Plus proche
                    </button>
                </div>

                {/* Radius slider */}
                {searchMode === 'radius' && (
                    <div className="radius-ctrl">
                        <div className="radius-label">
                            <span>Rayon de recherche</span>
                            <strong>{radius} km</strong>
                        </div>
                        <input
                            type="range" min="1" max="200" step="1"
                            value={radius}
                            onChange={e => setRadius(Number(e.target.value))}
                        />
                        <div className="radius-marks">
                            <span>1 km</span><span>100 km</span><span>200 km</span>
                        </div>
                    </div>
                )}

                {searchMode === 'nearest' && (
                    <div className="nearest-desc">
                        Trouve le véhicule actif le plus proche du point sélectionné en utilisant
                        l'algorithme KNN (K-Nearest Neighbor) de PostGIS.
                    </div>
                )}

                {/* Search button */}
                <button
                    className="search-exec-btn"
                    onClick={doSearch}
                    disabled={!center || loading}
                >
                    {loading
                        ? <><span className="sp-spinner" /> Recherche en cours...</>
                        : searchMode === 'radius'
                            ? `⭕ Rechercher dans ${radius} km`
                            : '🎯 Trouver le plus proche'
                    }
                </button>

                {/* Results */}
                {searched && searchMode === 'radius' && (
                    <div className="results-section">
                        <div className="results-header">
                            <span>{results.length} véhicule(s) dans un rayon de {radius} km</span>
                        </div>
                        {results.length === 0 ? (
                            <div className="no-results">
                                <span>🚫</span> Aucun véhicule dans ce rayon
                            </div>
                        ) : (
                            <div className="result-cards">
                                {results.map((r, i) => (
                                    <div className="result-card" key={i}>
                                        <div className="rc-rank">#{i + 1}</div>
                                        <div className="rc-icon">{TYPE_ICONS[r.vehicle_type] || '🚗'}</div>
                                        <div className="rc-info">
                                            <div className="rc-name">{r.vehicle_name}</div>
                                            <div className="rc-plate">{r.license_plate}</div>
                                            {r.driver_name && <div className="rc-driver">👤 {r.driver_name}</div>}
                                        </div>
                                        <div className="rc-dist">
                                            <span className="dist-val">{r.distance_km}</span>
                                            <span className="dist-unit">km</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {searched && searchMode === 'nearest' && nearest && (
                    <div className="results-section">
                        <div className="results-header">
                            <span>🏆 Véhicule le plus proche</span>
                        </div>
                        <div className="nearest-card">
                            <div className="nc-top">
                                <span className="nc-icon">{TYPE_ICONS[nearest.vehicle_type] || '🚗'}</span>
                                <div>
                                    <div className="nc-name">{nearest.vehicle_name}</div>
                                    <div className="nc-plate">{nearest.license_plate}</div>
                                </div>
                                <div className="nc-dist">
                                    <span>{nearest.distance_km} km</span>
                                </div>
                            </div>
                            {nearest.driver_name && <div className="nc-detail">👤 {nearest.driver_name}</div>}
                            {nearest.speed != null && <div className="nc-detail">⚡ {Math.round(nearest.speed)} km/h</div>}
                            <div className="nc-detail">
                                📍 {nearest.latitude.toFixed(5)}, {nearest.longitude.toFixed(5)}
                            </div>
                            <div className="nc-detail nc-time">
                                🕐 {new Date(nearest.recorded_at).toLocaleString('fr-FR')}
                            </div>
                        </div>
                    </div>
                )}

                {searched && searchMode === 'nearest' && !nearest && (
                    <div className="results-section">
                        <div className="no-results"><span>🚫</span> Aucun véhicule actif trouvé</div>
                    </div>
                )}
            </div>

            {/* Map */}
            <div className="sp-map">
                <MapContainer
                    center={[33.5731, -7.5898]}
                    zoom={10}
                    style={{ height: '100%', width: '100%' }}
                    zoomControl={false}
                >
                    <TileLayer
                        url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                        attribution='&copy; CARTO'
                        maxZoom={19}
                    />
                    <ClickPicker onPick={handleMapClick} />

                    {/* Center point marker */}
                    {center && (
                        <Marker position={[center.lat, center.lng]} icon={L.divIcon({
                            className: '',
                            html: '<div style="width:14px;height:14px;background:#fff;border:3px solid #6366f1;border-radius:50%;box-shadow:0 0 0 4px rgba(99,102,241,0.3)"></div>',
                            iconSize: [14, 14], iconAnchor: [7, 7]
                        })}>
                            <Popup>Point de référence</Popup>
                        </Marker>
                    )}

                    {/* Radius circle */}
                    {center && searchMode === 'radius' && (
                        <Circle
                            center={[center.lat, center.lng]}
                            radius={radius * 1000}
                            pathOptions={{ color: '#6366f1', fillColor: '#6366f1', fillOpacity: 0.07, weight: 2, dashArray: '8 5' }}
                        />
                    )}

                    {/* Radius search result markers */}
                    {results.map((r, i) => (
                        <Marker key={i} position={[r.latitude, r.longitude]} icon={makeMarker(r.vehicle_type)}>
                            <Popup className="sp-popup">
                                <div>
                                    <strong>{r.vehicle_name}</strong><br />
                                    {r.license_plate}<br />
                                    <span style={{ color: '#818cf8', fontWeight: 700 }}>{r.distance_km} km</span>
                                </div>
                            </Popup>
                        </Marker>
                    ))}

                    {/* Nearest vehicle marker */}
                    {nearest && (
                        <Marker position={[nearest.latitude, nearest.longitude]} icon={makeMarker(nearest.vehicle_type, true)}>
                            <Popup className="sp-popup">
                                <div>
                                    <strong>🏆 {nearest.vehicle_name}</strong><br />
                                    {nearest.license_plate}<br />
                                    <span style={{ color: '#f59e0b', fontWeight: 700 }}>{nearest.distance_km} km</span>
                                </div>
                            </Popup>
                        </Marker>
                    )}
                </MapContainer>

                {!center && (
                    <div className="map-hint-overlay">
                        <span>🖱️ Cliquez sur la carte pour définir le point de référence</span>
                    </div>
                )}
            </div>
        </div>
    );
}
