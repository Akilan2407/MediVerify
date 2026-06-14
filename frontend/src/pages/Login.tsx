import React, { useState } from 'react';
import {
  ShieldCheck,
  Mail,
  Lock,
  UserPlus,
  LogIn,
  Sun,
  Moon,
  User,
  Building2,
  Shield,
  MonitorCog,
  Eye,
  EyeOff,
} from 'lucide-react';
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
  const [showPassword, setShowPassword] = useState(false);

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
      {/* Theme toggle */}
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

      <div className="login-shell w-full max-w-[460px] animate-fade-up min-w-0">
        <div className="card login-panel w-full min-w-0">

          {/* ── Brand header ── */}
          <div className="flex flex-col items-center text-center gap-3">
            <div
              className="p-4 rounded-2xl"
              style={{
                background: 'rgba(59, 130, 246, 0.10)',
                border: '1px solid rgba(59, 130, 246, 0.22)',
                color: 'var(--accent-primary)',
                boxShadow: '0 0 28px rgba(59,130,246,0.12)',
              }}
            >
              <ShieldCheck className="w-10 h-10" />
            </div>
            <div>
              <h1
                className="text-2xl font-bold tracking-tight"
                style={{ color: 'var(--text-primary)', letterSpacing: '-0.01em' }}
              >
                HealthClaim Verifier
              </h1>
              <p
                className="text-sm mt-1"
                style={{ color: 'var(--text-secondary)' }}
              >
                Cryptographic Blockchain Verification &amp; Fraud Diagnostics
              </p>
            </div>
          </div>

          {/* ── Auth form section ── */}
          <div className="login-section min-w-0">
            <h2
              className="text-[11px] font-bold uppercase tracking-widest mb-5"
              style={{ color: 'var(--text-muted)', letterSpacing: '0.10em' }}
            >
              {isRegister ? 'Create Node Account' : 'Authenticate Security Node'}
            </h2>

            <form id="login-auth-form" onSubmit={handleSubmit} className="flex flex-col gap-4">

              {/* Full Name — register only */}
              {isRegister && (
                <div className="flex flex-col gap-1.5">
                  <label
                    className="text-[11px] font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Full Name
                  </label>
                  <input
                    type="text"
                    placeholder="John Doe"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="input"
                  />
                </div>
              )}

              {/* Email */}
              <div className="flex flex-col gap-1.5">
                <label
                  className="text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Email Address
                </label>
                <div className="input-icon-wrap">
                  <input
                    type="email"
                    placeholder="e.g. admin@healthclaim.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input"
                  />
                  <Mail className="w-4 h-4 input-icon" />
                </div>
              </div>

              {/* Password */}
              <div className="flex flex-col gap-1.5">
                <label
                  className="text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Node Password
                </label>
                <div className="input-icon-wrap">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input"
                    style={{ paddingRight: '2.75rem' }}
                  />
                  {/* Lock icon — left side (same as email's Mail icon) */}
                  <Lock className="w-4 h-4 input-icon" />
                  {/* Eye toggle — right side */}
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    title={showPassword ? 'Hide password' : 'Show password'}
                    style={{
                      position: 'absolute',
                      right: '0.75rem',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      padding: '0',
                      display: 'flex',
                      alignItems: 'center',
                      color: 'var(--text-muted)',
                    }}
                  >
                    {showPassword
                      ? <EyeOff className="w-4 h-4" />
                      : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Role selector — register only */}
              {isRegister && (
                <div className="flex flex-col gap-1.5">
                  <label
                    className="text-[11px] font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Node Type (Role)
                  </label>
                  <select
                    value={userType}
                    onChange={(e) => setUserType(e.target.value)}
                    className="input"
                  >
                    <option value="patient">Patient User</option>
                    <option value="hospital">Hospital Provider</option>
                    <option value="insurer">Insurer Adjuster</option>
                    <option value="admin">System Admin</option>
                  </select>
                </div>
              )}
            </form>
          </div>

          {/* ── Submit button ── */}
          <div className="login-action-row flex flex-col gap-3">
            <button
              type="submit"
              form="login-auth-form"
              disabled={isLoading}
              className="btn btn-primary login-submit-btn"
              style={{ opacity: isLoading ? 0.75 : 1 }}
            >
              {isRegister ? <UserPlus className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
              {isLoading ? 'Processing…' : isRegister ? 'Register Node' : 'Verify Credentials'}
            </button>

            <div className="text-center">
              <button
                onClick={() => setIsRegister(!isRegister)}
                className="text-sm font-semibold hover:underline"
                style={{ color: 'var(--accent-primary)', cursor: 'pointer' }}
              >
                {isRegister
                  ? 'Already have an account? Sign In'
                  : "Don't have an account? Register Node"}
              </button>
            </div>
          </div>

          {/* ── Quick-access sandbox ── */}
          <div className="login-section" style={{ paddingTop: '1.5rem' }}>
            <p
              className="text-[11px] font-bold uppercase tracking-widest text-center mb-4"
              style={{ color: 'var(--text-muted)', letterSpacing: '0.10em' }}
            >
              Sandbox Demo Quick Access
            </p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { email: 'patient@healthclaim.com',  label: 'Patient Portal',    icon: User },
                { email: 'hospital@healthclaim.com', label: 'Hospital Provider', icon: Building2 },
                { email: 'insurer@healthclaim.com',  label: 'Insurer Adjuster',  icon: Shield },
                { email: 'admin@healthclaim.com',    label: 'System Admin',      icon: MonitorCog },
              ].map(({ email: roleEmail, label, icon: Icon }) => (
                <button
                  key={roleEmail}
                  onClick={() => handleQuickLogin(roleEmail)}
                  className="quick-login-btn btn-secondary"
                  style={{ cursor: 'pointer' }}
                >
                  <Icon className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-primary)' }} />
                  <span style={{ color: 'var(--text-primary)' }}>{label}</span>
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
