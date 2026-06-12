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
  const glowMap: Record<string, string> = {
    blue: 'rgba(59, 130, 246, 0.15)',
    green: 'rgba(16, 185, 129, 0.15)',
    red: 'rgba(239, 68, 68, 0.15)',
    yellow: 'rgba(234, 179, 8, 0.15)',
    none: 'var(--border)',
  };

  return (
    <div
      className="card"
      style={{ borderColor: glowMap[glowColor] }}
    >
      <div className="flex justify-between items-start">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            {title}
          </span>
          <span className="text-2xl font-bold font-mono tracking-tight mt-1" style={{ color: 'var(--text-primary)' }}>
            {value}
          </span>
        </div>
        <div
          className="p-2.5 rounded-lg"
          style={{
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border)',
          }}
        >
          {icon}
        </div>
      </div>
      {trend && (
        <div className="mt-3.5 flex items-center gap-1.5 text-xs">
          <span className={`font-semibold ${trend.isPositive ? 'text-emerald-500' : 'text-rose-500'}`}>
            {trend.value}
          </span>
          <span style={{ color: 'var(--text-secondary)' }}>vs last month</span>
        </div>
      )}
    </div>
  );
};
export default StatCard;
