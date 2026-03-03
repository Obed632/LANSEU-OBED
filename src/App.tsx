import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import MapPage from './pages/MapPage';
import VehiclesPage from './pages/VehiclesPage';
import HistoryPage from './pages/HistoryPage';
import SearchPage from './pages/SearchPage';

function AppContent() {
  const { isAuthenticated } = useAuth();
  const [activePage, setActivePage] = useState('map');
  const [authView, setAuthView] = useState<'login' | 'register'>('login');

  if (!isAuthenticated) {
    if (authView === 'register') {
      return (
        <RegisterPage
          onSwitchToLogin={() => setAuthView('login')}
          onSuccess={() => setAuthView('login')}
        />
      );
    }
    return <LoginPage onSwitchToRegister={() => setAuthView('register')} />;
  }

  function renderPage() {
    switch (activePage) {
      case 'map': return <MapPage onNavigate={setActivePage} />;
      case 'vehicles': return <VehiclesPage />;
      case 'history': return <HistoryPage />;
      case 'search': return <SearchPage />;
      default: return <MapPage onNavigate={setActivePage} />;
    }
  }

  return (
    <Layout activePage={activePage} onNavigate={setActivePage}>
      {renderPage()}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
