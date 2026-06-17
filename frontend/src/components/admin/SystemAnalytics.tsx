import React from 'react';
import { BarChart3, TrendingUp, Users } from 'lucide-react';

export const SystemAnalytics: React.FC = () => {
  const claimsTrend = [120, 150, 220, 190, 270, 310];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];

  /* Build SVG polyline points + area path */
  const maxVal = Math.max(...claimsTrend);
  const W = 240, H = 90, padL = 24, padR = 12, padT = 10, padB = 24;
  const chartW = W - padL - padR;
  const chartH = H - padT - padB;
  const pts = claimsTrend.map((v, i) => ({
    x: padL + (i / (claimsTrend.length - 1)) * chartW,
    y: padT + chartH - (v / maxVal) * chartH,
  }));
  const polyPoints = pts.map(p => `${p.x},${p.y}`).join(' ');
  const areaPath = [
    `M ${pts[0].x},${padT + chartH}`,
    ...pts.map(p => `L ${p.x},${p.y}`),
    `L ${pts[pts.length - 1].x},${padT + chartH}`,
    'Z',
  ].join(' ');

  /* Donut data */
  const userDistribution = [
    { label: 'Patients', count: 280, color: '#F59E0B', pct: 82 },
    { label: 'Hospitals', count: 45, color: '#10B981', pct: 13 },
    { label: 'Insurers', count: 12, color: '#0EA5E9', pct: 4 },
    { label: 'Admins', count: 3, color: '#25c2a1', pct: 1 },
  ];
  const total = userDistribution.reduce((s, d) => s + d.count, 0);
  const C = 2 * Math.PI * 36; // circumference for r=36
  let offset = 0;
  const arcs = userDistribution.map(d => {
    const dash = (d.count / total) * C;
    const arc = { dasharray: `${dash} ${C}`, dashoffset: -offset, color: d.color };
    offset += dash;
    return arc;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <TrendingUp style={{ width: 16, height: 16, color: '#25c2a1' }} />
          System Metrics & Analytics
        </h3>
        <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.68rem', background: 'rgba(14,165,233,0.10)', color: '#38bdf8', border: '1px solid rgba(14,165,233,0.18)', padding: '0.2rem 0.55rem', borderRadius: 6, fontFamily: 'JetBrains Mono, monospace', fontWeight: 700 }}>
          <BarChart3 style={{ width: 12, height: 12 }} /> Live Telemetry
        </span>
      </div>

      {/* Charts row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.25rem' }}>

        {/* Claims Trend — area chart */}
        <div className="glass-card" style={{ padding: '1.25rem' }}>
          <div style={{ marginBottom: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h5 style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-secondary)' }}>
              Claims Trend (6 Months)
            </h5>
            <span style={{ fontSize: '0.68rem', color: '#10B981', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              ▲ +{Math.round(((claimsTrend[claimsTrend.length - 1] - claimsTrend[0]) / claimsTrend[0]) * 100)}%
            </span>
          </div>
          <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 100 }}>
            <defs>
              <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#25c2a1" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#25c2a1" stopOpacity="0.01" />
              </linearGradient>
            </defs>
            {/* Grid lines */}
            {[0, 0.5, 1].map((f, i) => (
              <line key={i}
                x1={padL} y1={padT + f * chartH}
                x2={W - padR} y2={padT + f * chartH}
                stroke="var(--border)" strokeWidth={f === 1 ? 1.2 : 0.5} strokeDasharray={f === 1 ? undefined : '3 3'}
              />
            ))}
            {/* Area fill */}
            <path d={areaPath} fill="url(#areaGrad)" />
            {/* Line */}
            <polyline fill="none" stroke="#25c2a1" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" points={polyPoints} />
            {/* Dots */}
            {pts.map((p, i) => (
              <circle key={i} cx={p.x} cy={p.y} r={i === pts.length - 1 ? 4.5 : 3}
                fill={i === pts.length - 1 ? '#25c2a1' : 'var(--bg-primary)'}
                stroke="#25c2a1" strokeWidth="2"
              />
            ))}
            {/* Month labels */}
            {pts.map((p, i) => (
              <text key={i} x={p.x} y={H - 4} fill="var(--text-muted)" fontSize="7" textAnchor="middle" fontFamily="JetBrains Mono, monospace">
                {months[i]}
              </text>
            ))}
            {/* Value labels on last point */}
            <text x={pts[pts.length - 1].x} y={pts[pts.length - 1].y - 7} fill="#25c2a1" fontSize="8" textAnchor="middle" fontWeight="700" fontFamily="JetBrains Mono, monospace">
              {claimsTrend[claimsTrend.length - 1]}
            </text>
          </svg>
        </div>

        {/* User Distribution — donut */}
        <div className="glass-card" style={{ padding: '1.25rem' }}>
          <div style={{ marginBottom: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h5 style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Users style={{ width: 12, height: 12 }} /> User Distribution
            </h5>
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace' }}>{total} total</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
            {/* Donut SVG */}
            <div style={{ position: 'relative', width: 88, height: 88, flexShrink: 0 }}>
              <svg viewBox="0 0 80 80" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                <circle cx="40" cy="40" r="36" fill="transparent" stroke="var(--bg-elevated)" strokeWidth="8" />
                {arcs.map((arc, i) => (
                  <circle key={i} cx="40" cy="40" r="36" fill="transparent"
                    stroke={arc.color} strokeWidth="8"
                    strokeDasharray={arc.dasharray}
                    strokeDashoffset={arc.dashoffset}
                    style={{ transition: 'stroke-dashoffset 0.5s ease' }}
                  />
                ))}
              </svg>
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)', fontFamily: 'JetBrains Mono, monospace', lineHeight: 1 }}>{total}</span>
                <span style={{ fontSize: '0.55rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Users</span>
              </div>
            </div>

            {/* Legend */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {userDistribution.map(item => (
                <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: item.color, flexShrink: 0 }} />
                  <span style={{ flex: 1, fontSize: '0.72rem', color: 'var(--text-secondary)' }}>{item.label}</span>
                  <span style={{ fontSize: '0.70rem', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-primary)' }}>{item.count}</span>
                  <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', width: 26, textAlign: 'right' }}>{item.pct}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* System Health Bars */}
        <div className="glass-card" style={{ padding: '1.25rem' }}>
          <h5 style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-secondary)', marginBottom: '0.85rem' }}>
            System Health
          </h5>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            {[
              { label: 'API Throughput', value: 94, color: '#10B981', suffix: '%' },
              { label: 'DB Query Avg', value: 12, color: '#0EA5E9', suffix: ' ms', max: 50 },
              { label: 'Fraud Detection', value: 98, color: '#25c2a1', suffix: '%' },
              { label: 'Cache Hit Rate', value: 87, color: '#F59E0B', suffix: '%' },
            ].map(item => (
              <div key={item.label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', marginBottom: '0.3rem' }}>
                  <span style={{ color: 'var(--text-secondary)' }}>{item.label}</span>
                  <span style={{ fontWeight: 800, fontFamily: 'JetBrains Mono, monospace', color: item.color }}>{item.value}{item.suffix}</span>
                </div>
                <div style={{ height: 5, borderRadius: 999, background: 'var(--bg-elevated)', overflow: 'hidden' }}>
                  <div style={{
                    height: '100%',
                    width: `${item.max ? (item.value / item.max) * 100 : item.value}%`,
                    borderRadius: 999,
                    background: `linear-gradient(90deg, ${item.color}99, ${item.color})`,
                    transition: 'width 0.7s ease',
                  }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SystemAnalytics;
