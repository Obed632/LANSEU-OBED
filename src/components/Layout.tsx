import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import './Layout.css';

interface LayoutProps {
    children: React.ReactNode;
    activePage: string;
    onNavigate: (page: string) => void;
}

const NAV_ITEMS = [
    { id: 'map', icon: '🗺️', label: 'Carte en direct' },
    { id: 'vehicles', icon: '🚛', label: 'Véhicules' },
    { id: 'history', icon: '📍', label: 'Historique' },
    { id: 'search', icon: '🔍', label: 'Recherche Géo' },
];

export default function Layout({ children, activePage, onNavigate }: LayoutProps) {
    const { user, logout } = useAuth();
    const [sidebarOpen, setSidebarOpen] = useState(true);

    return (
        <div className={`app-layout ${sidebarOpen ? 'sidebar-open' : 'sidebar-collapsed'}`}>
            {/* Sidebar */}
            <aside className="sidebar">
                <div className="sidebar-header">
                    <div className="sidebar-logo">
                        <span className="sidebar-logo-icon">🚛</span>
                        {sidebarOpen && <span className="sidebar-logo-text">FleetTrack</span>}
                    </div>
                    <button
                        className="sidebar-toggle"
                        onClick={() => setSidebarOpen(!sidebarOpen)}
                        title={sidebarOpen ? 'Réduire' : 'Agrandir'}
                    >
                        {sidebarOpen ? '◀' : '▶'}
                    </button>
                </div>

                <nav className="sidebar-nav">
                    {NAV_ITEMS.map(item => (
                        <button
                            key={item.id}
                            className={`nav-item ${activePage === item.id ? 'active' : ''}`}
                            onClick={() => onNavigate(item.id)}
                            title={item.label}
                        >
                            <span className="nav-icon">{item.icon}</span>
                            {sidebarOpen && <span className="nav-label">{item.label}</span>}
                            {activePage === item.id && <span className="nav-indicator" />}
                        </button>
                    ))}
                </nav>

                <div className="sidebar-footer">
                    <div className="user-info" title={user?.email}>
                        <div className="user-avatar">
                            {user?.username?.charAt(0).toUpperCase() || 'U'}
                        </div>
                        {sidebarOpen && (
                            <div className="user-details">
                                <span className="user-name">{user?.username}</span>
                                <span className={`user-role role-${user?.role}`}>{user?.role}</span>
                            </div>
                        )}
                    </div>
                    <button
                        className="logout-btn"
                        onClick={logout}
                        title="Se déconnecter"
                    >
                        {sidebarOpen ? '← Déconnexion' : '←'}
                    </button>
                </div>
            </aside>

            {/* Main content */}
            <main className="main-content">
                <div className="page-wrapper">
                    {children}
                </div>
            </main>
        </div>
    );
}
