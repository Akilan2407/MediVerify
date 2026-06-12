import React from 'react';
import { AlertTriangle, ShieldAlert } from 'lucide-react';

interface FraudAlertProps {
  claimNumber: string;
  score: number;
  reason?: string;
  onInvestigate?: () => void;
}

export const FraudAlert: React.FC<FraudAlertProps> = ({
  claimNumber,
  score,
  reason,
  onInvestigate,
}) => {
  const isCritical = score > 0.9;
  const pct = Math.round(score * 100);

  const borderColor = isCritical ? 'rgba(239,68,68,0.25)' : 'rgba(249,115,22,0.25)';
  const bg = isCritical ? 'rgba(239,68,68,0.06)' : 'rgba(249,115,22,0.06)';

  return (
    <div
      className="rounded-xl p-4 flex gap-4 items-start"
      style={{ background: bg, border: `1px solid ${borderColor}` }}
    >
      <div
        className="p-2 rounded-lg"
        style={{ background: isCritical ? 'rgba(239,68,68,0.1)' : 'rgba(249,115,22,0.1)' }}
      >
        {isCritical
          ? <ShieldAlert className="w-5 h-5 text-red-500" />
          : <AlertTriangle className="w-5 h-5 text-orange-500" />
        }
      </div>
      <div className="flex-1">
        <h4 className={`font-semibold text-sm ${isCritical ? 'text-red-500' : 'text-orange-500'}`}>
          {isCritical ? 'CRITICAL FRAUD SHIELD ALERT' : 'HIGH RISK AUDIT ALERT'}
        </h4>
        <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
          Claim <span className="font-mono font-semibold" style={{ color: 'var(--text-primary)' }}>{claimNumber}</span> has been flagged with a fraud index of <span className="font-mono font-bold" style={{ color: 'var(--text-primary)' }}>{pct}%</span>.
        </p>
        {reason && (
          <p
            className="text-xs mt-2 px-3 py-1.5 rounded-lg italic"
            style={{
              color: 'var(--text-secondary)',
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border)',
            }}
          >
            AI Diagnosis: {reason}
          </p>
        )}
      </div>
      {onInvestigate && (
        <button
          onClick={onInvestigate}
          className="text-xs px-3 py-1.5 rounded-lg font-semibold text-white transition-all"
          style={{
            background: isCritical ? '#ef4444' : '#f97316',
            cursor: 'pointer',
          }}
        >
          Investigate
        </button>
      )}
    </div>
  );
};
export default FraudAlert;
