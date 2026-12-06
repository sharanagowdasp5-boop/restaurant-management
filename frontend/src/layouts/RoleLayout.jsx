import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { Brand } from '../components/Shell';
import { Header } from '../components/navigation/Header';
import { Sidebar } from '../components/navigation/Sidebar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { getErrorMessage } from '../services/apiClient';

export function RoleLayout() {
  const { user, logout, demoMode } = useAuth();
  const navigate = useNavigate();
  const { notify } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const signOut = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      notify(getErrorMessage(error), 'error');
    }
  };

  return <div className={`ui-app-shell${mobileOpen ? ' mobile-nav-open' : ''}${sidebarCollapsed ? ' sidebar-collapsed' : ''}`}>
    {mobileOpen && <button type="button" className="ui-mobile-backdrop" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
    <Sidebar user={user} mobileOpen={mobileOpen} collapsed={sidebarCollapsed} onNavigate={() => setMobileOpen(false)} onDemo={demoMode ? () => navigate('/demo') : undefined} />
    <div className="ui-app-main">
      <Header mobileOpen={mobileOpen} onMenuClick={() => setMobileOpen((value) => !value)} sidebarCollapsed={sidebarCollapsed} onSidebarToggle={() => setSidebarCollapsed((value) => !value)} />
      {user.isDemo && <div className="ui-demo-banner"><strong>Demo workspace</strong><span>Changes use local sample data only. Payments are not processed.</span><button type="button" onClick={signOut}>Exit demo</button></div>}
      <main className="ui-app-content"><Outlet /></main>
      <footer className="ui-app-footer"><Brand compact /><span>Single restaurant workspace · Demo data is not connected to payment processing</span></footer>
    </div>
  </div>;
}
