import React from 'react';

interface ApprovalRateChartProps {
  approvedCount: number;
  rejectedCount: number;
  pendingCount: number;
}

export const ApprovalRateChart: React.FC<ApprovalRateChartProps> = ({
  approvedCount,
  rejectedCount,
  pendingCount,
}) => {
  const total = approvedCount + rejectedCount + pendingCount;
  
  // Percentages
  const approvedPct = total > 0 ? Math.round((approvedCount / total) * 100) : 0;
  const rejectedPct = total > 0 ? Math.round((rejectedCount / total) * 100) : 0;
  const pendingPct = total > 0 ? Math.round((pendingCount / total) * 100) : 0;
  
  // Donut SVG parameters
  // R=40, C = 2 * pi * R = 251.32
  const C = 251.32;
  
  const approvedStroke = (approvedPct / 100) * C;
  const rejectedStroke = (rejectedPct / 100) * C;
  const pendingStroke = (pendingPct / 100) * C;
  
  // Offsets
  const approvedOffset = 0;
  const pendingOffset = -approvedStroke;
  const rejectedOffset = -(approvedStroke + pendingStroke);

  return (
    <div className="bg-gray-900/40 border border-white/5 rounded-2xl p-5 backdrop-blur-md flex flex-col gap-4">
      <h4 className="text-sm font-bold text-gray-200">Claims Approval Ratios</h4>
      
      {total > 0 ? (
        <div className="flex flex-col sm:flex-row items-center gap-6 justify-center py-2">
          {/* Donut SVG */}
          <div className="relative w-36 h-36">
            <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
              {/* Background */}
              <circle
                cx="50"
                cy="50"
                r="40"
                fill="transparent"
                stroke="#1e293b"
                strokeWidth="10"
              />
              
              {/* Approved segment */}
              {approvedPct > 0 && (
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="transparent"
                  stroke="#10b981"
                  strokeWidth="10"
                  strokeDasharray={`${approvedStroke} ${C}`}
                  strokeDashoffset={approvedOffset}
                  className="transition-all duration-500"
                />
              )}
              
              {/* Pending segment */}
              {pendingPct > 0 && (
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="transparent"
                  stroke="#f59e0b"
                  strokeWidth="10"
                  strokeDasharray={`${pendingStroke} ${C}`}
                  strokeDashoffset={pendingOffset}
                  className="transition-all duration-500"
                />
              )}

              {/* Rejected segment */}
              {rejectedPct > 0 && (
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="transparent"
                  stroke="#ef4444"
                  strokeWidth="10"
                  strokeDasharray={`${rejectedStroke} ${C}`}
                  strokeDashoffset={rejectedOffset}
                  className="transition-all duration-500"
                />
              )}
            </svg>
            
            {/* Center percentage label */}
            <div className="absolute inset-0 flex flex-col justify-center items-center">
              <span className="text-2xl font-bold font-mono text-white">{approvedPct}%</span>
              <span className="text-[9px] text-gray-500 uppercase tracking-widest font-semibold">Approved</span>
            </div>
          </div>

          {/* Legend Details */}
          <div className="flex-1 flex flex-col gap-2.5 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-emerald-500" />
                <span className="text-gray-400">Approved</span>
              </div>
              <span className="font-semibold font-mono text-gray-200">
                {approvedCount} ({approvedPct}%)
              </span>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-yellow-500" />
                <span className="text-gray-400">Pending</span>
              </div>
              <span className="font-semibold font-mono text-gray-200">
                {pendingCount} ({pendingPct}%)
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-rose-500" />
                <span className="text-gray-400">Rejected</span>
              </div>
              <span className="font-semibold font-mono text-gray-200">
                {rejectedCount} ({rejectedPct}%)
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center p-8 text-center bg-black/10 border border-white/5 rounded-xl">
          <span className="text-xs text-gray-500 italic">No claim records available for ratios calculation.</span>
        </div>
      )}
    </div>
  );
};
export default ApprovalRateChart;
