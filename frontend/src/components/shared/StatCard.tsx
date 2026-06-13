import React from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: {
    value: string;
    isPositive: boolean;
  };
  glowColor?: 'blue' | 'green' | 'red' | 'yellow' | 'none';
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  icon,
  trend,
  glowColor = 'none'
}) => {
  const glowBorder: Record<string, string> = {
    blue:   'rgba(59,  130, 246, 0.22)',
    green:  'rgba(16,  185, 129, 0.22)',
    red:    'rgba(239,  68,  68, 0.22)',
    yellow: 'rgba(234, 179,   8, 0.22)',
    none:   'var(--border)',
  };

  const glowIcon: Record<string, string> = {
    blue:   'rgba(59,  130, 246, 0.12)',
    green:  'rgba(16,  185, 129, 0.12)',
    red:    'rgba(239,  68,  68, 0.12)',
    yellow: 'rgba(234, 179,   8, 0.12)',
    none:   'var(--bg-elevated)',
  };

  const glowShadow: Record<string, string> = {
    blue:   '0 0 18px rgba(59,  130, 246, 0.10)',
    green:  '0 0 18px rgba(16,  185, 129, 0.10)',
    red:    '0 0 18px rgba(239,  68,  68, 0.10)',
    yellow: '0 0 18px rgba(234, 179,   8, 0.10)',
    none:   'none',
  };

  return (
    <div
      className="card"
      style={{
        borderColor: glowBorder[glowColor],
        boxShadow: `var(--shadow-sm), ${glowShadow[glowColor]}`,
        padding: '1.5rem',
      }}
    >
      {/* Top row: label + icon */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <span
          className="text-[11px] font-semibold uppercase tracking-widest leading-tight"
          style={{ color: 'var(--text-muted)', letterSpacing: '0.08em' }}
        >
          {title}
        </span>
        <div
          className="p-2 rounded-lg shrink-0"
          style={{
            background: glowIcon[glowColor],
            border: `1px solid ${glowBorder[glowColor]}`,
          }}
        >
          {icon}
        </div>
      </div>

      {/* Value */}
      <span
        className="text-2xl font-bold font-mono tracking-tight block"
        style={{ color: 'var(--text-primary)', letterSpacing: '-0.02em' }}
      >
        {value}
      </span>

      {/* Trend */}
      {trend && (
        <div className="mt-3 flex items-center gap-1.5 text-[11px]">
          <span className={`font-semibold ${trend.isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
            {trend.isPositive ? '▲' : '▼'} {trend.value}
          </span>
          <span style={{ color: 'var(--text-muted)' }}>vs last month</span>
        </div>
      )}
    </div>
  );
};

export default StatCard;
