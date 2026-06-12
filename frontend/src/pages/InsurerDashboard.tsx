import React, { useState } from 'react';
import { ShieldAlert, Clock, AlertTriangle, DollarSign, Activity, Inbox } from 'lucide-react';
import { useUserClaims, useHospitalPerformance } from '../hooks/useClaims';
import { StatCard } from '../components/shared/StatCard';
import { ClaimsQueue } from '../components/insurer/ClaimsQueue';
import { ClaimDetailReview } from '../components/insurer/ClaimDetailReview';
import { FraudReport } from '../components/insurer/FraudReport';
import { BlockchainVerification } from '../components/insurer/BlockchainVerification';
import { HospitalPerformanceReport } from '../components/insurer/HospitalPerformanceReport';
import { Claim } from '../types';

export const InsurerDashboard: React.FC = () => {
  const { data: claims = [], isLoading, refetch } = useUserClaims();
  const { data: performance = [] } = useHospitalPerformance();

  const [currentView, setCurrentView] = useState<'queue' | 'fraud' | 'hospitals'>('queue');
  const [selectedClaim, setSelectedClaim] = useState<Claim | null>(null);

  const tabClass = (active: boolean) =>
    `pb-2 font-semibold border-b-2 transition cursor-pointer text-xs ${
      active ? 'border-blue-500 text-blue-500' : 'border-transparent'
    }`;

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 rounded-xl w-48" style={{ background: 'var(--bg-elevated)' }} />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 rounded-xl" style={{ background: 'var(--bg-elevated)' }} />
          ))}
        </div>
      </div>
    );
  }

  const pendingCount = claims.filter(c => c.claim_status === 'pending').length;
  const fraudCount = claims.filter(c => c.claim_status === 'fraud_detected').length;
  const totalCount = claims.length;
  const detectionRate = totalCount > 0 ? Math.round((fraudCount / totalCount) * 100) : 0;
  const savingsAmount = claims
    .filter(c => c.claim_status === 'fraud_detected' || c.claim_status === 'rejected')
    .reduce((sum, c) => sum + c.total_amount, 0);
  const highRiskPending = claims
    .filter(c => c.claim_status === 'pending' && c.fraud_score > 0.7)
    .sort((a, b) => b.fraud_score - a.fraud_score)
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="pb-3" style={{ borderBottom: '1px solid var(--border)' }}>
        <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>Insurer Adjuster Portal</h2>
        <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Claims Audit and Crypto Anchor Panel</p>
      </div>

      {selectedClaim ? (
        <ClaimDetailReview claim={selectedClaim} onBack={() => { setSelectedClaim(null); refetch(); }} />
      ) : (
        <>
          {/* Tabs */}
          <div className="flex gap-5 pb-1" style={{ borderBottom: '1px solid var(--border)' }}>
            <button onClick={() => setCurrentView('queue')} className={tabClass(currentView === 'queue')}
              style={currentView !== 'queue' ? { color: 'var(--text-secondary)' } : undefined}>Claims Queue</button>
            <button onClick={() => setCurrentView('fraud')} className={tabClass(currentView === 'fraud')}
              style={currentView !== 'fraud' ? { color: 'var(--text-secondary)' } : undefined}>Fraud Profiles</button>
            <button onClick={() => setCurrentView('hospitals')} className={tabClass(currentView === 'hospitals')}
              style={currentView !== 'hospitals' ? { color: 'var(--text-secondary)' } : undefined}>Accredited Hospitals</button>
          </div>

          {currentView === 'fraud' && (
            <div className="grid grid-cols-1 gap-6">
              <FraudReport claims={claims} />
              <BlockchainVerification claims={claims} />
            </div>
          )}

          {currentView === 'hospitals' && <HospitalPerformanceReport performanceData={performance} />}

          {currentView === 'queue' && (
            <div className="space-y-6">
              {/* KPIs */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard title="Awaiting Review" value={pendingCount} icon={<Clock className="w-4 h-4 text-yellow-400" />} glowColor="yellow" />
                <StatCard title="Detected Fraud" value={fraudCount} icon={<ShieldAlert className="w-4 h-4 text-rose-400" />} glowColor="red" />
                <StatCard title="Audit Savings" value={`$${savingsAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} icon={<DollarSign className="w-4 h-4 text-emerald-400" />} glowColor="green" />
                <StatCard title="Detection Rate" value={`${detectionRate}%`} icon={<Activity className="w-4 h-4 text-blue-400" />} glowColor="blue" />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                  <ClaimsQueue claims={claims} onReview={(claim) => setSelectedClaim(claim)} />
                </div>
                <div className="space-y-6">
                  {/* High risk panel */}
                  <div className="card">
                    <h4 className="text-xs font-bold text-rose-500 uppercase tracking-wider flex items-center gap-1.5 animate-soft-pulse">
                      <AlertTriangle className="w-4 h-4 text-rose-500" /> Critical Risk Claims (&gt; 70%)
                    </h4>
                    {highRiskPending.length > 0 ? (
                      <div className="space-y-3 mt-4">
                        {highRiskPending.map((claim) => (
                          <div
                            key={claim.claim_id}
                            onClick={() => setSelectedClaim(claim)}
                            className="rounded-xl p-3.5 flex flex-col gap-2 cursor-pointer transition-all hover:translate-y-[-1px]"
                            style={{
                              background: 'rgba(239,68,68,0.03)',
                              border: '1px solid rgba(239,68,68,0.12)',
                            }}
                          >
                            <div className="flex justify-between items-center text-xs">
                              <span className="font-bold" style={{ color: 'var(--text-primary)' }}>{claim.claim_number}</span>
                              <span className="font-mono text-rose-500 font-bold">{Math.round(claim.fraud_score * 100)}% Risk</span>
                            </div>
                            <div className="flex justify-between items-center text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                              <span>Billed: ${claim.total_amount.toFixed(2)}</span>
                              <span>Provider: {claim.hospital_name || claim.hospital_id}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs italic py-2 mt-3" style={{ color: 'var(--text-secondary)' }}>
                        No critical pending claims. Excellent.
                      </p>
                    )}
                  </div>
                  <BlockchainVerification claims={claims} />
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
export default InsurerDashboard;
