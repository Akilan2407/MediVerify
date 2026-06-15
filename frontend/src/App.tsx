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

/* ─── Theme Toggle ─── */
const ThemeToggleButton: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      onClick={toggleTheme}
      id="theme-toggle-btn"
      title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      style={{
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        width: '2.25rem', height: '2.25rem', borderRadius: '9px',
        border: '1px solid var(--border)', background: 'var(--bg-elevated)',
        cursor: 'pointer', color: 'var(--text-secondary)', flexShrink: 0,
      }}
    >
      {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
    </button>
  );
};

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
          NAVIGATION HEADER
          CSS Grid: 3 independent zones that NEVER overlap.

          ┌────────────────────────────────────────────────────────┐
          │  [🛡  HealthClaim Verifier]  [Portal Switcher]  [🌙 ↪] │
          │        LEFT (logo)               CENTER          RIGHT  │
          └────────────────────────────────────────────────────────┘
      ════════════════════════════════════════════════════════════ */}
      <header
        className="sticky top-0 z-40 backdrop-blur-xl"
        style={{
          background: theme === 'dark'
            ? 'rgba(11,15,25,0.92)'
            : 'rgba(255,255,255,0.94)',
          borderBottom: '1px solid var(--border)',
          boxShadow: theme === 'light'
            ? '0 1px 12px rgba(13,13,26,0.08)'
            : '0 1px 0 rgba(124,58,237,0.12)',
        }}
      >
        <div
          style={{
            maxWidth: '1280px',
            margin: '0 auto',
            padding: '0 2rem',
            minHeight: '72px',
            display: 'grid',
            /* auto = shrink-wrap the content; 1fr = fills remaining space */
            gridTemplateColumns: 'auto 1fr auto',
            alignItems: 'center',
            gap: '1.5rem',
          }}
        >

          {/* ══ ZONE 1 — Logo + Brand Name (LEFT) ══ */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              /* Generous gap between the shield icon and the text */
              gap: '1rem',
              flexShrink: 0,
            }}
          >
            {/* Shield icon container */}
            <div
              style={{
                padding: '0.6rem',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, rgba(124,58,237,0.24) 0%, rgba(109,40,217,0.14) 100%)',
                border: '1px solid rgba(124,58,237,0.40)',
                boxShadow: '0 0 20px rgba(124,58,237,0.22), inset 0 1px 0 rgba(255,255,255,0.08)',
                color: '#a78bfa',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <ShieldCheck style={{ width: '1.5rem', height: '1.5rem' }} />
            </div>

            {/* Brand text — good gap maintained via the parent gap: 1rem */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              <span
                style={{
                  fontSize: '1.1rem',
                  fontWeight: 800,
                  letterSpacing: '-0.025em',
                  lineHeight: 1,
                  whiteSpace: 'nowrap',
                  background: 'linear-gradient(90deg, #c4b5fd 0%, #a78bfa 45%, #7C3AED 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                }}
              >
                HealthClaim Verifier
              </span>
              <span
                style={{
                  fontSize: '0.62rem',
                  fontFamily: "'JetBrains Mono', monospace",
                  fontWeight: 500,
                  color: 'var(--text-muted)',
                  letterSpacing: '0.07em',
                  textTransform: 'uppercase',
                  whiteSpace: 'nowrap',
                }}
              >
                Blockchain · Cryptographic Audit
              </span>
            </div>
          </div>

          {/* ══ ZONE 2 — Portal Switcher (CENTER) ══ */}
          <div
            className="hidden md:flex"
            style={{ justifyContent: 'center', minWidth: 0, overflow: 'hidden' }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.2rem',
                padding: '0.3rem',
                borderRadius: '14px',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border)',
                overflowX: 'auto',
                scrollbarWidth: 'none',
                maxWidth: '100%',
              }}
            >
              <span
                style={{
                  padding: '0 0.65rem',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.09em',
                  color: 'var(--text-muted)',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                Portal:
              </span>

              {portalRoles.map((role) => (
                <button
                  key={role.id}
                  onClick={() => setActiveRole(role.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    padding: '0.48rem 1rem',
                    borderRadius: '10px',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    cursor: 'pointer',
                    border: 'none',
                    flexShrink: 0,
                    transition: 'all 0.16s ease',
                    ...(activeRole === role.id
                      ? {
                          background: 'var(--accent-primary)',
                          color: '#fff',
                          boxShadow: '0 2px 12px rgba(124,58,237,0.42)',
                        }
                      : {
                          background: 'transparent',
                          color: 'var(--text-secondary)',
                        }
                    ),
                  }}
                >
                  {role.icon}
                  {role.label}
                </button>
              ))}
            </div>
          </div>

          {/* ══ ZONE 3 — User Info + Theme + Logout (RIGHT) ══ */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.65rem',
              flexShrink: 0,
            }}
          >
            {/* User name + role — visible on large screens */}
            <div
              className="hidden lg:flex"
              style={{ flexDirection: 'column', alignItems: 'flex-end', gap: '2px' }}
            >
              <span
                style={{
                  fontSize: '0.9rem',
                  fontWeight: 700,
                  color: 'var(--text-primary)',
                  whiteSpace: 'nowrap',
                  lineHeight: 1,
                }}
              >
                {user.full_name}
              </span>
              <span
                style={{
                  fontSize: '0.64rem',
                  fontFamily: "'JetBrains Mono', monospace",
                  fontWeight: 500,
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                  color: 'var(--text-muted)',
                  whiteSpace: 'nowrap',
                }}
              >
                {user.user_type} · profile
              </span>
            </div>

            {/* Vertical divider */}
            <div
              className="hidden lg:block"
              style={{
                width: '1px',
                height: '30px',
                background: 'var(--border)',
                flexShrink: 0,
              }}
            />

            {/* Theme toggle */}
            <ThemeToggleButton />

            {/* Logout */}
            <button
              onClick={handleLogout}
              title="Logout"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '2.25rem',
                height: '2.25rem',
                borderRadius: '9px',
                border: '1px solid var(--border)',
                background: 'var(--bg-elevated)',
                cursor: 'pointer',
                color: 'var(--text-secondary)',
                flexShrink: 0,
              }}
            >
              <LogOut className="w-4 h-4" />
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
