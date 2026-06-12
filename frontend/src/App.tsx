import React, { useState, useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { ShieldCheck, LogOut, Users, User, Shield, Award, Sun, Moon } from 'lucide-react';
import { authService } from './services/api';
import { Login } from './pages/Login';
import { PatientDashboard } from './pages/PatientDashboard';
import { HospitalDashboard } from './pages/HospitalDashboard';
import { InsurerDashboard } from './pages/InsurerDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { User as UserType } from './types';
import { ThemeProvider, useTheme } from './context/ThemeContext';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const ThemeToggleButton: React.FC = () => {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      id="theme-toggle-btn"
      title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className="btn-secondary"
      style={{ padding: '0.45rem', borderRadius: '8px', cursor: 'pointer' }}
    >
      {theme === 'dark'
        ? <Sun className="w-4 h-4" style={{ color: 'var(--text-secondary)' }} />
        : <Moon className="w-4 h-4" style={{ color: 'var(--text-secondary)' }} />
      }
    </button>
  );
};

export const AppContent: React.FC = () => {
  const { theme } = useTheme();
  const [user, setUser] = useState<UserType | null>(null);
  // Allow overriding role in sandbox mode for quick testing
  const [activeRole, setActiveRole] = useState<string>('');

  useEffect(() => {
    const curr = authService.getCurrentUser();
    if (curr) {
      setUser(curr);
      setActiveRole(curr.user_type);
    }
  }, []);

  const handleLoginSuccess = () => {
    const curr = authService.getCurrentUser();
    if (curr) {
      setUser(curr);
      setActiveRole(curr.user_type);
    }
  };

  const handleLogout = () => {
    authService.logout();
    setUser(null);
    setActiveRole('');
  };

  if (!user) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div
      className="min-h-screen flex flex-col font-sans"
      style={{ background: 'var(--bg-primary)', color: 'var(--text-primary)' }}
    >
      {/* ─── Header ─── */}
      <header
        className="sticky top-0 z-40 backdrop-blur-xl"
        style={{
          background: theme === 'dark' ? 'rgba(11, 15, 25, 0.85)' : 'rgba(255,255,255,0.88)',
          borderBottom: '1px solid var(--border)',
          boxShadow: theme === 'light' ? 'var(--shadow-sm)' : 'none',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div
              className="p-2 rounded-xl"
              style={{
                background: 'rgba(59, 130, 246, 0.1)',
                border: '1px solid rgba(59, 130, 246, 0.2)',
                color: 'var(--accent-primary)',
              }}
            >
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight leading-tight" style={{ color: 'var(--text-primary)' }}>
                HealthClaim Verifier
              </h1>
              <span className="text-[10px] font-mono" style={{ color: 'var(--text-secondary)' }}>
                Blockchain Cryptographic Audit
              </span>
            </div>
          </div>

          {/* Sandbox Role Switcher (Desktop) */}
          <div
            className="hidden md:flex items-center gap-1 p-1 rounded-xl text-[10px] font-semibold"
            style={{
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border)',
            }}
          >
            <span className="px-2 uppercase text-[9px] tracking-wider" style={{ color: 'var(--text-secondary)' }}>
              View:
            </span>
            {[
              { id: 'patient', label: 'Patient', icon: <User className="w-3 h-3" /> },
              { id: 'hospital', label: 'Hospital', icon: <Award className="w-3 h-3" /> },
              { id: 'insurer', label: 'Insurer', icon: <Shield className="w-3 h-3" /> },
              { id: 'admin', label: 'Admin', icon: <Users className="w-3 h-3" /> },
            ].map((role) => (
              <button
                key={role.id}
                onClick={() => setActiveRole(role.id)}
                className="px-3 py-1.5 rounded-lg flex items-center gap-1 transition-all"
                style={
                  activeRole === role.id
                    ? { background: 'var(--accent-primary)', color: '#fff', boxShadow: '0 2px 8px rgba(59,130,246,0.3)' }
                    : { color: 'var(--text-secondary)', cursor: 'pointer' }
                }
              >
                {role.icon}
                {role.label}
              </button>
            ))}
          </div>

          {/* User info + Theme + Logout */}
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex flex-col items-end text-xs">
              <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{user.full_name}</span>
              <span className="text-[10px] font-mono uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                {user.user_type} profile
              </span>
            </div>

            <ThemeToggleButton />

            <button
              onClick={handleLogout}
              className="btn-secondary"
              style={{ padding: '0.45rem', borderRadius: '8px', cursor: 'pointer' }}
              title="Logout"
            >
              <LogOut className="w-4 h-4" style={{ color: 'var(--text-secondary)' }} />
            </button>
          </div>
        </div>
      </header>

      {/* ─── Main Content ─── */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Mobile role select */}
        <div className="md:hidden mb-6 flex flex-col gap-1.5">
          <label className="text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--text-secondary)' }}>
            Select Portal View
          </label>
          <select
            value={activeRole}
            onChange={(e) => setActiveRole(e.target.value)}
            className="input text-xs"
          >
            <option value="patient">Patient Portal</option>
            <option value="hospital">Hospital Portal</option>
            <option value="insurer">Insurer Portal</option>
            <option value="admin">Admin Portal</option>
          </select>
        </div>

        {/* Dashboard mapping */}
        {activeRole === 'patient' && <PatientDashboard currentUser={user} />}
        {activeRole === 'hospital' && <HospitalDashboard currentUser={user} />}
        {activeRole === 'insurer' && <InsurerDashboard />}
        {activeRole === 'admin' && <AdminDashboard />}
      </main>

      {/* ─── Footer ─── */}
      <footer
        className="py-4 text-center text-[10px]"
        style={{
          borderTop: '1px solid var(--border)',
          color: 'var(--text-secondary)',
          background: theme === 'dark' ? 'rgba(11,15,25,0.5)' : 'rgba(255,255,255,0.6)',
        }}
      >
        <span>© 2026 HealthClaim Verifier. Linked to PostgreSQL Cryptographic Chain Validator.</span>
      </footer>
    </div>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AppContent />
        <ToastContainer
          position="bottom-right"
          autoClose={3000}
          theme="colored"
          toastClassName="rounded-xl text-sm font-sans"
        />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
