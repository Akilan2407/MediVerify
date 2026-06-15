import React from 'react';
import { TrendingUp } from 'lucide-react';

interface ApprovalRateChartProps {
  approvedCount: number;
  rejectedCount: number;
  pendingCount: number;
}

export const ApprovalRateChart: React.FC<ApprovalRateChartProps> = ({ approvedCount, rejectedCount, pendingCount }) => {
  const total = approvedCount + rejectedCount + pendingCount;
  const approvedPct = total > 0 ? (approvedCount / total) : 0;
  const rejectedPct = total > 0 ? (rejectedCount / total) : 0;
  const pendingPct  = total > 0 ? (pendingCount  / total) : 0;

  /* SVG donut — r=38, circumference = 2π×38 ≈ 238.76 */
  const R = 38, C = 2 * Math.PI * R;
  const segments = [
    { pct: approvedPct, color: '#10B981', offset: 0 },
    { pct: pendingPct,  color: '#F59E0B', offset: approvedPct * C },
    { pct: rejectedPct, color: '#EF4444', offset: (approvedPct + pendingPct) * C },
  ];

  const displayPct = Math.round(approvedPct * 100);

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h4 style={{ fontSize: '0.80rem', fontWeight: 700, color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <TrendingUp style={{ width: 14, height: 14, color: '#10B981' }} />
          Claims Approval Ratios
        </h4>
        <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace' }}>
          {total} total
        </span>
      </div>

      {total > 0 ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', justifyContent: 'center', flexWrap: 'wrap', paddingBottom: '0.5rem' }}>
          {/* Donut */}
          <div style={{ position: 'relative', width: 120, height: 120, flexShrink: 0 }}>
            <svg viewBox="0 0 80 80" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
              {/* Track */}
              <circle cx="40" cy="40" r={R} fill="transparent" stroke="var(--bg-elevated)" strokeWidth="10" />
              {/* Segments */}
              {segments.map((seg, i) => seg.pct > 0 && (
                <circle
                  key={i}
                  cx="40" cy="40" r={R}
                  fill="transparent"
                  stroke={seg.color}
                  strokeWidth="10"
                  strokeDasharray={`${seg.pct * C} ${C}`}
                  strokeDashoffset={-seg.offset}
                  strokeLinecap="round"
                  style={{ transition: 'stroke-dasharray 0.6s ease, stroke-dashoffset 0.6s ease' }}
                />
              ))}
            </svg>
            {/* Centre text */}
            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontSize: '1.5rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-primary)', lineHeight: 1 }}>
                {displayPct}%
              </span>
              <span style={{ fontSize: '0.55rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', fontWeight: 700 }}>
                Approved
              </span>
            </div>
          </div>

          {/* Legend */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', minWidth: 120 }}>
            {[
              { label: 'Approved', count: approvedCount, pct: Math.round(approvedPct * 100), color: '#10B981' },
              { label: 'Pending',  count: pendingCount,  pct: Math.round(pendingPct  * 100), color: '#F59E0B' },
              { label: 'Rejected', count: rejectedCount, pct: Math.round(rejectedPct * 100), color: '#EF4444' },
            ].map(item => (
              <div key={item.label} style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-secondary)' }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: item.color, display: 'inline-block', flexShrink: 0 }} />
                    {item.label}
                  </span>
                  <span style={{ fontWeight: 700, fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-primary)' }}>
                    {item.count}
                  </span>
                </div>
                <div style={{ height: 4, borderRadius: 999, background: 'var(--bg-elevated)', overflow: 'hidden' }}>
                  <div style={{
                    height: '100%',
                    width: `${Math.max(item.pct, item.count > 0 ? 3 : 0)}%`,
                    background: item.color,
                    borderRadius: 999,
                    transition: 'width 0.6s ease',
                  }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '2rem', textAlign: 'center', borderRadius: 'var(--radius-sm)', background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
          <span style={{ fontSize: '0.78rem', fontStyle: 'italic', color: 'var(--text-secondary)' }}>No claim records available.</span>
        </div>
      )}
    </div>
  );
};

export default ApprovalRateChart;
