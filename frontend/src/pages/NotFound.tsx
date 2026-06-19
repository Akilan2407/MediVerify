import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, Home, ArrowLeft } from 'lucide-react';

/**
 * NotFound — 404 Page
 *
 * Branded 404 that matches MediVerify's design system.
 * Uses `useNavigate` for SPA-safe navigation (no page reloads).
 */
export const NotFound: React.FC = () => {
  const navigate = useNavigate();

  return (
    <>
      <style>{`
        @keyframes floatShield {
          0%, 100% { transform: translateY(0) rotate(-4deg); }
          50%       { transform: translateY(-14px) rotate(4deg); }
        }
        @keyframes fadeSlideUp404 {
          from { opacity: 0; transform: translateY(24px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulsePing {
          0%   { transform: scale(1);   opacity: 0.6; }
          70%  { transform: scale(2.2); opacity: 0; }
          100% { transform: scale(2.2); opacity: 0; }
        }
        .not-found-shield {
          animation: floatShield 3.5s ease-in-out infinite;
        }
        .not-found-content {
          animation: fadeSlideUp404 0.55s ease both;
        }
        .not-found-ping {
          animation: pulsePing 1.8s cubic-bezier(0, 0, 0.2, 1) infinite;
        }
        .not-found-btn-home {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.75rem 1.6rem;
          border-radius: 10px;
          background: var(--accent-primary);
          color: #fff;
          font-size: 0.9rem;
          font-weight: 700;
          border: none;
          cursor: pointer;
          font-family: inherit;
          transition: all 0.2s ease;
          box-shadow: 0 4px 20px rgba(37,194,161,0.35);
          letter-spacing: 0.01em;
        }
        .not-found-btn-home:hover {
          opacity: 0.88;
          transform: translateY(-2px);
          box-shadow: 0 8px 28px rgba(37,194,161,0.45);
        }
        .not-found-btn-back {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.75rem 1.6rem;
          border-radius: 10px;
          background: transparent;
          color: var(--text-secondary);
          font-size: 0.9rem;
          font-weight: 600;
          border: 1px solid var(--border);
          cursor: pointer;
          font-family: inherit;
          transition: all 0.2s ease;
        }
        .not-found-btn-back:hover {
          background: var(--bg-elevated);
          border-color: var(--accent-primary);
          color: var(--accent-primary);
          transform: translateY(-2px);
        }
      `}</style>

      <div
        id="page-not-found"
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem',
          background: 'var(--bg-primary)',
          textAlign: 'center',
        }}
      >
        {/* Animated shield icon with ping effect */}
        <div style={{ position: 'relative', marginBottom: '2.5rem' }}>
          {/* Ping ring */}
          <div
            className="not-found-ping"
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '50%',
              border: '2px solid rgba(239,68,68,0.4)',
            }}
          />
          <div
            className="not-found-shield"
            style={{
              width: '96px',
              height: '96px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, rgba(239,68,68,0.15), rgba(239,68,68,0.06))',
              border: '2px solid rgba(239,68,68,0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#EF4444',
              boxShadow: '0 0 40px rgba(239,68,68,0.18)',
            }}
          >
            <ShieldAlert style={{ width: '44px', height: '44px' }} />
          </div>
        </div>

        {/* Content */}
        <div className="not-found-content" style={{ maxWidth: '480px' }}>
          {/* 404 badge */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.3rem 0.9rem',
              borderRadius: '999px',
              background: 'rgba(239,68,68,0.1)',
              border: '1px solid rgba(239,68,68,0.3)',
              fontSize: '0.72rem',
              fontWeight: 700,
              color: '#EF4444',
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              marginBottom: '1.25rem',
            }}
          >
            Error 404
          </div>

          <h1
            style={{
              fontSize: 'clamp(2.5rem, 8vw, 5rem)',
              fontWeight: 900,
              letterSpacing: '-0.05em',
              color: 'var(--text-primary)',
              lineHeight: 1,
              margin: '0 0 0.5rem',
            }}
          >
            Page Not Found
          </h1>

          <p
            style={{
              fontSize: '1rem',
              color: 'var(--text-secondary)',
              lineHeight: 1.65,
              margin: '0 0 2.5rem',
            }}
          >
            The page you're looking for doesn't exist or has been moved.
            <br />
            It may have been deleted or the URL might be incorrect.
          </p>

          {/* Action buttons */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.75rem',
              justifyContent: 'center',
            }}
          >
            <button
              id="not-found-go-home"
              className="not-found-btn-home"
              onClick={() => navigate('/', { replace: true })}
            >
              <Home style={{ width: '16px', height: '16px' }} />
              Go to Home
            </button>

            <button
              id="not-found-go-back"
              className="not-found-btn-back"
              onClick={() =>
                window.history.length > 1
                  ? window.history.back()
                  : navigate('/', { replace: true })
              }
            >
              <ArrowLeft style={{ width: '16px', height: '16px' }} />
              Go Back
            </button>
          </div>

          {/* Brand footer */}
          <p
            style={{
              marginTop: '3.5rem',
              fontSize: '0.72rem',
              color: 'var(--text-muted)',
              fontFamily: 'JetBrains Mono, monospace',
              letterSpacing: '0.04em',
            }}
          >
            mediverify · cryptographic blockchain · medical ledger
          </p>
        </div>
      </div>
    </>
  );
};

export default NotFound;
