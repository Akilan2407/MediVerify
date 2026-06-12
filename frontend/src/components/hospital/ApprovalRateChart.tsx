import React from 'react';

interface ApprovalRateChartProps {
  approvedCount: number;
  rejectedCount: number;
  pendingCount: number;
}

export const ApprovalRateChart: React.FC<ApprovalRateChartProps> = ({ approvedCount, rejectedCount, pendingCount }) => {
  const total = approvedCount + rejectedCount + pendingCount;
  const approvedPct = total > 0 ? Math.round((approvedCount / total) * 100) : 0;
  const rejectedPct = total > 0 ? Math.round((rejectedCount / total) * 100) : 0;
  const pendingPct = total > 0 ? Math.round((pendingCount / total) * 100) : 0;

  const C = 251.32;
  const approvedStroke = (approvedPct / 100) * C;
  const rejectedStroke = (rejectedPct / 100) * C;
  const pendingStroke = (pendingPct / 100) * C;
  const approvedOffset = 0;
  const pendingOffset = -approvedStroke;
  const rejectedOffset = -(approvedStroke + pendingStroke);

  return (
    <div className="card flex flex-col gap-4">
      <h4 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Claims Approval Ratios</h4>

      {total > 0 ? (
        <div className="flex flex-col sm:flex-row items-center gap-6 justify-center py-2">
          {/* Donut SVG */}
          <div className="relative w-36 h-36">
            <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
              <circle cx="50" cy="50" r="40" fill="transparent" stroke="var(--bg-elevated)" strokeWidth="10" />
              {approvedPct > 0 && (
                <circle cx="50" cy="50" r="40" fill="transparent" stroke="#10b981" strokeWidth="10"
                  strokeDasharray={`${approvedStroke} ${C}`} strokeDashoffset={approvedOffset} className="transition-all duration-500" />
              )}
              {pendingPct > 0 && (
                <circle cx="50" cy="50" r="40" fill="transparent" stroke="#f59e0b" strokeWidth="10"
                  strokeDasharray={`${pendingStroke} ${C}`} strokeDashoffset={pendingOffset} className="transition-all duration-500" />
              )}
              {rejectedPct > 0 && (
                <circle cx="50" cy="50" r="40" fill="transparent" stroke="#ef4444" strokeWidth="10"
                  strokeDasharray={`${rejectedStroke} ${C}`} strokeDashoffset={rejectedOffset} className="transition-all duration-500" />
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col justify-center items-center">
              <span className="text-2xl font-bold font-mono" style={{ color: 'var(--text-primary)' }}>{approvedPct}%</span>
              <span className="text-[9px] uppercase tracking-widest font-semibold" style={{ color: 'var(--text-secondary)' }}>Approved</span>
            </div>
          </div>

          {/* Legend */}
          <div className="flex-1 flex flex-col gap-2.5 text-xs">
            {[
              { label: 'Approved', count: approvedCount, pct: approvedPct, color: 'bg-emerald-500' },
              { label: 'Pending', count: pendingCount, pct: pendingPct, color: 'bg-yellow-500' },
              { label: 'Rejected', count: rejectedCount, pct: rejectedPct, color: 'bg-rose-500' },
            ].map((item, idx) => (
              <div key={idx} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${item.color}`} />
                  <span style={{ color: 'var(--text-secondary)' }}>{item.label}</span>
                </div>
                <span className="font-semibold font-mono" style={{ color: 'var(--text-primary)' }}>
                  {item.count} ({item.pct}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center p-8 text-center rounded-xl" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
          <span className="text-xs italic" style={{ color: 'var(--text-secondary)' }}>No claim records available.</span>
        </div>
      )}
    </div>
  );
};
export default ApprovalRateChart;
