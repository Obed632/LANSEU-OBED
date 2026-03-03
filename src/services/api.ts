import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

// Create axios instance with default config
const api = axios.create({
    baseURL: API_BASE,
    headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Handle 401 responses globally (token expired)
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

// ── AUTH ──────────────────────────────────────────────────────
export const authAPI = {
    login: (data: { username: string; password: string }) =>
        api.post('/auth/login', data),
    register: (data: { username: string; email: string; password: string; role?: string }) =>
        api.post('/auth/register', data),
    me: () => api.get('/auth/me'),
};

// ── VEHICLES ─────────────────────────────────────────────────
export const vehicleAPI = {
    getAll: () => api.get('/vehicles'),
    getOne: (id: number) => api.get(`/vehicles/${id}`),
    create: (data: Partial<Vehicle>) => api.post('/vehicles', data),
    update: (id: number, data: Partial<Vehicle>) => api.put(`/vehicles/${id}`, data),
    delete: (id: number) => api.delete(`/vehicles/${id}`),
};

// ── POSITIONS ────────────────────────────────────────────────
export const positionAPI = {
    getLatest: () => api.get('/positions/latest'),
    getHistory: (vehicleId: number, params?: { startDate?: string; endDate?: string; limit?: number }) =>
        api.get(`/positions/vehicle/${vehicleId}/history`, { params }),
    record: (data: { vehicle_id: number; latitude: number; longitude: number; speed?: number; heading?: number }) =>
        api.post('/positions', data),
    searchRadius: (lat: number, lng: number, radius: number) =>
        api.get('/positions/search/radius', { params: { lat, lng, radius } }),
    searchNearest: (lat: number, lng: number) =>
        api.get('/positions/search/nearest', { params: { lat, lng } }),
    getStats: (vehicleId: number, startDate: string, endDate: string) =>
        api.get(`/positions/vehicle/${vehicleId}/stats`, { params: { startDate, endDate } }),
};

// ── TYPES ────────────────────────────────────────────────────
export interface Vehicle {
    id: number;
    name: string;
    license_plate: string;
    type: 'car' | 'truck' | 'van' | 'motorcycle';
    status: 'active' | 'inactive' | 'maintenance';
    driver_name?: string;
    description?: string;
    latitude?: number;
    longitude?: number;
    speed?: number;
    heading?: number;
    last_seen?: string;
    created_at: string;
}

export interface Position {
    id: number;
    vehicle_id: number;
    latitude: number;
    longitude: number;
    speed?: number;
    heading?: number;
    altitude?: number;
    recorded_at: string;
}

export interface User {
    id: number;
    username: string;
    email: string;
    role: string;
}

export default api;
