import React, { useState } from 'react';
import { ShieldCheck, Mail, Lock, UserPlus, LogIn, Sun, Moon } from 'lucide-react';
import { authService } from '../services/api';
import { toast } from 'react-toastify';
import { useTheme } from '../context/ThemeContext';

interface LoginProps {
  onLoginSuccess: () => void;
}

export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const { theme, toggleTheme } = useTheme();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [userType, setUserType] = useState('patient');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.warning('Please enter your email and password.');
      return;
    }

    setIsLoading(true);
    try {
      if (isRegister) {
        if (!fullName) {
          toast.warning('Please enter your full name.');
          setIsLoading(false);
          return;
        }
        await authService.register(email, password, userType, fullName);
        toast.success('Registration successful!');
      } else {
        await authService.login(email, password);
        toast.success('Login successful!');
      }
      onLoginSuccess();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Authentication failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickLogin = async (roleEmail: string) => {
    setIsLoading(true);
    try {
      await authService.login(roleEmail, 'password');
      toast.success(`Logged in as ${roleEmail.split('@')[0].toUpperCase()}`);
      onLoginSuccess();
    } catch {
      toast.error('Quick access failed. Confirm database seed credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 py-12"
      style={{ background: 'var(--bg-primary)' }}
    >
      {/* Theme toggle — top right */}
      <button
        onClick={toggleTheme}
        id="login-theme-toggle"
        title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        className="btn-secondary"
        style={{
          position: 'fixed',
          top: '1.25rem',
          right: '1.25rem',
          zIndex: 50,
          padding: '0.6rem',
          borderRadius: '10px',
          cursor: 'pointer',
        }}
      >
        {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>

      {/* Centered container — max 420px */}
      <div className="w-full max-w-[420px] animate-fade-up min-w-0">
        {/* Prevent any child from causing horizontal overflow */}
        <div className="w-full overflow-hidden min-w-0">
          {/* ─── Brand Header ─── */}
          <div className="flex flex-col items-center text-center mb-8">
            <div
              className="p-4 rounded-2xl mb-4"
              style={{
                background: 'rgba(59, 130, 246, 0.1)',
                border: '1px solid rgba(59, 130, 246, 0.2)',
                color: 'var(--accent-primary)',
              }}
            >
              <ShieldCheck className="w-9 h-9" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              HealthClaim Verifier
            </h1>
            <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
              Cryptographic Blockchain Verification &amp; Fraud Diagnostics
            </p>
          </div>

          {/* ─── Login Form Card ─── */}
          <div className="card mb-5 min-w-0 overflow-hidden" style={{ padding: '1.6rem' }}>
            <h2

              className="text-sm font-bold uppercase tracking-widest mb-6"
              style={{ color: 'var(--text-secondary)' }}
            >
              {isRegister ? 'Create Node Account' : 'Authenticate Security Node'}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-6">
              {isRegister && (
                <div className="flex flex-col gap-2">
                  <label
                    className="text-[12px] font-semibold uppercase tracking-wide"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Full Name
                  </label>
                  <input
                    type="text"
                    placeholder="John Doe"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="input text-base"
                  />
                </div>
              )}

              <div className="flex flex-col gap-2">
                <label
                  className="text-[12px] font-semibold uppercase tracking-wide"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Email Address
                </label>
                <div className="relative w-full min-w-0">
                  <input
                    type="email"
                    placeholder="e.g. admin@healthclaim.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input text-base"
                    style={{ paddingLeft: '2.25rem' }}
                  />
                  <Mail
                    className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--text-secondary)' }}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label
                  className="text-[12px] font-semibold uppercase tracking-wide"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Node Password
                </label>
                <div className="relative w-full min-w-0">
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input text-base"
                    style={{ paddingLeft: '2.25rem' }}
                  />
                  <Lock
                    className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2"
                    style={{ color: 'var(--text-secondary)' }}
                  />
                </div>
              </div>

              {isRegister && (
                <div className="flex flex-col gap-2">
                  <label
                    className="text-[12px] font-semibold uppercase tracking-wide"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Node Type (Role)
                  </label>
                  <select
                    value={userType}
                    onChange={(e) => setUserType(e.target.value)}
                    className="input text-base"
                  >
                    <option value="patient">Patient User</option>
                    <option value="hospital">Hospital Provider</option>
                    <option value="insurer">Insurer Adjuster</option>
                    <option value="admin">System Admin</option>
                  </select>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="btn btn-primary w-full text-base font-semibold gap-2 mt-3"
                style={{ padding: '0.8rem 1rem', boxShadow: '0 4px 14px rgba(59,130,246,0.25)' }}
              >
                {isRegister ? <UserPlus className="w-5 h-5" /> : <LogIn className="w-5 h-5" />}
                {isLoading ? 'Processing...' : isRegister ? 'Register' : 'Verify Credentials'}
              </button>
            </form>

            {/* Toggle form link */}
            <div className="mt-6 text-center">
              <button
                onClick={() => setIsRegister(!isRegister)}
                className="text-xs hover:underline"
                style={{ color: 'var(--accent-primary)' }}
              >
                {isRegister ? 'Already have an account? Sign In' : "Don't have an account? Register Node"}
              </button>
            </div>
          </div>

          {/* ─── Quick Access ─── */}
          <div className="card" style={{ padding: '1.5rem' }}>
            <p
              className="text-[10px] font-bold uppercase tracking-widest text-center mb-4"
              style={{ color: 'var(--text-secondary)' }}
            >
              🔒 Sandbox Demo Quick Access
            </p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { email: 'patient@healthclaim.com', label: '👤 Patient Portal' },
                { email: 'hospital@healthclaim.com', label: '🏥 Hospital Provider' },
                { email: 'insurer@healthclaim.com', label: '🛡️ Insurer Adjuster' },
                { email: 'admin@healthclaim.com', label: '💻 System Admin' },
              ].map(({ email: roleEmail, label }) => (
                <button
                  key={roleEmail}
                  onClick={() => handleQuickLogin(roleEmail)}
                  className="btn-secondary text-sm text-left"
                  style={{
                    padding: '0.75rem 0.9rem',
                    borderRadius: '10px',
                    cursor: 'pointer',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;

