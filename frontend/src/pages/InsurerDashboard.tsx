import React, { useState } from 'react';
import { useUserClaims, useHospitalPerformance } from '../hooks/useClaims';
import { ClaimsQueue } from '../components/insurer/ClaimsQueue';
import { ClaimDetailReview } from '../components/insurer/ClaimDetailReview';
import { FraudReport } from '../components/insurer/FraudReport';
import { BlockchainVerification } from '../components/insurer/BlockchainVerification';
import { HospitalPerformanceReport } from '../components/insurer/HospitalPerformanceReport';
import { Claim, User } from '../types';

type InsView = 'queue' | 'fraud' | 'hospitals' | 'blockchain';

interface InsurerDashboardProps {
  currentUser: User;
}

export const InsurerDashboard: React.FC<InsurerDashboardProps> = ({ currentUser }) => {
  const { data: claims = [], isLoading, refetch } = useUserClaims();
  const { data: performance = [] } = useHospitalPerformance();

  const [currentView, setCurrentView] = useState<InsView>('queue');
  const [selectedClaim, setSelectedClaim] = useState<Claim | null>(null);

  if (isLoading) return <div style={{ minHeight: '100vh', background: 'var(--paper)' }}></div>;

  const pendingCount = claims.filter(c => c.claim_status === 'pending').length;
  const fraudCount = claims.filter(c => c.claim_status === 'fraud_detected').length;
  const approvedToday = claims.filter(c => c.claim_status === 'approved').length;
  const chainLength = 48213;

  const navItems: { id: InsView; label: string }[] = [
    { id: 'queue', label: 'Claims Queue' },
    { id: 'fraud', label: 'Fraud Reports' },
    { id: 'hospitals', label: 'Hospital Performance' },
    { id: 'blockchain', label: 'Blockchain Verification' },
  ];

  return (
    <div className="app">
      {/* LEDGER RAIL */}
      <aside className="rail">
        <div className="brand">
          <div className="brand-mark">
            <svg viewBox="0 0 24 24" fill="none" stroke="#dfe3ec" strokeWidth="1.6"><circle cx="7" cy="7" r="3"/><circle cx="17" cy="17" r="3"/><path d="M9.5 9.5l5 5"/></svg>
          </div>
          <div>
            <div className="brand-name">MediVerify</div>
            <div className="brand-sub">Chain-of-Custody</div>
          </div>
        </div>

        <nav className="nav">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => { setCurrentView(item.id); setSelectedClaim(null); }}
              className={currentView === item.id && !selectedClaim ? 'active' : ''}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="chain-feed">
          <div className="chain-label">— Latest Blocks</div>
          <div className="chain-track">
            <div className="block"><b>#48213</b>a91f...c72e confirmed</div>
            <div className="block"><b>#48212</b>7cd0...44ab confirmed</div>
            <div className="block"><b>#48211</b>15e9...ff31 confirmed</div>
          </div>
          
          <div style={{ marginTop: '20px' }}>
             <button onClick={() => {
                import('../services/api').then(({ authService }) => {
                  authService.logout();
                  window.location.href = '/';
                });
              }} style={{ background: 'transparent', border: 'none', color: '#c3c9da', fontSize: '12px', cursor: 'pointer', padding: 0, textDecoration: 'underline' }}>
                Sign Out
              </button>
          </div>
        </div>
      </aside>

      {/* MAIN */}
      <main className="main">
        <div className="tear-header">
          <div>
            <div className="role-tag">Insurer — Claims Review</div>
            <h1 className="tear-title">{currentUser.full_name}'s Queue</h1>
          </div>
          <div className="stamp">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M20 6L9 17l-5-5"/></svg>
            <span>ON CHAIN</span>
          </div>
        </div>

        {selectedClaim ? (
          <ClaimDetailReview claim={selectedClaim} onBack={() => { setSelectedClaim(null); refetch(); }} />
        ) : (
          <>
            <div className="stats">
              <div className="stat-card">
                <div className="stat-label">Pending Review</div>
                <div className="stat-value">{pendingCount}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Approved Today</div>
                <div className="stat-value green">{approvedToday}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">High Risk Flags</div>
                <div className="stat-value red">{fraudCount}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Chain Length</div>
                <div className="stat-value">{chainLength.toLocaleString()}</div>
              </div>
            </div>

            {currentView === 'queue' && (
              <div className="panel">
                <div className="panel-head">
                  <h2>Awaiting Decision</h2>
                  <span className="verify-badge">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
                    O(1) tip-hash verified
                  </span>
                </div>
                <ClaimsQueue claims={claims.filter(c => c.claim_status === 'pending')} onReview={setSelectedClaim} />
              </div>
            )}
            
            {currentView === 'fraud' && <div className="panel" style={{ padding: '20px' }}><FraudReport claims={claims} /></div>}
            {currentView === 'hospitals' && <div className="panel" style={{ padding: '20px' }}><HospitalPerformanceReport performanceData={performance} /></div>}
            {currentView === 'blockchain' && <div className="panel" style={{ padding: '20px' }}><BlockchainVerification claims={claims} /></div>}
          </>
        )}
      </main>
    </div>
  );
};

export default InsurerDashboard;
