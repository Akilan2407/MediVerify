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
  
  const bgClass = isCritical 
    ? 'bg-red-500/10 border-red-500/20 text-red-400' 
    : 'bg-orange-500/10 border-orange-500/20 text-orange-400';
    
  return (
    <div className={`border rounded-xl p-4 flex gap-4 items-start ${bgClass}`}>
      <div className={`p-2 rounded-lg ${isCritical ? 'bg-red-500/10' : 'bg-orange-500/10'}`}>
        {isCritical ? <ShieldAlert className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
      </div>
      <div className="flex-1">
        <h4 className="font-semibold text-sm">
          {isCritical ? 'CRITICAL FRAUD SHIELD ALERT' : 'HIGH RISK AUDIT ALERT'}
        </h4>
        <p className="text-xs text-gray-400 mt-1">
          Claim <span className="font-mono font-semibold text-gray-200">{claimNumber}</span> has been flagged by AI rules with a fraud index of <span className="font-mono font-bold text-gray-200">{pct}%</span>.
        </p>
        {reason && (
          <p className="text-xs text-gray-300 mt-2 bg-black/20 px-3 py-1.5 rounded-lg border border-white/5 italic">
            AI Diagnosis: {reason}
          </p>
        )}
      </div>
      {onInvestigate && (
        <button
          onClick={onInvestigate}
          className={`text-xs px-3 py-1.5 rounded-lg font-semibold border transition-all duration-200 ${
            isCritical 
              ? 'bg-red-500 text-white border-red-600 hover:bg-red-600' 
              : 'bg-orange-500 text-white border-orange-600 hover:bg-orange-600'
          }`}
        >
          Investigate
        </button>
      )}
    </div>
  );
};
export default FraudAlert;
