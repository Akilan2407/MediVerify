import React from 'react';
import { Claim } from '../../types';

interface FraudReportProps { claims: Claim[]; }

export const FraudReport: React.FC<FraudReportProps> = ({ claims }) => {
  let inflationCount = 0, unverifiedCount = 0, normalCount = 0, codeAnomalies = 0;

  claims.forEach((claim) => {
    if (claim.claim_status === 'fraud_detected' || claim.fraud_score > 0.35) {
      if (claim.ai_verification_result.includes('deviation') || claim.ai_verification_result.includes('price')) inflationCount++;
      else if (claim.ai_verification_result.includes('unverified')) unverifiedCount++;
      else codeAnomalies++;
    } else normalCount++;
  });

  const total = inflationCount + unverifiedCount + codeAnomalies + normalCount;
  const categories = [
    { label: 'Billing Price Inflation (>30%)', count: inflationCount, pct: total > 0 ? Math.round((inflationCount / total) * 100) : 0, color: 'bg-rose-500' },
    { label: 'Unverified Provider Origin', count: unverifiedCount, pct: total > 0 ? Math.round((unverifiedCount / total) * 100) : 0, color: 'bg-orange-500' },
    { label: 'Treatment Code Discrepancies', count: codeAnomalies, pct: total > 0 ? Math.round((codeAnomalies / total) * 100) : 0, color: 'bg-yellow-500' },
    { label: 'Standard Verified Claims', count: normalCount, pct: total > 0 ? Math.round((normalCount / total) * 100) : 0, color: 'bg-emerald-500' },
  ];

  return (
    <div className="card space-y-5">
      <div className="flex justify-between items-center pb-2" style={{ borderBottom: '1px solid var(--border)' }}>
        <h4 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Fraud Profile Distribution</h4>
        <span className="text-[10px] font-mono" style={{ color: 'var(--text-secondary)' }}>Analyzed: {total}</span>
      </div>

      <div className="space-y-4">
        {categories.map((cat, idx) => (
          <div key={idx} className="space-y-2">
            <div className="flex justify-between text-xs">
              <span style={{ color: 'var(--text-secondary)' }}>{cat.label}</span>
              <span className="font-mono font-semibold" style={{ color: 'var(--text-primary)' }}>{cat.count} ({cat.pct}%)</span>
            </div>
            <div className="w-full rounded-full h-2.5 overflow-hidden" style={{ background: 'var(--bg-elevated)' }}>
              <div className={`h-2.5 rounded-full transition-all duration-500 ${cat.color}`} style={{ width: `${cat.pct}%` }} />
            </div>
          </div>
        ))}
      </div>

      {total > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-3 text-center text-xs" style={{ borderTop: '1px solid var(--border)' }}>
          {[
            { label: 'Total Flagged', value: inflationCount + unverifiedCount + codeAnomalies, color: 'text-rose-400' },
            { label: 'Detection Rate', value: `${Math.round(((inflationCount + unverifiedCount + codeAnomalies) / total) * 100)}%`, color: 'text-orange-400' },
            { label: 'Accredited Share', value: `${Math.round((normalCount / total) * 100)}%`, color: 'text-emerald-400' },
            { label: 'Markup Savings', value: `$${((inflationCount * 350) + (unverifiedCount * 150)).toLocaleString()}`, color: 'text-blue-400' },
          ].map((stat, idx) => (
            <div key={idx} className="rounded-xl p-3" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
              <span className="block" style={{ color: 'var(--text-secondary)' }}>{stat.label}</span>
              <span className={`text-base font-bold font-mono mt-1 ${stat.color}`}>{stat.value}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
export default FraudReport;
