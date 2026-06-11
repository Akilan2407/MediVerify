import React from 'react';
import { ShieldCheck, Users, Activity, BarChart3 } from 'lucide-react';

export const SystemAnalytics: React.FC = () => {
  // Mock data for Line Chart: Claims Trend (last 6 months)
  // Months: Jan, Feb, Mar, Apr, May, Jun
  // Values: 120, 150, 220, 190, 270, 310
  const claimsTrend = [120, 150, 220, 190, 270, 310];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  
  // Math for line drawing inside 240x100 grid
  // Max value: 350
  const points = claimsTrend.map((val, idx) => {
    const x = idx * 40 + 20;
    const y = 90 - (val / 350) * 80;
    return `${x},${y}`;
  }).join(' ');

  // Mock data for User Growth Bar Chart (Admin, Insurer, Hospital, Patient)
  const usersCount = { admin: 3, insurer: 12, hospital: 45, patient: 280 };
  const maxUsers = 300;
  
  return (
    <div className="bg-gray-900/40 border border-white/5 rounded-2xl p-5 backdrop-blur-md space-y-6">
      <div className="flex justify-between items-center pb-2 border-b border-white/5">
        <h4 className="text-sm font-bold text-gray-200">System Metrics & Risk Analytics</h4>
        <span className="flex items-center gap-1 text-[10px] bg-blue-500/10 text-blue-400 border border-blue-500/15 px-2 py-0.5 rounded font-mono">
          <BarChart3 className="w-3.5 h-3.5" /> Engine Telemetry
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* 1. Claims Trend Line Chart */}
        <div className="bg-black/20 border border-white/5 rounded-xl p-4 space-y-3">
          <h5 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Claims Trend (6 Months)</h5>
          
          <div className="h-32 w-full">
            <svg viewBox="0 0 240 100" className="w-full h-full">
              {/* Grid Lines */}
              <line x1="20" y1="10" x2="220" y2="10" stroke="#334155" strokeWidth="0.5" strokeDasharray="3 3" />
              <line x1="20" y1="50" x2="220" y2="50" stroke="#334155" strokeWidth="0.5" strokeDasharray="3 3" />
              <line x1="20" y1="90" x2="220" y2="90" stroke="#475569" strokeWidth="1" />
              
              {/* Line Path */}
              <polyline
                fill="none"
                stroke="#3b82f6"
                strokeWidth="2.5"
                points={points}
                className="transition-all duration-500"
              />
              
              {/* Data Dots */}
              {claimsTrend.map((val, idx) => {
                const x = idx * 40 + 20;
                const y = 90 - (val / 350) * 80;
                return (
                  <circle
                    key={idx}
                    cx={x}
                    cy={y}
                    r="3.5"
                    fill="#080c14"
                    stroke="#3b82f6"
                    strokeWidth="2"
                    className="hover:scale-125 transition"
                  />
                );
              })}
              
              {/* Labels */}
              {months.map((m, idx) => (
                <text
                  key={idx}
                  x={idx * 40 + 20}
                  y="99"
                  fill="#64748b"
                  fontSize="7"
                  textAnchor="middle"
                  fontFamily="JetBrains Mono"
                >
                  {m}
                </text>
              ))}
            </svg>
          </div>
        </div>

        {/* 2. User Distribution Bar Chart */}
        <div className="bg-black/20 border border-white/5 rounded-xl p-4 space-y-3">
          <h5 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">User Distribution By Node Type</h5>
          
          <div className="space-y-2.5 pt-2">
            {[
              { label: 'System Admin', count: usersCount.admin, pct: Math.round((usersCount.admin / maxUsers) * 100), color: 'bg-indigo-500' },
              { label: 'Insurer Adjuster', count: usersCount.insurer, pct: Math.round((usersCount.insurer / maxUsers) * 100), color: 'bg-emerald-500' },
              { label: 'Hospital Provider', count: usersCount.hospital, pct: Math.round((usersCount.hospital / maxUsers) * 100), color: 'bg-blue-500' },
              { label: 'Patient User', count: usersCount.patient, pct: Math.round((usersCount.patient / maxUsers) * 100), color: 'bg-orange-500' },
            ].map((node, i) => (
              <div key={i} className="space-y-1">
                <div className="flex justify-between text-[10px]">
                  <span className="text-gray-400 font-medium">{node.label}</span>
                  <span className="font-mono text-gray-300 font-semibold">{node.count}</span>
                </div>
                <div className="w-full bg-gray-800 rounded-full h-1.5 overflow-hidden">
                  <div 
                    className={`h-1.5 rounded-full transition-all duration-500 ${node.color}`}
                    style={{ width: `${Math.max(node.pct, 3)}%` }} // ensure visible bar
                  />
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
