import React, { useState } from 'react';
import {
  ShieldAlert, Clock, AlertTriangle, DollarSign,
  Activity, Inbox, BarChart2, Building2, Link,
  Eye
} from 'lucide-react';
import { useUserClaims, useHospitalPerformance } from '../hooks/useClaims';
import { ClaimsQueue } from '../components/insurer/ClaimsQueue';
import { ClaimDetailReview } from '../components/insurer/ClaimDetailReview';
import { FraudReport } from '../components/insurer/FraudReport';
import { BlockchainVerification } from '../components/insurer/BlockchainVerification';
import { HospitalPerformanceReport } from '../components/insurer/HospitalPerformanceReport';
import { FraudScoreIndicator } from '../components/shared/FraudScoreIndicator';
import { Claim, User } from '../types';

type InsView = 'queue' | 'fraud' | 'hospitals' | 'blockchain';

const KpiCard: React.FC<{
  label: string; value: string | number; icon: React.ReactNode;
  color: string; meta?: string; delay?: string;
}> = ({ label, value, icon, color, meta, delay }) => (
  <div
    className={`card animate-slide-up ${delay ?? ''}`}
    style={{ borderTop: `4px solid ${color}`, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}
  >
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)' }}>{label}</span>
      <div style={{ color }}>{icon}</div>
    </div>
    <span style={{ fontSize: '2.5rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-primary)' }}>{value}</span>
    {meta && <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{meta}</span>}
  </div>
);

interface InsurerDashboardProps {
  currentUser: User;
}

export const InsurerDashboard: React.FC<InsurerDashboardProps> = ({ currentUser }) => {
  const { data: claims = [], isLoading, refetch } = useUserClaims();
  const { data: performance = [] } = useHospitalPerformance();

  const [currentView, setCurrentView] = useState<InsView>('queue');
  const [selectedClaim, setSelectedClaim] = useState<Claim | null>(null);

  if (isLoading) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
        <div className="hero-header animate-pulse" style={{ height: '200px' }} />
        <div style={{ maxWidth: '1200px', margin: '3rem auto', padding: '0 2rem' }}>
          <div className="h-64 rounded-xl animate-pulse" style={{ background: 'var(--bg-elevated)' }} />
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
    .slice(0, 6);

  const navItems: { id: InsView; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'queue', label: 'Claims Queue', icon: <Inbox className="w-4 h-4" />, badge: pendingCount || undefined },
    { id: 'fraud', label: 'Fraud Profiles', icon: <ShieldAlert className="w-4 h-4" />, badge: fraudCount || undefined },
    { id: 'hospitals', label: 'Hospital Performance', icon: <Building2 className="w-4 h-4" /> },
    { id: 'blockchain', label: 'Blockchain Verify', icon: <Link className="w-4 h-4" /> },
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', display: 'flex', flexDirection: 'column' }}>
      
      {/* ── HERO HEADER ── */}
      <header className="hero-header">
        <div style={{ display: 'inline-block', background: '#F59E0B', color: '#fff', padding: '0.4rem 1rem', fontWeight: 800, fontSize: '0.9rem', letterSpacing: '0.05em', marginBottom: '1rem', borderRadius: '4px' }}>
          INSURER ADJUDICATION
        </div>
        <h1>{currentUser.full_name || 'Insurer Dashboard'}</h1>
        <p>Review claims instantly with real-time AI fraud risk scoring and cryptographic proof.</p>
        
        <div style={{ marginTop: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--bg-elevated)', padding: '0.5rem 1rem', borderRadius: '999px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#10B981', boxShadow: `0 0 8px #10B981` }} />
          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
            NODE SYNCED
          </span>
        </div>
      </header>

      {/* ── HORIZONTAL TABS ── */}
      <nav className="horizontal-tabs">
        {navItems.map(item => (
          <button
            key={item.id}
            onClick={() => { setCurrentView(item.id); setSelectedClaim(null); }}
            className={currentView === item.id && !selectedClaim ? 'active' : ''}
            style={currentView === item.id && !selectedClaim ? { '--fill-violet': 'rgba(245,158,11,0.1)', color: '#F59E0B' } as React.CSSProperties : {}}
          >
            {item.icon} {item.label}
            {item.badge ? (
              <span style={{ background: '#EF4444', color: '#fff', padding: '0.1rem 0.4rem', borderRadius: '999px', fontSize: '0.7rem' }}>
                {item.badge}
              </span>
            ) : null}
          </button>
        ))}
      </nav>

      {/* ── CONTENT ── */}
      <main style={{ flex: 1, maxWidth: '1200px', width: '100%', margin: '0 auto', padding: '3rem 2rem' }}>
        
        {selectedClaim ? (
          <div className="card animate-slide-up" style={{ borderTop: '4px solid #F59E0B' }}>
            <ClaimDetailReview
              claim={selectedClaim}
              onBack={() => { setSelectedClaim(null); refetch(); }}
            />
          </div>
        ) : (
          <>
            {/* VIEW: QUEUE */}
            {currentView === 'queue' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                
                {/* KPI Ribbon */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem' }}>
                  <KpiCard label="Pending Review" value={pendingCount} icon={<Clock />} color="#F59E0B" meta="Awaiting decision" />
                  <KpiCard label="High Risk Flags" value={fraudCount} icon={<ShieldAlert />} color="#EF4444" meta="Requires audit" />
                  <KpiCard label="Detection Rate" value={`${detectionRate}%`} icon={<Activity />} color="#0EA5E9" meta="Fraud catch rate" />
                  <KpiCard label="Fraud Prevented" value={`$${(savingsAmount / 1000).toFixed(1)}k`} icon={<DollarSign />} color="#10B981" meta="Estimated savings" />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '2rem' }}>
                  {/* Left: Queue Table */}
                  <div className="card" style={{ borderTop: '4px solid #F59E0B' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                      <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>Claims Awaiting Decision</h3>
                    </div>
                    <ClaimsQueue claims={claims} onReview={setSelectedClaim} />
                  </div>

                  {/* Right: High Risk Panel */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    <div className="card" style={{ borderTop: '4px solid #EF4444' }}>
                      <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#EF4444' }}>
                        <AlertTriangle className="w-5 h-5" /> High Priority Audits
                      </h3>
                      {highRiskPending.length === 0 ? (
                        <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '1rem' }}>No high-risk claims pending.</div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                          {highRiskPending.map(claim => (
                            <div key={claim.claim_id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '0.8rem', borderBottom: '1px solid var(--border)', cursor: 'pointer' }} onClick={() => setSelectedClaim(claim)}>
                              <div>
                                <div style={{ fontSize: '0.9rem', fontWeight: 700, fontFamily: 'JetBrains Mono', color: 'var(--text-primary)' }}>{claim.claim_number}</div>
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>${claim.total_amount.toFixed(2)}</div>
                              </div>
                              <FraudScoreIndicator score={claim.fraud_score} size="sm" />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* VIEW: FRAUD PROFILES */}
            {currentView === 'fraud' && (
              <div className="card animate-slide-up" style={{ borderTop: '4px solid #EF4444' }}>
                <div style={{ marginBottom: '2rem' }}>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)' }}>Fraud Detection Analytics</h2>
                  <p style={{ color: 'var(--text-secondary)' }}>Deep dive into systemic fraud patterns across the network.</p>
                </div>
                <FraudReport claims={claims} />
              </div>
            )}

            {/* VIEW: HOSPITALS */}
            {currentView === 'hospitals' && (
              <div className="card animate-slide-up" style={{ borderTop: '4px solid #8B5CF6' }}>
                <div style={{ marginBottom: '2rem' }}>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)' }}>Hospital Provider Network</h2>
                  <p style={{ color: 'var(--text-secondary)' }}>Monitor provider risk levels, submission volumes, and credentialing status.</p>
                </div>
                <HospitalPerformanceReport data={performance} />
              </div>
            )}

            {/* VIEW: BLOCKCHAIN */}
            {currentView === 'blockchain' && (
              <div className="card animate-slide-up" style={{ borderTop: '4px solid #10B981' }}>
                <div style={{ marginBottom: '2rem' }}>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)' }}>Cryptographic Ledger Verification</h2>
                  <p style={{ color: 'var(--text-secondary)' }}>Instantly audit any medical bill by querying the tamper-evident hash chain.</p>
                </div>
                <BlockchainVerification />
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default InsurerDashboard;
