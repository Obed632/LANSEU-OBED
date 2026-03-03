import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import './LoginPage.css';

interface LoginPageProps {
    onSwitchToRegister: () => void;
}

export default function LoginPage({ onSwitchToRegister }: LoginPageProps) {
    const { login } = useAuth();
    const [username, setUsername] = useState('admin');
    const [password, setPassword] = useState('password');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await login(username, password);
        } catch (err: any) {
            setError(err.response?.data?.error || 'Erreur de connexion. Vérifiez vos identifiants.');
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="login-bg">
            {/* Animated circles */}
            <div className="login-blob blob-1" />
            <div className="login-blob blob-2" />
            <div className="login-blob blob-3" />

            <div className="login-card">
                <div className="login-logo">
                    <div className="logo-icon">🚛</div>
                    <h1 className="login-title">FleetTrack</h1>
                    <p className="login-subtitle">Système de Suivi de Flotte</p>
                </div>

                <form className="login-form" onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label htmlFor="username">Nom d'utilisateur</label>
                        <div className="input-wrapper">
                            <span className="input-icon">👤</span>
                            <input
                                id="username"
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="admin"
                                autoComplete="username"
                                required
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="password">Mot de passe</label>
                        <div className="input-wrapper">
                            <span className="input-icon">🔒</span>
                            <input
                                id="password"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••"
                                autoComplete="current-password"
                                required
                            />
                        </div>
                    </div>

                    {error && (
                        <div className="login-error" role="alert">
                            ⚠️ {error}
                        </div>
                    )}

                    <button className="login-btn" type="submit" disabled={loading}>
                        {loading ? (
                            <><span className="spinner" />Connexion...</>
                        ) : (
                            'Se connecter'
                        )}
                    </button>
                </form>

                <div className="login-switch">
                    Pas encore de compte ? <button onClick={onSwitchToRegister} className="link-btn">S'inscrire</button>
                </div>

                <div className="login-hint">
                    <strong>Comptes de test:</strong><br />
                    admin / password &nbsp;|&nbsp; operator / password
                </div>
            </div>
        </div>
    );
}
