import React, { useState, useRef, useEffect } from 'react';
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
  Cpu,
  Eye,
  EyeOff,
} from 'lucide-react';
import { authService } from '../services/api';
import { toast } from 'react-toastify';
import { useTheme } from '../context/ThemeContext';

/* ─── Role definitions ─── */
const ROLES = [
  {
    id: 'patient',
    label: 'Patient',
    icon: User,
    accent: '#10B981',
    fill: 'rgba(16,185,129,0.15)',
    border: 'rgba(16,185,129,0.4)',
    description: 'View & track your medical bills',
  },
  {
    id: 'hospital',
    label: 'Hospital',
    icon: Building2,
    accent: '#0EA5E9',
    fill: 'rgba(14,165,233,0.15)',
    border: 'rgba(14,165,233,0.4)',
    description: 'Submit & verify patient bills',
  },
  {
    id: 'insurer',
    label: 'Insurer',
    icon: Shield,
    accent: '#F59E0B',
    fill: 'rgba(245,158,11,0.15)',
    border: 'rgba(245,158,11,0.4)',
    description: 'Adjudicate claims with confidence',
  },
  {
    id: 'admin',
    label: 'Admin',
    icon: Cpu,
    accent: '#7C3AED',
    fill: 'rgba(124,58,237,0.15)',
    border: 'rgba(124,58,237,0.4)',
    description: 'Monitor the entire network',
  },
] as const;

type RoleId = typeof ROLES[number]['id'];

interface LoginProps {
  onLoginSuccess: () => void;
  onBack?: () => void;
}

export const Login: React.FC<LoginProps> = ({ onLoginSuccess, onBack }) => {
  const { theme, toggleTheme } = useTheme();
  const [isRegister, setIsRegister]     = useState(false);
  const [email, setEmail]               = useState('');
  const [password, setPassword]         = useState('');
  const [fullName, setFullName]         = useState('');
  const [userType, setUserType]         = useState<RoleId>('patient');
  const [isLoading, setIsLoading]       = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Slider state
  const sliderRef   = useRef<HTMLDivElement>(null);
  const [thumbLeft, setThumbLeft] = useState(0);

  const activeIndex = ROLES.findIndex((r) => r.id === userType);
  const activeRole  = ROLES[activeIndex];

  /* Compute slider thumb position whenever active role changes */
  useEffect(() => {
    if (!sliderRef.current) return;
    const containerW = sliderRef.current.offsetWidth;
    const step = containerW / ROLES.length;
    setThumbLeft(activeIndex * step);
  }, [activeIndex]);

  const handleRoleChange = (id: RoleId) => setUserType(id);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.warning('Please enter your email and password.');
      return;
    }
    setIsLoading(true);
    try {
      if (isRegister) {
        if (!fullName) { toast.warning('Please enter your full name.'); setIsLoading(false); return; }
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

  return (
    <div
      style={{
        height: '100vh',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '0 1rem',
        background: 'var(--bg-primary)',
      }}
    >
      {/* Ambient blob */}
      <div
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 0,
          background: `radial-gradient(ellipse 60% 55% at 20% 30%, ${activeRole.fill}, transparent 65%),
                       radial-gradient(ellipse 45% 40% at 80% 75%, rgba(124,58,237,0.07), transparent 60%)`,
          transition: 'background 0.5s ease',
        }}
      />

      {/* Inline keyframes */}
      <style>{`
        @keyframes fadeUp {
          from { opacity:0; transform:translateY(14px); }
          to   { opacity:1; transform:translateY(0); }
        }
        .login-card { animation: fadeUp 0.45s ease both; }
        .role-thumb {
          transition: left 0.3s cubic-bezier(0.34,1.56,0.64,1),
                      background 0.3s ease,
                      box-shadow 0.3s ease;
        }
        .role-btn { transition: color 0.2s ease; }
      `}</style>

      {/* Theme toggle */}
      <button
        onClick={toggleTheme}
        id="login-theme-toggle"
        title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        style={{
          position: 'fixed',
          top: '1.25rem',
          right: '1.25rem',
          zIndex: 50,
          padding: '0.6rem',
          borderRadius: '10px',
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border)',
          cursor: 'pointer',
          color: 'var(--text-secondary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>

      {/* Card */}
      <div className="login-card w-full min-w-0" style={{ position: 'relative', zIndex: 1, maxWidth: '420px' }}>
        <div
          className="card login-panel w-full min-w-0"
          style={{
            borderTop: `2px solid ${activeRole.accent}`,
            boxShadow: `0 24px 64px rgba(0,0,0,0.45), 0 0 0 1px ${activeRole.border}`,
            transition: 'border-color 0.35s ease, box-shadow 0.35s ease',
            padding: '1.1rem 1.25rem',
          }}
        >

          {/* ── Back to Home ── */}
          {onBack && (
            <button
              onClick={onBack}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.35rem',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: 'var(--text-muted)',
                fontSize: '0.78rem',
                fontWeight: 600,
                marginBottom: '1.25rem',
                padding: '0',
                letterSpacing: '0.01em',
                transition: 'color 0.15s ease',
              }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.color = activeRole.accent)}
              onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.color = 'var(--text-muted)')}
            >
              ← Back to Home
            </button>
          )}

          {/* ── Brand header ── */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div
              style={{
                padding: '0.6rem',
                borderRadius: '12px',
                background: activeRole.fill,
                border: `1px solid ${activeRole.border}`,
                color: activeRole.accent,
                boxShadow: `0 0 20px ${activeRole.fill}`,
                transition: 'all 0.35s ease',
                flexShrink: 0,
              }}
            >
              <ShieldCheck style={{ width: '22px', height: '22px' }} />
            </div>
            <div>
              <h1
                style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em', lineHeight: 1 }}
              >
                MediVerify
              </h1>
              <p style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                Cryptographic Blockchain · Medical Ledger
              </p>
            </div>
          </div>

          {/* ══ LOGIN AS — Role Slider ══ */}
          <div style={{ marginTop: '1rem' }}>
            <p
              style={{
                fontSize: '0.64rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.10em',
                color: 'var(--text-muted)',
                marginBottom: '0.45rem',
              }}
            >
              Login as
            </p>

            {/* Slider track */}
            <div
              ref={sliderRef}
              style={{
                position: 'relative',
                display: 'flex',
                borderRadius: '14px',
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border)',
                padding: '4px',
                overflow: 'hidden',
              }}
            >
              {/* Sliding thumb */}
              <div
                className="role-thumb"
                style={{
                  position: 'absolute',
                  top: '4px',
                  bottom: '4px',
                  left: `calc(${thumbLeft}px + 4px)`,
                  width: `calc(${100 / ROLES.length}% - 8px)`,
                  borderRadius: '10px',
                  background: `linear-gradient(135deg, ${activeRole.accent}CC, ${activeRole.accent}99)`,
                  boxShadow: `0 4px 14px ${activeRole.accent}55`,
                  zIndex: 0,
                }}
              />

              {/* Role buttons */}
              {ROLES.map((role) => {
                const Icon    = role.icon;
                const isActive = role.id === userType;
                return (
                  <button
                    key={role.id}
                    type="button"
                    className="role-btn"
                    onClick={() => handleRoleChange(role.id)}
                    style={{
                      flex: 1,
                      position: 'relative',
                      zIndex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '3px',
                      padding: '0.4rem 0.2rem',
                      borderRadius: '10px',
                      border: 'none',
                      background: 'transparent',
                      cursor: 'pointer',
                      color: isActive ? '#fff' : 'var(--text-muted)',
                      fontWeight: isActive ? 700 : 500,
                    }}
                  >
                    <Icon style={{ width: '14px', height: '14px', flexShrink: 0 }} />
                    <span style={{ fontSize: '0.65rem', letterSpacing: '0.02em', whiteSpace: 'nowrap' }}>
                      {role.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Role description badge */}
            <div
              style={{
                marginTop: '0.4rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.35rem 0.7rem',
                borderRadius: '7px',
                background: activeRole.fill,
                border: `1px solid ${activeRole.border}`,
                transition: 'all 0.3s ease',
              }}
            >
              {React.createElement(activeRole.icon, {
                style: { width: '13px', height: '13px', color: activeRole.accent, flexShrink: 0 },
              })}
              <span style={{ fontSize: '0.7rem', color: activeRole.accent, fontWeight: 600 }}>
                {activeRole.description}
              </span>
            </div>
          </div>

          {/* ── Auth form section ── */}
          <div className="login-section min-w-0" style={{ marginTop: '0.85rem' }}>
            <h2
              style={{ fontSize: '0.62rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.10em', color: 'var(--text-muted)', marginBottom: '0.6rem' }}
            >
              {isRegister ? 'Create Account' : 'Authenticate'}
            </h2>

            <form id="login-auth-form" onSubmit={handleSubmit} className="flex flex-col" style={{ gap: '0.6rem' }}>

              {/* Full Name — register only */}
              {isRegister && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <label style={{ fontSize: '0.62rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-secondary)' }}>
                    Full Name
                  </label>
                  <input
                    type="text"
                    placeholder="John Doe"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="input"
                    style={{ padding: '0.55rem 0.85rem', fontSize: '0.83rem' }}
                  />
                </div>
              )}

              {/* Email */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '0.62rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-secondary)' }}>
                  Email Address
                </label>
                <div className="input-icon-wrap">
                  <input
                    type="email"
                    placeholder="e.g. user@mediverify.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input"
                    style={{ padding: '0.55rem 0.85rem 0.55rem 2.75rem', fontSize: '0.83rem', borderColor: email ? activeRole.border : undefined }}
                  />
                  <Mail className="w-4 h-4 input-icon" />
                </div>
              </div>

              {/* Password */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '0.62rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-secondary)' }}>
                  Password
                </label>
                <div className="input-icon-wrap">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input"
                    style={{ padding: '0.55rem 2.75rem 0.55rem 2.75rem', fontSize: '0.83rem' }}
                  />
                  <Lock className="w-4 h-4 input-icon" />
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
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Role selector — register only (hidden when using slider, slider already sets it) */}
              {isRegister && (
                <input type="hidden" value={userType} />
              )}
            </form>
          </div>

          {/* ── Submit button ── */}
          <div className="login-action-row flex flex-col" style={{ marginTop: '0.85rem', gap: '0.6rem' }}>
            <button
              type="submit"
              form="login-auth-form"
              disabled={isLoading}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                padding: '0.65rem 1.25rem',
                borderRadius: '10px',
                background: `linear-gradient(135deg, ${activeRole.accent}, ${activeRole.accent}bb)`,
                color: '#fff',
                fontSize: '0.85rem',
                fontWeight: 700,
                border: 'none',
                cursor: isLoading ? 'not-allowed' : 'pointer',
                opacity: isLoading ? 0.75 : 1,
                boxShadow: `0 6px 22px ${activeRole.accent}44, inset 0 1px 0 rgba(255,255,255,0.15)`,
                transition: 'all 0.3s ease',
                letterSpacing: '0.01em',
              }}
              onMouseEnter={(e) => {
                if (!isLoading)
                  (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-1px)';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(0)';
              }}
            >
              {isRegister ? <UserPlus className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
              {isLoading
                ? 'Processing…'
                : isRegister
                ? `Register as ${activeRole.label}`
                : `Sign In as ${activeRole.label}`}
            </button>

            <div className="text-center">
              <button
                type="button"
                onClick={() => setIsRegister(!isRegister)}
                style={{ fontSize: '0.78rem', fontWeight: 600, color: activeRole.accent, cursor: 'pointer', transition: 'color 0.3s ease', background: 'none', border: 'none' }}
              >
                {isRegister
                  ? 'Already have an account? Sign In'
                  : "Don't have an account? Register"}
              </button>
            </div>
          </div>

        </div>

        {/* Subtle role indicator below card */}
        <div
          style={{
            marginTop: '0.6rem',
            textAlign: 'center',
            fontSize: '0.65rem',
            color: 'var(--text-muted)',
            fontFamily: 'JetBrains Mono, monospace',
            letterSpacing: '0.05em',
          }}
        >
          role://
          <span style={{ color: activeRole.accent, fontWeight: 700, transition: 'color 0.3s ease' }}>
            {activeRole.id}
          </span>
          @mediverify · blockchain secured
        </div>
      </div>
    </div>
  );
};

export default Login;
