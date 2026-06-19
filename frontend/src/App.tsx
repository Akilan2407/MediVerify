import React, { useState, useCallback } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useNavigate, useLocation } from 'react-router-dom';
import { authService } from './services/api';
import { ThemeProvider } from './context/ThemeContext';
import { Navbar } from './components/navigation/Navbar';
import { AppRouter } from './router/AppRouter';
import { User } from './types';

const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false, retry: 1 } },
});

// ─────────────────────────────────────────────────────────────────────────────
// AppContent — rendered inside ThemeProvider + QueryClientProvider + BrowserRouter
// ─────────────────────────────────────────────────────────────────────────────
const AppContent: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Auth state — seeded from localStorage on first render
  const [user, setUser] = useState<User | null>(() => authService.getCurrentUser());

  /**
   * Called by AppRouter → Login after a successful authentication.
   * Re-reads the user from localStorage and navigates to their dashboard.
   */
  const handleLoginSuccess = useCallback(() => {
    const curr = authService.getCurrentUser();
    if (curr) {
      setUser(curr);
      navigate(`/dashboard/${curr.user_type}`, { replace: true });
    }
  }, [navigate]);

  /**
   * Called by Navbar → Logout button.
   * Clears auth state; Navbar itself calls navigate('/') after this.
   */
  const handleLogout = useCallback(() => {
    setUser(null);
  }, []);

  // Routes where the app-shell Navbar should NOT appear
  // (landing page '/' and login page '/login' have their own headers)
  const hideNavbar =
    location.pathname === '/' || location.pathname === '/login';

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
        fontFamily: 'var(--font-sans, sans-serif)',
      }}
    >
      {/* ── Application Navbar (post-auth only) ── */}
      {!hideNavbar && user && (
        <Navbar user={user} onLogout={handleLogout} />
      )}

      {/* ── Page Content via Router ── */}
      <main
        style={{
          flex: 1,
          // Add top padding only when Navbar is visible so content isn't hidden
          paddingTop: !hideNavbar && user ? '0' : undefined,
        }}
      >
        <AppRouter onLoginSuccess={handleLoginSuccess} />
      </main>

      {/* ── Footer ── */}
      {!hideNavbar && user && (
        <footer
          style={{
            padding: '1rem 1.5rem',
            textAlign: 'center',
            fontSize: '0.72rem',
            borderTop: '1px solid var(--border)',
            color: 'var(--text-muted)',
            background: 'var(--bg-elevated)',
          }}
        >
          © 2026 MediVerify · PostgreSQL Cryptographic Chain Validator
        </footer>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// App — root component
// ThemeProvider and QueryClientProvider are kept here.
// BrowserRouter is in main.tsx (must be the outermost wrapper).
// ─────────────────────────────────────────────────────────────────────────────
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
