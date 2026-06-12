import React from 'react';

interface FraudScoreIndicatorProps {
  score: number;
}

export const FraudScoreIndicator: React.FC<FraudScoreIndicatorProps> = ({ score }) => {
  const pct = Math.round(score * 100);
  let color = 'text-emerald-500';
  let bgBar = 'bg-emerald-500';
  let label = 'Low Risk';

  if (score > 0.9) {
    color = 'text-red-500 font-bold';
    bgBar = 'bg-red-600';
    label = 'Critical Risk';
  } else if (score > 0.7) {
    color = 'text-orange-500 font-semibold';
    bgBar = 'bg-orange-500';
    label = 'High Risk';
  } else if (score > 0.35) {
    color = 'text-yellow-500';
    bgBar = 'bg-yellow-500';
    label = 'Medium Risk';
  }

  return (
    <div className="flex flex-col gap-1.5 w-full">
      <div className="flex justify-between items-center text-xs">
        <span className="font-medium" style={{ color: 'var(--text-secondary)' }}>Fraud Score</span>
        <span className={`font-mono ${color}`}>{pct}% ({label})</span>
      </div>
      <div className="w-full rounded-full h-1.5 overflow-hidden" style={{ background: 'var(--bg-elevated)' }}>
        <div
          className={`h-1.5 rounded-full transition-all duration-500 ${bgBar}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};
export default FraudScoreIndicator;
