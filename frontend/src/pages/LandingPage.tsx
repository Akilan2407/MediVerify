import React, { useEffect, useRef, useState } from 'react';
import {
  ShieldCheck,
  Lock,
  Zap,
  Database,
  FileSearch,
  Users,
  ArrowRight,
  CheckCircle2,
  Globe,
  Activity,
  ChevronDown,
  Sun,
  Moon,
  Hash,
  Link,
  Eye,
  AlertTriangle,
  BarChart3,
  Cpu,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface LandingPageProps {
  onGetStarted: () => void;
}

/* ─── Animated Counter ─── */
const AnimatedCounter: React.FC<{ end: number; suffix?: string; duration?: number }> = ({
  end,
  suffix = '',
  duration = 2000,
}) => {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started.current) {
          started.current = true;
          const startTime = performance.now();
          const tick = (now: number) => {
            const progress = Math.min((now - startTime) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setCount(Math.round(eased * end));
            if (progress < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }
      },
      { threshold: 0.5 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [end, duration]);

  return (
    <span ref={ref}>
      {count.toLocaleString()}
      {suffix}
    </span>
  );
};

/* ─── Floating Particle ─── */
const Particle: React.FC<{ style: React.CSSProperties }> = ({ style }) => (
  <div
    style={{
      position: 'absolute',
      width: '4px',
      height: '4px',
      borderRadius: '50%',
      background: 'rgba(124,58,237,0.5)',
      animation: 'floatParticle 6s ease-in-out infinite',
      ...style,
    }}
  />
);

/* ─── Feature Card ─── */
const FeatureCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  accent: string;
  delay?: number;
}> = ({ icon, title, description, accent, delay = 0 }) => (
  <div
    className="card"
    style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '1rem',
      animation: `fadeSlideUp 0.6s ease both`,
      animationDelay: `${delay}ms`,
      cursor: 'default',
      borderTop: `2px solid ${accent}`,
    }}
  >
    <div
      style={{
        width: '48px',
        height: '48px',
        borderRadius: '14px',
        background: `${accent}18`,
        border: `1px solid ${accent}40`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: accent,
        boxShadow: `0 0 20px ${accent}20`,
        flexShrink: 0,
      }}
    >
      {icon}
    </div>
    <div>
      <h3
        style={{
          fontSize: '1rem',
          fontWeight: 700,
          color: 'var(--text-primary)',
          marginBottom: '0.5rem',
          letterSpacing: '-0.01em',
        }}
      >
        {title}
      </h3>
      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
        {description}
      </p>
    </div>
  </div>
);

/* ─── Role Card ─── */
const RoleCard: React.FC<{
  icon: React.ReactNode;
  role: string;
  description: string;
  perks: string[];
  accent: string;
  onLogin: () => void;
}> = ({ icon, role, description, perks, accent, onLogin }) => (
  <div
    className="card"
    style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '1.25rem',
      borderLeft: `3px solid ${accent}`,
      transition: 'all 0.2s ease',
    }}
    onMouseEnter={(e) => {
      (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-4px)';
      (e.currentTarget as HTMLDivElement).style.boxShadow = `0 16px 48px ${accent}22`;
    }}
    onMouseLeave={(e) => {
      (e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)';
      (e.currentTarget as HTMLDivElement).style.boxShadow = '';
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
      <div
        style={{
          width: '44px',
          height: '44px',
          borderRadius: '12px',
          background: `${accent}18`,
          border: `1px solid ${accent}40`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: accent,
          flexShrink: 0,
        }}
      >
        {icon}
      </div>
      <div>
        <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)' }}>
          {role}
        </div>
        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{description}</div>
      </div>
    </div>
    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
      {perks.map((perk) => (
        <li
          key={perk}
          style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', fontSize: '0.82rem', color: 'var(--text-secondary)' }}
        >
          <CheckCircle2 style={{ width: '14px', height: '14px', color: accent, flexShrink: 0 }} />
          {perk}
        </li>
      ))}
    </ul>
    <button
      onClick={onLogin}
      style={{
        marginTop: 'auto',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0.45rem',
        padding: '0.65rem 1.25rem',
        borderRadius: '10px',
        border: `1px solid ${accent}40`,
        background: `${accent}14`,
        color: accent,
        fontSize: '0.82rem',
        fontWeight: 700,
        cursor: 'pointer',
        transition: 'all 0.18s ease',
        letterSpacing: '0.02em',
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLButtonElement).style.background = accent;
        (e.currentTarget as HTMLButtonElement).style.color = '#fff';
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLButtonElement).style.background = `${accent}14`;
        (e.currentTarget as HTMLButtonElement).style.color = accent;
      }}
    >
      Access Portal <ArrowRight style={{ width: '14px', height: '14px' }} />
    </button>
  </div>
);

/* ─── How It Works Step ─── */
const StepCard: React.FC<{ step: number; title: string; description: string; icon: React.ReactNode }> = ({
  step,
  title,
  description,
  icon,
}) => (
  <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'flex-start' }}>
    <div style={{ position: 'relative', flexShrink: 0 }}>
      <div
        style={{
          width: '52px',
          height: '52px',
          borderRadius: '14px',
          background: 'linear-gradient(135deg,rgba(124,58,237,0.2),rgba(109,40,217,0.1))',
          border: '1px solid rgba(124,58,237,0.35)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#a78bfa',
          boxShadow: '0 0 24px rgba(124,58,237,0.18)',
        }}
      >
        {icon}
      </div>
      <div
        style={{
          position: 'absolute',
          top: '-8px',
          right: '-8px',
          width: '22px',
          height: '22px',
          borderRadius: '50%',
          background: 'linear-gradient(135deg,#7C3AED,#6D28D9)',
          color: '#fff',
          fontSize: '0.68rem',
          fontWeight: 800,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 2px 8px rgba(124,58,237,0.4)',
        }}
      >
        {step}
      </div>
    </div>
    <div>
      <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
        {title}
      </h4>
      <p style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
        {description}
      </p>
    </div>
  </div>
);

/* ─── Blockchain Block Visual ─── */
const BlockchainVisual: React.FC = () => {
  const blocks = ['Genesis', 'Block #1', 'Block #2', 'Block #3'];
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0',
        overflowX: 'auto',
        padding: '1rem 0',
        scrollbarWidth: 'none',
      }}
    >
      {blocks.map((label, i) => (
        <React.Fragment key={label}>
          <div
            style={{
              minWidth: '110px',
              padding: '0.75rem',
              borderRadius: '12px',
              background: i === 0
                ? 'linear-gradient(135deg,rgba(16,185,129,0.15),rgba(16,185,129,0.05))'
                : 'var(--bg-elevated)',
              border: `1px solid ${i === 0 ? 'rgba(16,185,129,0.35)' : 'var(--border)'}`,
              textAlign: 'center',
              animation: `fadeSlideUp 0.5s ease both`,
              animationDelay: `${i * 120}ms`,
            }}
          >
            <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace', marginBottom: '0.3rem' }}>
              {label}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              <div
                style={{
                  fontSize: '0.6rem',
                  color: 'var(--text-muted)',
                  fontFamily: 'JetBrains Mono, monospace',
                  background: 'var(--bg-primary)',
                  padding: '2px 4px',
                  borderRadius: '4px',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                sha:{['0000ab', 'f3e2a1', '9c4d8e', '6f0a5b'][i]}…
              </div>
              {i > 0 && (
                <div
                  style={{
                    fontSize: '0.55rem',
                    color: '#a78bfa',
                    fontFamily: 'JetBrains Mono, monospace',
                    background: 'rgba(124,58,237,0.08)',
                    padding: '2px 4px',
                    borderRadius: '4px',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  prev:{['', '0000ab', 'f3e2a1', '9c4d8e'][i]}…
                </div>
              )}
            </div>
          </div>
          {i < blocks.length - 1 && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0',
                flexShrink: 0,
              }}
            >
              <div style={{ width: '20px', height: '1px', background: 'rgba(124,58,237,0.4)' }} />
              <Link style={{ width: '14px', height: '14px', color: '#a78bfa', flexShrink: 0 }} />
              <div style={{ width: '20px', height: '1px', background: 'rgba(124,58,237,0.4)' }} />
            </div>
          )}
        </React.Fragment>
      ))}
    </div>
  );
};

/* ─── Main Landing Page ─── */
export const LandingPage: React.FC<LandingPageProps> = ({ onGetStarted }) => {
  const { theme, toggleTheme } = useTheme();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const features = [
    {
      icon: <Lock style={{ width: '22px', height: '22px' }} />,
      title: 'SHA-256 Cryptographic Hashing',
      description:
        'Every medical bill is hashed with SHA-256 and linked immutably into the chain. Tampering with any record is instantly detectable.',
      accent: '#7C3AED',
    },
    {
      icon: <Database style={{ width: '22px', height: '22px' }} />,
      title: 'Append-Only Ledger',
      description:
        'Built on PostgreSQL with hash-linked blocks. Records can only be added — never modified or deleted — ensuring a permanent audit trail.',
      accent: '#0EA5E9',
    },
    {
      icon: <Zap style={{ width: '22px', height: '22px' }} />,
      title: 'O(1) Sub-Millisecond Verification',
      description:
        'Bill authenticity checks complete in under 1ms using an in-memory hash cache (LRU, 4096 entries). No full-chain scan needed.',
      accent: '#F59E0B',
    },
    {
      icon: <Eye style={{ width: '22px', height: '22px' }} />,
      title: 'Real-Time Fraud Detection',
      description:
        'Automated chain integrity scans surface tampered blocks instantly. WebSocket push delivers live alerts to dashboards across all roles.',
      accent: '#EF4444',
    },
    {
      icon: <FileSearch style={{ width: '22px', height: '22px' }} />,
      title: 'Full Audit Trail',
      description:
        'Every action — submissions, verifications, claim decisions — is logged with timestamps, user identity, and IP for full accountability.',
      accent: '#10B981',
    },
    {
      icon: <Globe style={{ width: '22px', height: '22px' }} />,
      title: 'Multi-Role Stakeholder Portals',
      description:
        'Four purpose-built dashboards for patients, hospitals, insurers, and admins, each with role-scoped data and functionality.',
      accent: '#a78bfa',
    },
  ];

  const roles = [
    {
      icon: <Users style={{ width: '20px', height: '20px' }} />,
      role: 'Patient',
      description: 'View & manage your medical bills',
      accent: '#10B981',
      perks: ['Track all submitted claims', 'View verification status', 'Download bill receipts', 'Upload supporting documents'],
    },
    {
      icon: <Activity style={{ width: '20px', height: '20px' }} />,
      role: 'Hospital Provider',
      description: 'Submit & verify patient bills',
      accent: '#0EA5E9',
      perks: ['Submit bills to ledger', 'Batch verification tools', 'Integrity audit reports', 'Claims management'],
    },
    {
      icon: <ShieldCheck style={{ width: '20px', height: '20px' }} />,
      role: 'Insurer',
      description: 'Adjudicate claims with confidence',
      accent: '#F59E0B',
      perks: ['Review verified claims', 'Approve or reject bills', 'Fraud risk scoring', 'Policy compliance checks'],
    },
    {
      icon: <Cpu style={{ width: '20px', height: '20px' }} />,
      role: 'System Admin',
      description: 'Monitor the entire network',
      accent: '#7C3AED',
      perks: ['Full chain oversight', 'User management', 'System-wide audit logs', 'Tamper detection alerts'],
    },
  ];

  const steps = [
    {
      step: 1,
      icon: <FileSearch style={{ width: '22px', height: '22px' }} />,
      title: 'Bill Submitted',
      description: 'A hospital submits a medical bill. The system hashes the bill data with SHA-256 and assigns a unique bill hash.',
    },
    {
      step: 2,
      icon: <Hash style={{ width: '22px', height: '22px' }} />,
      title: 'Block Appended to Chain',
      description: 'The bill hash is linked to the previous block\'s hash and written as a new immutable block in the PostgreSQL ledger.',
    },
    {
      step: 3,
      icon: <Eye style={{ width: '22px', height: '22px' }} />,
      title: 'Insurer Verifies',
      description: 'The insurer queries the ledger. The O(1) hash-cache returns a cryptographic proof in under 1ms — no full-chain scan.',
    },
    {
      step: 4,
      icon: <CheckCircle2 style={{ width: '22px', height: '22px' }} />,
      title: 'Claim Approved or Flagged',
      description: 'If verified, the claim is approved and the audit log updated. Tampered or missing records are flagged with alerts.',
    },
  ];

  const stats = [
    { value: 99, suffix: '.9%', label: 'Uptime SLA', accent: '#10B981' },
    { value: 1, suffix: 'ms', label: 'Avg. Verification', accent: '#0EA5E9' },
    { value: 4096, suffix: '', label: 'LRU Cache Slots', accent: '#7C3AED' },
    { value: 100, suffix: '%', label: 'Tamper-Evident', accent: '#F59E0B' },
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', color: 'var(--text-primary)' }}>

      {/* ── Keyframes (inline style tag) ── */}
      <style>{`
        @keyframes floatParticle {
          0%, 100% { transform: translateY(0) scale(1); opacity: 0.6; }
          50%       { transform: translateY(-24px) scale(1.4); opacity: 1; }
        }
        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulseBorder {
          0%, 100% { box-shadow: 0 0 0 0 rgba(124,58,237,0.35); }
          50%       { box-shadow: 0 0 0 8px rgba(124,58,237,0); }
        }
        @keyframes heroGlow {
          0%, 100% { opacity: 0.06; }
          50%       { opacity: 0.12; }
        }
        @keyframes spin-slow { to { transform: rotate(360deg); } }
        .landing-nav-scrolled {
          backdrop-filter: blur(24px) !important;
          box-shadow: 0 1px 32px rgba(0,0,0,0.22) !important;
        }
        .hero-cta-btn:hover { transform: translateY(-2px) scale(1.02); }
        .hero-cta-btn:active { transform: translateY(0) scale(1); }
        .scroll-indicator { animation: fadeSlideUp 1.2s ease 1.5s both; }
      `}</style>

      {/* ════════════════════════════════════════
          NAVBAR
      ════════════════════════════════════════ */}
      <nav
        className={scrolled ? 'landing-nav-scrolled' : ''}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 50,
          backdropFilter: scrolled ? 'blur(24px)' : 'blur(12px)',
          background: theme === 'dark'
            ? 'rgba(11,15,25,0.88)'
            : 'rgba(255,255,255,0.88)',
          borderBottom: `1px solid var(--border)`,
          transition: 'all 0.25s ease',
        }}
      >
        <div
          style={{
            maxWidth: '1200px',
            margin: '0 auto',
            padding: '0 2rem',
            height: '70px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
          }}
        >
          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexShrink: 0 }}>
            <div
              style={{
                padding: '0.55rem',
                borderRadius: '12px',
                background: 'linear-gradient(135deg,rgba(124,58,237,0.22),rgba(109,40,217,0.12))',
                border: '1px solid rgba(124,58,237,0.4)',
                boxShadow: '0 0 20px rgba(124,58,237,0.22)',
                color: '#a78bfa',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ShieldCheck style={{ width: '22px', height: '22px' }} />
            </div>
            <div>
              <div
                style={{
                  fontSize: '1.05rem',
                  fontWeight: 800,
                  letterSpacing: '-0.02em',
                  background: 'linear-gradient(90deg,#c4b5fd 0%,#a78bfa 45%,#7C3AED 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                  whiteSpace: 'nowrap',
                }}
              >
                MediVerify
              </div>
              <div style={{ fontSize: '0.58rem', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono,monospace', letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                Blockchain · Medical Ledger
              </div>
            </div>
          </div>

          {/* Nav links */}
          <div className="hidden md:flex" style={{ gap: '2rem', alignItems: 'center' }}>
            {['Features', 'How It Works', 'Portals'].map((link) => (
              <a
                key={link}
                href={`#${link.toLowerCase().replace(/ /g, '-')}`}
                style={{
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  textDecoration: 'none',
                  transition: 'color 0.15s ease',
                }}
                onMouseEnter={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = '#a78bfa')}
                onMouseLeave={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = 'var(--text-secondary)')}
              >
                {link}
              </a>
            ))}
          </div>

          {/* Right actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexShrink: 0 }}>
            <button
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Switch to Light' : 'Switch to Dark'}
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '9px',
                border: '1px solid var(--border)',
                background: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              {theme === 'dark' ? <Sun style={{ width: '16px', height: '16px' }} /> : <Moon style={{ width: '16px', height: '16px' }} />}
            </button>
            <button
              id="landing-login-btn"
              onClick={onGetStarted}
              className="btn btn-primary"
              style={{ padding: '0.6rem 1.35rem', fontSize: '0.85rem', borderRadius: '10px' }}
            >
              <Lock style={{ width: '14px', height: '14px' }} />
              Login
            </button>
          </div>
        </div>
      </nav>

      {/* ════════════════════════════════════════
          HERO SECTION
      ════════════════════════════════════════ */}
      <section
        id="hero"
        style={{
          position: 'relative',
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          paddingTop: '70px',
        }}
      >
        {/* Ambient background blobs */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            zIndex: 0,
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: '-10%',
              left: '-5%',
              width: '60%',
              height: '60%',
              borderRadius: '50%',
              background: 'radial-gradient(circle,rgba(124,58,237,0.12) 0%,transparent 70%)',
              animation: 'heroGlow 6s ease-in-out infinite',
              filter: 'blur(60px)',
            }}
          />
          <div
            style={{
              position: 'absolute',
              bottom: '-5%',
              right: '-5%',
              width: '50%',
              height: '50%',
              borderRadius: '50%',
              background: 'radial-gradient(circle,rgba(14,165,233,0.10) 0%,transparent 70%)',
              animation: 'heroGlow 8s ease-in-out infinite reverse',
              filter: 'blur(80px)',
            }}
          />
          {/* Particles */}
          {[
            { top: '20%', left: '15%', animationDelay: '0s' },
            { top: '40%', left: '80%', animationDelay: '1.5s' },
            { top: '70%', left: '25%', animationDelay: '3s' },
            { top: '25%', left: '60%', animationDelay: '2s' },
            { top: '80%', left: '70%', animationDelay: '0.8s' },
            { top: '55%', left: '45%', animationDelay: '4s' },
          ].map((p, i) => (
            <Particle key={i} style={p} />
          ))}
        </div>

        {/* Hero content */}
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            maxWidth: '900px',
            margin: '0 auto',
            padding: '4rem 2rem',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '2rem',
          }}
        >
          {/* Badge */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.4rem 1rem',
              borderRadius: '999px',
              background: 'rgba(124,58,237,0.12)',
              border: '1px solid rgba(124,58,237,0.35)',
              fontSize: '0.75rem',
              fontWeight: 700,
              color: '#a78bfa',
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              animation: 'fadeSlideUp 0.5s ease both',
              boxShadow: '0 0 20px rgba(124,58,237,0.18)',
            }}
          >
            <ShieldCheck style={{ width: '13px', height: '13px' }} />
            Blockchain-Powered Healthcare Verification
          </div>

          {/* Headline */}
          <h1
            style={{
              fontSize: 'clamp(2.4rem, 6vw, 4.2rem)',
              fontWeight: 900,
              lineHeight: 1.1,
              letterSpacing: '-0.03em',
              animation: 'fadeSlideUp 0.6s ease 0.1s both',
              margin: 0,
            }}
          >
            <span style={{ color: 'var(--text-primary)' }}>Medical Bills.</span>
            <br />
            <span
              style={{
                background: 'linear-gradient(90deg,#c4b5fd 0%,#a78bfa 40%,#7C3AED 80%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              Cryptographically
            </span>
            <br />
            <span style={{ color: 'var(--text-primary)' }}>Verified.</span>
          </h1>

          {/* Sub-headline */}
          <p
            style={{
              fontSize: 'clamp(1rem, 2.5vw, 1.2rem)',
              color: 'var(--text-secondary)',
              maxWidth: '640px',
              lineHeight: 1.7,
              animation: 'fadeSlideUp 0.6s ease 0.2s both',
              margin: 0,
            }}
          >
            MediVerify is an append-only blockchain ledger for medical billing that makes insurance
            fraud mathematically impossible. Every bill is SHA-256 hashed, chain-linked, and
            verified in under 1ms.
          </p>

          {/* CTA Buttons */}
          <div
            style={{
              display: 'flex',
              gap: '1rem',
              flexWrap: 'wrap',
              justifyContent: 'center',
              animation: 'fadeSlideUp 0.6s ease 0.3s both',
            }}
          >
            <button
              id="hero-get-started-btn"
              onClick={onGetStarted}
              className="hero-cta-btn"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.55rem',
                padding: '0.9rem 2rem',
                borderRadius: '14px',
                background: 'linear-gradient(135deg,#7C3AED 0%,#6D28D9 60%,#5B21B6 100%)',
                color: '#fff',
                fontSize: '1rem',
                fontWeight: 700,
                cursor: 'pointer',
                border: 'none',
                boxShadow: '0 6px 28px rgba(124,58,237,0.42), inset 0 1px 0 rgba(255,255,255,0.15)',
                transition: 'all 0.2s ease',
                animation: 'pulseBorder 3s ease-in-out infinite',
              }}
            >
              Get Started Free
              <ArrowRight style={{ width: '18px', height: '18px' }} />
            </button>
            <button
              onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.55rem',
                padding: '0.9rem 2rem',
                borderRadius: '14px',
                background: 'var(--bg-elevated)',
                color: 'var(--text-primary)',
                fontSize: '1rem',
                fontWeight: 700,
                cursor: 'pointer',
                border: '1px solid var(--border)',
                boxShadow: 'var(--shadow-sm)',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(124,58,237,0.4)';
                (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border)';
                (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(0)';
              }}
            >
              <BarChart3 style={{ width: '18px', height: '18px', color: '#a78bfa' }} />
              See How It Works
            </button>
          </div>

          {/* Blockchain mini-visual */}
          <div
            style={{
              width: '100%',
              maxWidth: '600px',
              padding: '1.25rem',
              borderRadius: '16px',
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              boxShadow: 'var(--shadow-md)',
              animation: 'fadeSlideUp 0.6s ease 0.45s both',
            }}
          >
            <div
              style={{
                fontSize: '0.68rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: 'var(--text-muted)',
                marginBottom: '0.75rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              <Database style={{ width: '12px', height: '12px' }} />
              Live Ledger Preview
              <span
                style={{
                  marginLeft: 'auto',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  color: '#34d399',
                }}
              >
                <span
                  style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    background: '#34d399',
                    animation: 'pulseBorder 2s ease infinite',
                  }}
                />
                LIVE
              </span>
            </div>
            <BlockchainVisual />
          </div>

          {/* Scroll hint */}
          <div
            className="scroll-indicator"
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.3rem', color: 'var(--text-muted)' }}
          >
            <span style={{ fontSize: '0.72rem', fontWeight: 500 }}>Scroll to explore</span>
            <ChevronDown style={{ width: '16px', height: '16px', animation: 'floatParticle 2s ease-in-out infinite' }} />
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════
          STATS BAR
      ════════════════════════════════════════ */}
      <section
        style={{
          background: theme === 'dark' ? 'rgba(124,58,237,0.06)' : 'rgba(124,58,237,0.03)',
          borderTop: '1px solid var(--border)',
          borderBottom: '1px solid var(--border)',
          padding: '2.5rem 2rem',
        }}
      >
        <div
          style={{
            maxWidth: '1100px',
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))',
            gap: '1.5rem',
          }}
        >
          {stats.map(({ value, suffix, label, accent }) => (
            <div key={label} style={{ textAlign: 'center' }}>
              <div
                style={{
                  fontSize: '2.4rem',
                  fontWeight: 900,
                  letterSpacing: '-0.04em',
                  color: accent,
                  lineHeight: 1,
                  fontFamily: 'JetBrains Mono,monospace',
                }}
              >
                <AnimatedCounter end={value} suffix={suffix} />
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.4rem', fontWeight: 600 }}>
                {label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ════════════════════════════════════════
          FEATURES
      ════════════════════════════════════════ */}
      <section id="features" style={{ padding: '5rem 2rem' }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.35rem 0.9rem',
                borderRadius: '999px',
                background: 'rgba(124,58,237,0.1)',
                border: '1px solid rgba(124,58,237,0.3)',
                fontSize: '0.72rem',
                fontWeight: 700,
                color: '#a78bfa',
                letterSpacing: '0.07em',
                textTransform: 'uppercase',
                marginBottom: '1.25rem',
              }}
            >
              <Zap style={{ width: '12px', height: '12px' }} />
              Core Capabilities
            </div>
            <h2
              style={{
                fontSize: 'clamp(1.8rem, 4vw, 2.6rem)',
                fontWeight: 900,
                letterSpacing: '-0.03em',
                color: 'var(--text-primary)',
                margin: '0 0 1rem',
              }}
            >
              Built for Trust at Every Layer
            </h2>
            <p style={{ fontSize: '1rem', color: 'var(--text-secondary)', maxWidth: '520px', margin: '0 auto', lineHeight: 1.65 }}>
              From cryptographic hashing to real-time WebSocket alerts, every feature is engineered to eliminate healthcare billing fraud.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))',
              gap: '1.25rem',
            }}
          >
            {features.map((f, i) => (
              <FeatureCard key={f.title} {...f} delay={i * 80} />
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════
          HOW IT WORKS
      ════════════════════════════════════════ */}
      <section
        id="how-it-works"
        style={{
          padding: '5rem 2rem',
          background: theme === 'dark' ? 'rgba(11,15,25,0.6)' : 'rgba(245,245,251,0.8)',
          borderTop: '1px solid var(--border)',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.35rem 0.9rem',
                borderRadius: '999px',
                background: 'rgba(14,165,233,0.1)',
                border: '1px solid rgba(14,165,233,0.3)',
                fontSize: '0.72rem',
                fontWeight: 700,
                color: '#38bdf8',
                letterSpacing: '0.07em',
                textTransform: 'uppercase',
                marginBottom: '1.25rem',
              }}
            >
              <Activity style={{ width: '12px', height: '12px' }} />
              The Process
            </div>
            <h2
              style={{
                fontSize: 'clamp(1.8rem, 4vw, 2.6rem)',
                fontWeight: 900,
                letterSpacing: '-0.03em',
                color: 'var(--text-primary)',
                margin: '0 0 1rem',
              }}
            >
              How MediVerify Works
            </h2>
            <p style={{ fontSize: '1rem', color: 'var(--text-secondary)', maxWidth: '480px', margin: '0 auto', lineHeight: 1.65 }}>
              A four-step cryptographic pipeline from bill submission to claim decision.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit,minmax(280px,1fr))',
              gap: '2.5rem 2rem',
            }}
          >
            {steps.map((s) => (
              <StepCard key={s.step} {...s} />
            ))}
          </div>

          {/* Integrity guarantee callout */}
          <div
            style={{
              marginTop: '3rem',
              padding: '1.75rem 2rem',
              borderRadius: '16px',
              background: 'linear-gradient(135deg,rgba(239,68,68,0.08),rgba(239,68,68,0.04))',
              border: '1px solid rgba(239,68,68,0.25)',
              display: 'flex',
              gap: '1rem',
              alignItems: 'flex-start',
            }}
          >
            <AlertTriangle style={{ width: '22px', height: '22px', color: '#f87171', flexShrink: 0, marginTop: '2px' }} />
            <div>
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#f87171', marginBottom: '0.4rem' }}>
                Tamper-Evident by Design
              </div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.65, margin: 0 }}>
                Modifying any stored bill changes its SHA-256 hash, which immediately breaks the chain link to the next
                block. The integrity scanner surfaces the exact tampered block(s) in seconds, preventing fraudulent
                claims from ever being approved.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════
          PORTALS / ROLES
      ════════════════════════════════════════ */}
      <section id="portals" style={{ padding: '5rem 2rem' }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '3.5rem' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.35rem 0.9rem',
                borderRadius: '999px',
                background: 'rgba(16,185,129,0.1)',
                border: '1px solid rgba(16,185,129,0.3)',
                fontSize: '0.72rem',
                fontWeight: 700,
                color: '#34d399',
                letterSpacing: '0.07em',
                textTransform: 'uppercase',
                marginBottom: '1.25rem',
              }}
            >
              <Users style={{ width: '12px', height: '12px' }} />
              Multi-Stakeholder
            </div>
            <h2
              style={{
                fontSize: 'clamp(1.8rem, 4vw, 2.6rem)',
                fontWeight: 900,
                letterSpacing: '-0.03em',
                color: 'var(--text-primary)',
                margin: '0 0 1rem',
              }}
            >
              A Portal for Every Role
            </h2>
            <p style={{ fontSize: '1rem', color: 'var(--text-secondary)', maxWidth: '480px', margin: '0 auto', lineHeight: 1.65 }}>
              Purpose-built dashboards ensure each stakeholder sees exactly what they need — no more, no less.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))',
              gap: '1.25rem',
            }}
          >
            {roles.map((r) => (
              <RoleCard key={r.role} {...r} onLogin={onGetStarted} />
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════
          FINAL CTA
      ════════════════════════════════════════ */}
      <section
        style={{
          padding: '5rem 2rem',
          background: 'linear-gradient(135deg,rgba(124,58,237,0.12) 0%,rgba(109,40,217,0.06) 50%,rgba(14,165,233,0.06) 100%)',
          borderTop: '1px solid rgba(124,58,237,0.2)',
          textAlign: 'center',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'radial-gradient(ellipse 60% 80% at 50% 50%,rgba(124,58,237,0.08),transparent 70%)',
            pointerEvents: 'none',
          }}
        />
        <div style={{ position: 'relative', zIndex: 1, maxWidth: '640px', margin: '0 auto' }}>
          <div
            style={{
              width: '72px',
              height: '72px',
              borderRadius: '20px',
              background: 'linear-gradient(135deg,rgba(124,58,237,0.28),rgba(109,40,217,0.15))',
              border: '1px solid rgba(124,58,237,0.45)',
              boxShadow: '0 0 40px rgba(124,58,237,0.28)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#a78bfa',
              margin: '0 auto 1.75rem',
            }}
          >
            <ShieldCheck style={{ width: '34px', height: '34px' }} />
          </div>
          <h2
            style={{
              fontSize: 'clamp(1.8rem, 4vw, 2.6rem)',
              fontWeight: 900,
              letterSpacing: '-0.03em',
              color: 'var(--text-primary)',
              marginBottom: '1rem',
            }}
          >
            Ready to Eliminate Billing Fraud?
          </h2>
          <p style={{ fontSize: '1.05rem', color: 'var(--text-secondary)', marginBottom: '2rem', lineHeight: 1.65 }}>
            Join patients, hospitals, and insurers who trust MediVerify's blockchain ledger to keep
            every bill cryptographically honest.
          </p>
          <button
            id="cta-login-btn"
            onClick={onGetStarted}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.65rem',
              padding: '1rem 2.5rem',
              borderRadius: '14px',
              background: 'linear-gradient(135deg,#7C3AED 0%,#6D28D9 60%,#5B21B6 100%)',
              color: '#fff',
              fontSize: '1.05rem',
              fontWeight: 700,
              cursor: 'pointer',
              border: 'none',
              boxShadow: '0 8px 32px rgba(124,58,237,0.48), inset 0 1px 0 rgba(255,255,255,0.15)',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-3px) scale(1.02)';
              (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 14px 42px rgba(124,58,237,0.58), inset 0 1px 0 rgba(255,255,255,0.15)';
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(0) scale(1)';
              (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 8px 32px rgba(124,58,237,0.48), inset 0 1px 0 rgba(255,255,255,0.15)';
            }}
          >
            Launch Portal
            <ArrowRight style={{ width: '20px', height: '20px' }} />
          </button>
          <p style={{ marginTop: '1.25rem', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            No credit card required · Sandbox demo available
          </p>
        </div>
      </section>

      {/* ════════════════════════════════════════
          FOOTER
      ════════════════════════════════════════ */}
      <footer
        style={{
          borderTop: '1px solid var(--border)',
          padding: '1.5rem 2rem',
          background: theme === 'dark' ? 'rgba(11,15,25,0.6)' : 'rgba(255,255,255,0.7)',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '1rem',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
          <ShieldCheck style={{ width: '16px', height: '16px', color: '#a78bfa' }} />
          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
            MediVerify
          </span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            · © 2026 All rights reserved
          </span>
        </div>
        <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
          {['Privacy Policy', 'Terms of Service', 'API Docs'].map((link) => (
            <a
              key={link}
              href="#"
              style={{
                fontSize: '0.78rem',
                color: 'var(--text-muted)',
                textDecoration: 'none',
                transition: 'color 0.15s ease',
              }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = '#a78bfa')}
              onMouseLeave={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = 'var(--text-muted)')}
            >
              {link}
            </a>
          ))}
        </div>
        <div
          style={{
            fontSize: '0.72rem',
            color: 'var(--text-muted)',
            fontFamily: 'JetBrains Mono,monospace',
          }}
        >
          PostgreSQL · SHA-256 · FastAPI · React
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
