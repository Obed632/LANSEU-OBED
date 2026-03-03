import React, { useState } from 'react';
import { authAPI } from '../services/api';
import './LoginPage.css'; // Reuse common styles

interface RegisterPageProps {
    onSwitchToLogin: () => void;
    onSuccess: () => void;
}

export default function RegisterPage({ onSwitchToLogin, onSuccess }: RegisterPageProps) {
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await authAPI.register({ username, email, password });
            onSuccess();
        } catch (err: any) {
            setError(err.response?.data?.error || 'Erreur lors de l\'inscription.');
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="login-bg">
            <div className="login-blob blob-1" />
            <div className="login-blob blob-2" />
            <div className="login-blob blob-3" />

            <div className="login-card">
                <div className="login-logo">
                    <div className="logo-icon">🚛</div>
                    <h1 className="login-title">FleetTrack</h1>
                    <p className="login-subtitle">Créer votre compte</p>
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
                                placeholder="Votre nom"
                                required
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="email">Email</label>
                        <div className="input-wrapper">
                            <span className="input-icon">📧</span>
                            <input
                                id="email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="exemple@fleet.com"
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
                            <><span className="spinner" />Inscription...</>
                        ) : (
                            'S\'inscrire'
                        )}
                    </button>
                </form>

                <div className="login-switch">
                    Déjà un compte ? <button onClick={onSwitchToLogin} className="link-btn">Se connecter</button>
                </div>
            </div>
        </div>
    );
}
