import React from 'react';
import { BarChart3 } from 'lucide-react';

export const SystemAnalytics: React.FC = () => {
  const claimsTrend = [120, 150, 220, 190, 270, 310];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  const points = claimsTrend.map((val, idx) => `${idx * 40 + 20},${90 - (val / 350) * 80}`).join(' ');

  const usersCount = { admin: 3, insurer: 12, hospital: 45, patient: 280 };
  const maxUsers = 300;

  return (
    <div className="card space-y-6">
      <div className="flex justify-between items-center pb-2" style={{ borderBottom: '1px solid var(--border)' }}>
        <h4 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>System Metrics & Analytics</h4>
        <span className="flex items-center gap-1 text-[10px] bg-blue-500/10 text-blue-400 border border-blue-500/15 px-2 py-0.5 rounded font-mono">
          <BarChart3 className="w-3.5 h-3.5" /> Telemetry
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Claims Trend */}
        <div className="rounded-xl p-4 space-y-3" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
          <h5 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>Claims Trend (6 Months)</h5>
          <div className="h-32 w-full">
            <svg viewBox="0 0 240 100" className="w-full h-full">
              <line x1="20" y1="10" x2="220" y2="10" stroke="var(--border)" strokeWidth="0.5" strokeDasharray="3 3" />
              <line x1="20" y1="50" x2="220" y2="50" stroke="var(--border)" strokeWidth="0.5" strokeDasharray="3 3" />
              <line x1="20" y1="90" x2="220" y2="90" stroke="var(--border)" strokeWidth="1" />
              <polyline fill="none" stroke="#3b82f6" strokeWidth="2.5" points={points} className="transition-all duration-500" />
              {claimsTrend.map((val, idx) => (
                <circle key={idx} cx={idx * 40 + 20} cy={90 - (val / 350) * 80} r="3.5"
                  fill="var(--bg-primary)" stroke="#3b82f6" strokeWidth="2" />
              ))}
              {months.map((m, idx) => (
                <text key={idx} x={idx * 40 + 20} y="99" fill="var(--text-secondary)" fontSize="7" textAnchor="middle">{m}</text>
              ))}
            </svg>
          </div>
        </div>

        {/* User Distribution */}
        <div className="rounded-xl p-4 space-y-3" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
          <h5 className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>User Distribution</h5>
          <div className="space-y-2.5 pt-2">
            {[
              { label: 'System Admin', count: usersCount.admin, pct: Math.round((usersCount.admin / maxUsers) * 100), color: 'bg-indigo-500' },
              { label: 'Insurer', count: usersCount.insurer, pct: Math.round((usersCount.insurer / maxUsers) * 100), color: 'bg-emerald-500' },
              { label: 'Hospital', count: usersCount.hospital, pct: Math.round((usersCount.hospital / maxUsers) * 100), color: 'bg-blue-500' },
              { label: 'Patient', count: usersCount.patient, pct: Math.round((usersCount.patient / maxUsers) * 100), color: 'bg-orange-500' },
            ].map((node, i) => (
              <div key={i} className="space-y-1">
                <div className="flex justify-between text-[10px]">
                  <span style={{ color: 'var(--text-secondary)' }}>{node.label}</span>
                  <span className="font-mono font-semibold" style={{ color: 'var(--text-primary)' }}>{node.count}</span>
                </div>
                <div className="w-full rounded-full h-1.5 overflow-hidden" style={{ background: 'var(--border)' }}>
                  <div className={`h-1.5 rounded-full transition-all duration-500 ${node.color}`} style={{ width: `${Math.max(node.pct, 3)}%` }} />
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
