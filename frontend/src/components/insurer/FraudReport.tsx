import React from 'react';
import { Claim } from '../../types';

interface FraudReportProps {
  claims: Claim[];
}

export const FraudReport: React.FC<FraudReportProps> = ({ claims }) => {
  // Aggregate stats from claims
  let inflationCount = 0;
  let unverifiedCount = 0;
  let normalCount = 0;
  let codeAnomalies = 0;

  claims.forEach((claim) => {
    if (claim.claim_status === 'fraud_detected' || claim.fraud_score > 0.35) {
      if (claim.ai_verification_result.includes('deviation') || claim.ai_verification_result.includes('price')) {
        inflationCount++;
      } else if (claim.ai_verification_result.includes('unverified')) {
        unverifiedCount++;
      } else {
        codeAnomalies++;
      }
    } else {
      normalCount++;
    }
  });

  const total = inflationCount + unverifiedCount + codeAnomalies + normalCount;
  
  // Calculate percentage widths for bars
  const inflationPct = total > 0 ? Math.round((inflationCount / total) * 100) : 0;
  const unverifiedPct = total > 0 ? Math.round((unverifiedCount / total) * 100) : 0;
  const anomaliesPct = total > 0 ? Math.round((codeAnomalies / total) * 100) : 0;
  const normalPct = total > 0 ? Math.round((normalCount / total) * 100) : 0;

  const categories = [
    { label: 'Billing Price Inflation (>30%)', count: inflationCount, pct: inflationPct, color: 'bg-rose-500', barColor: '#f43f5e' },
    { label: 'Unverified Provider Node Origin', count: unverifiedCount, pct: unverifiedPct, color: 'bg-orange-500', barColor: '#f97316' },
    { label: 'Treatment Code Discrepancies', count: codeAnomalies, pct: anomaliesPct, color: 'bg-yellow-500', barColor: '#eab308' },
    { label: 'Standard Verified Claims', count: normalCount, pct: normalPct, color: 'bg-emerald-500', barColor: '#10b981' },
  ];

  return (
    <div className="bg-gray-900/40 border border-white/5 rounded-2xl p-5 backdrop-blur-md space-y-5">
      <div className="flex justify-between items-center pb-2 border-b border-white/5">
        <h4 className="text-sm font-bold text-gray-200">Claims Fraud Profile Distributions</h4>
        <span className="text-[10px] text-gray-500 font-mono">Total Analyzed: {total}</span>
      </div>

      <div className="space-y-4">
        {categories.map((cat, idx) => (
          <div key={idx} className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-gray-400 font-medium">{cat.label}</span>
              <span className="font-mono text-gray-300 font-semibold">{cat.count} ({cat.pct}%)</span>
            </div>
            
            {/* Visual Bar */}
            <div className="w-full bg-gray-800 rounded-full h-2.5 overflow-hidden">
              <div 
                className={`h-2.5 rounded-full transition-all duration-500 ${cat.color}`}
                style={{ width: `${cat.pct}%` }}
              />
            </div>
          </div>
        ))}
      </div>
      
      {/* Visual Analytics Box */}
      {total > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 border-t border-white/5 text-center text-xs">
          <div className="bg-black/10 border border-white/5 rounded-xl p-3">
            <span className="text-gray-500 block">Total Flagged</span>
            <span className="text-base font-bold font-mono text-rose-400 mt-1">
              {inflationCount + unverifiedCount + codeAnomalies}
            </span>
          </div>
          <div className="bg-black/10 border border-white/5 rounded-xl p-3">
            <span className="text-gray-500 block">Detection Rate</span>
            <span className="text-base font-bold font-mono text-orange-400 mt-1">
              {total > 0 ? Math.round(((inflationCount + unverifiedCount + codeAnomalies) / total) * 100) : 0}%
            </span>
          </div>
          <div className="bg-black/10 border border-white/5 rounded-xl p-3">
            <span className="text-gray-500 block">Accredited Share</span>
            <span className="text-base font-bold font-mono text-emerald-400 mt-1">
              {total > 0 ? Math.round((normalCount / total) * 100) : 0}%
            </span>
          </div>
          <div className="bg-black/10 border border-white/5 rounded-xl p-3">
            <span className="text-gray-500 block">Markup Savings</span>
            <span className="text-base font-bold font-mono text-blue-400 mt-1">
              ${((inflationCount * 350) + (unverifiedCount * 150)).toLocaleString()}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
export default FraudReport;
