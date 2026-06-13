import React, { useState } from 'react';
import {
  ShieldAlert, Clock, AlertTriangle, DollarSign,
  Activity, Inbox, BarChart2, Building2
} from 'lucide-react';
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

  if (isLoading) {
    return (
      <div className="dash-page animate-pulse">
        <div className="h-12 rounded-xl w-64" style={{ background: 'var(--bg-elevated)' }} />
        <div className="stats-grid">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 rounded-xl" style={{ background: 'var(--bg-elevated)' }} />
          ))}
        </div>
      </div>
    );
  }

  const pendingCount  = claims.filter(c => c.claim_status === 'pending').length;
  const fraudCount    = claims.filter(c => c.claim_status === 'fraud_detected').length;
  const totalCount    = claims.length;
  const detectionRate = totalCount > 0 ? Math.round((fraudCount / totalCount) * 100) : 0;
  const savingsAmount = claims
    .filter(c => c.claim_status === 'fraud_detected' || c.claim_status === 'rejected')
    .reduce((sum, c) => sum + c.total_amount, 0);
  const highRiskPending = claims
    .filter(c => c.claim_status === 'pending' && c.fraud_score > 0.7)
    .sort((a, b) => b.fraud_score - a.fraud_score)
    .slice(0, 5);

  const tabs = [
    { id: 'queue',     label: 'Claims Queue',        icon: <Inbox      className="w-3.5 h-3.5" /> },
    { id: 'fraud',     label: 'Fraud Profiles',       icon: <ShieldAlert className="w-3.5 h-3.5" /> },
    { id: 'hospitals', label: 'Accredited Hospitals', icon: <Building2  className="w-3.5 h-3.5" /> },
  ] as const;

  return (
    <div className="dash-page animate-fade-up">
      {/* Header */}
      <div className="dash-header">
        <div>
          <h2 className="dash-title">Insurer Adjuster Portal</h2>
          <p className="dash-subtitle">Claims Audit &amp; Crypto Anchor Panel</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="pill pill-blue">
            <Activity className="w-3 h-3" /> Live
          </div>
          {fraudCount > 0 && (
            <div className="pill pill-red animate-soft-pulse">
              <AlertTriangle className="w-3 h-3" /> {fraudCount} Fraud Detected
            </div>
          )}
        </div>
      </div>

      {selectedClaim ? (
        <ClaimDetailReview claim={selectedClaim} onBack={() => { setSelectedClaim(null); refetch(); }} />
      ) : (
        <>
          {/* Tabs */}
          <div className="dash-tabs">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setCurrentView(tab.id)}
                className={`dash-tab ${currentView === tab.id ? 'active' : ''}`}
              >
                <span className="flex items-center gap-1.5">{tab.icon}{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Fraud Profiles tab */}
          {currentView === 'fraud' && (
            <div className="dash-page">
              <FraudReport claims={claims} />
              <BlockchainVerification claims={claims} />
            </div>
          )}

          {/* Hospitals tab */}
          {currentView === 'hospitals' && (
            <HospitalPerformanceReport performanceData={performance} />
          )}

          {/* Claims Queue tab */}
          {currentView === 'queue' && (
            <div className="dash-page">
              {/* KPIs */}
              <div className="stats-grid">
                <StatCard title="Awaiting Review" value={pendingCount}  icon={<Clock      className="w-4 h-4 text-yellow-400" />} glowColor="yellow" />
                <StatCard title="Detected Fraud"  value={fraudCount}   icon={<ShieldAlert className="w-4 h-4 text-rose-400"  />} glowColor="red"    />
                <StatCard
                  title="Audit Savings"
                  value={`$${savingsAmount.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`}
                  icon={<DollarSign className="w-4 h-4 text-emerald-400" />}
                  glowColor="green"
                />
                <StatCard title="Detection Rate" value={`${detectionRate}%`} icon={<BarChart2 className="w-4 h-4 text-blue-400" />} glowColor="blue" />
              </div>

              {/* Content grid */}
              <div className="content-grid">
                {/* Claims queue */}
                <ClaimsQueue claims={claims} onReview={(claim) => setSelectedClaim(claim)} />

                {/* Right sidebar */}
                <div className="dash-page" style={{ gap: '1rem' }}>
                  {/* High-risk panel */}
                  <div className="card">
                    <h4 className="section-title flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-rose-400 animate-soft-pulse" />
                      Critical Risk Claims
                      <span className="pill pill-red ml-auto">&gt; 70%</span>
                    </h4>
                    {highRiskPending.length > 0 ? (
                      <div className="flex flex-col gap-2">
                        {highRiskPending.map(claim => (
                          <div
                            key={claim.claim_id}
                            onClick={() => setSelectedClaim(claim)}
                            className="rounded-xl p-3.5 flex flex-col gap-2 cursor-pointer"
                            style={{
                              background: 'rgba(240,82,82,0.04)',
                              border:     '1px solid rgba(240,82,82,0.14)',
                              transition: 'all 0.18s',
                            }}
                            onMouseEnter={e => (e.currentTarget.style.background = 'rgba(240,82,82,0.08)')}
                            onMouseLeave={e => (e.currentTarget.style.background = 'rgba(240,82,82,0.04)')}
                          >
                            <div className="flex justify-between items-center text-xs">
                              <span className="font-bold font-mono" style={{ color: 'var(--text-primary)' }}>
                                {claim.claim_number}
                              </span>
                              <span className="font-mono text-rose-400 font-bold">
                                {Math.round(claim.fraud_score * 100)}% Risk
                              </span>
                            </div>
                            <div className="flex justify-between items-center" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                              <span>Billed: ${claim.total_amount.toFixed(2)}</span>
                              <span>{claim.hospital_name || claim.hospital_id}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs italic mt-2" style={{ color: 'var(--text-muted)' }}>
                        No critical pending claims. System healthy.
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
