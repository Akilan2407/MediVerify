import React, { useState, useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { ShieldCheck, LogOut, Users, User, Shield, Award, Sun, Moon } from 'lucide-react';
import { authService } from './services/api';
import { Login } from './pages/Login';
import { LandingPage } from './pages/LandingPage';
import { PatientDashboard } from './pages/PatientDashboard';
import { HospitalDashboard } from './pages/HospitalDashboard';
import { InsurerDashboard } from './pages/InsurerDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { User as UserType } from './types';
import { ThemeProvider, useTheme } from './context/ThemeContext';

const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false, retry: 1 } },
});


/* ─── App ─── */
export const AppContent: React.FC = () => {
  const { theme } = useTheme();
  const [user, setUser]             = useState<UserType | null>(null);
  const [activeRole, setActiveRole] = useState<string>('');
  const [showLanding, setShowLanding] = useState<boolean>(true);

  useEffect(() => {
    const curr = authService.getCurrentUser();
    if (curr) {
      setUser(curr);
      setActiveRole(curr.user_type);
      setShowLanding(false); // already logged in, skip landing
    }
  }, []);

  const handleLoginSuccess = () => {
    const curr = authService.getCurrentUser();
    if (curr) { setUser(curr); setActiveRole(curr.user_type); setShowLanding(false); }
  };

  const handleLogout = () => {
    authService.logout();
    setUser(null);
    setActiveRole('');
    setShowLanding(true); // return to landing on logout
  };

  // Show landing page first
  if (showLanding) return <LandingPage onGetStarted={() => setShowLanding(false)} />;

  // Show login if not authenticated
  if (!user) return <Login onLoginSuccess={handleLoginSuccess} onBack={() => setShowLanding(true)} />;

  const portalRoles = [
    { id: 'patient',  label: 'Patient',  icon: <User   className="w-3.5 h-3.5" /> },
    { id: 'hospital', label: 'Hospital', icon: <Award  className="w-3.5 h-3.5" /> },
    { id: 'insurer',  label: 'Insurer',  icon: <Shield className="w-3.5 h-3.5" /> },
    { id: 'admin',    label: 'Admin',    icon: <Users  className="w-3.5 h-3.5" /> },
  ];

  return (
    <div
      className="min-h-screen flex flex-col font-sans"
      style={{ background: 'var(--bg-primary)', color: 'var(--text-primary)' }}
    >

      {/* ════════════════════════════════════════════════════════════
          NAVIGATION HEADER (BINKE STYLE)
      ════════════════════════════════════════════════════════════ */}
      <header
        className="sticky top-0 z-40"
        style={{
          background: 'var(--bg-elevated)',
          borderBottom: '1px solid var(--border)',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <div
          style={{
            maxWidth: '1280px',
            margin: '0 auto',
            padding: '0 2rem',
            minHeight: '80px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1.5rem',
          }}
        >

          {/* ══ ZONE 1 — Logo (LEFT) ══ */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexShrink: 0 }}>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                background: 'var(--accent-primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                boxShadow: 'var(--shadow-xs)',
              }}
            >
              <ShieldCheck style={{ width: '1.5rem', height: '1.5rem' }} />
            </div>
            <span
              style={{
                fontSize: '1.5rem',
                fontWeight: 800,
                color: 'var(--text-primary)',
                letterSpacing: '-0.02em',
              }}
            >
              MediVerify
            </span>
          </div>

          {/* ══ ZONE 2 — Portal Switcher (CENTER) ══ */}
          <div className="hidden md:flex" style={{ flex: 1, justifyContent: 'center' }}>
            <nav style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
              {portalRoles.map((role) => (
                <button
                  key={role.id}
                  onClick={() => setActiveRole(role.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.5rem 0',
                    fontSize: '0.9rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    border: 'none',
                    background: 'transparent',
                    color: activeRole === role.id ? 'var(--accent-primary)' : 'var(--text-secondary)',
                    borderBottom: activeRole === role.id ? '2px solid var(--accent-primary)' : '2px solid transparent',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {role.icon}
                  {role.label}
                </button>
              ))}
            </nav>
          </div>

          {/* ══ ZONE 3 — User Info + Actions (RIGHT) ══ */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexShrink: 0 }}>
            {/* User Profile Info */}
            <div className="hidden lg:flex" style={{ flexDirection: 'column', alignItems: 'flex-end' }}>
              <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>
                {user.full_name}
              </span>
              <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--accent-primary)', textTransform: 'uppercase' }}>
                {user.user_type} Portal
              </span>
            </div>



            <button
              onClick={handleLogout}
              className="btn btn-primary"
              style={{ padding: '0.5rem 1rem', borderRadius: '8px' }}
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>

        </div>
      </header>

      {/* ─── Main Content ─── */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Mobile portal dropdown */}
        <div className="md:hidden mb-6 flex flex-col gap-1.5">
          <label
            className="text-[10px] font-bold uppercase tracking-widest"
            style={{ color: 'var(--text-secondary)' }}
          >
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

        {/* Dashboard routing */}
        {activeRole === 'patient'  && <PatientDashboard  currentUser={user} />}
        {activeRole === 'hospital' && <HospitalDashboard currentUser={user} />}
        {activeRole === 'insurer'  && <InsurerDashboard />}
        {activeRole === 'admin'    && <AdminDashboard />}
      </main>

      {/* ─── Footer ─── */}
      <footer
        style={{
          padding: '1rem 1.5rem',
          textAlign: 'center',
          fontSize: '0.72rem',
          borderTop: '1px solid var(--border)',
          color: 'var(--text-muted)',
          background: theme === 'dark' ? 'rgba(11,15,25,0.5)' : 'rgba(255,255,255,0.6)',
        }}
      >
        © 2026 HealthClaim Verifier · PostgreSQL Cryptographic Chain Validator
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
