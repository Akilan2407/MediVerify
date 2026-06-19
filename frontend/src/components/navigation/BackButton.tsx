import React from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useBackNavigation } from '../../hooks/useBackNavigation';

interface BackButtonProps {
  /** Override the default fallback route (default: '/'). */
  fallback?: string;
  /** Label text. Defaults to 'Back'. */
  label?: string;
  /** Extra inline styles to pass through to the button. */
  style?: React.CSSProperties;
  /** Extra class names. */
  className?: string;
}

/**
 * BackButton
 *
 * A global, reusable back-navigation button that:
 * - Calls navigate(-1) when browser history exists.
 * - Falls back to `fallback` (default '/') when no history is available.
 * - Is hidden on the root '/' route (no point going "back" from home).
 * - Styled to match MediVerify's design system (uses CSS variables).
 */
export const BackButton: React.FC<BackButtonProps> = ({
  fallback = '/',
  label = 'Back',
  style,
  className,
}) => {
  const { goBack } = useBackNavigation(fallback);
  const location = useLocation();

  // Hide on landing/home — nothing to go back to from the root.
  if (location.pathname === '/') return null;

  return (
    <>
      <style>{`
        .medi-back-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          padding: 0.45rem 0.9rem;
          background: transparent;
          border: 1px solid var(--border);
          border-radius: 8px;
          color: var(--text-muted);
          font-size: 0.8rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.18s ease;
          letter-spacing: 0.01em;
          font-family: inherit;
        }
        .medi-back-btn:hover {
          background: var(--bg-elevated);
          border-color: var(--accent-primary);
          color: var(--accent-primary);
          transform: translateX(-2px);
          box-shadow: 0 2px 12px rgba(37,194,161,0.15);
        }
        .medi-back-btn:active {
          transform: translateX(0);
        }
        .medi-back-btn svg {
          transition: transform 0.18s ease;
        }
        .medi-back-btn:hover svg {
          transform: translateX(-3px);
        }
      `}</style>

      <button
        id="global-back-btn"
        onClick={goBack}
        className={`medi-back-btn ${className ?? ''}`}
        style={style}
        aria-label="Go back to previous page"
        title="Go back"
      >
        <ArrowLeft style={{ width: '14px', height: '14px', flexShrink: 0 }} />
        {label}
      </button>
    </>
  );
};

export default BackButton;
