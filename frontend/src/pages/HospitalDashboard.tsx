import React, { useState } from 'react';
import { useUserClaims, usePricingList } from '../hooks/useClaims';
import { BatchClaimSubmission } from '../components/hospital/BatchClaimSubmission';
import { BillValidationReport } from '../components/hospital/BillValidationReport';
import { HospitalVerificationForm } from '../components/hospital/HospitalVerificationForm';
import { User } from '../types';

type HospView = 'overview' | 'batch' | 'verification' | 'billing';

interface HospitalDashboardProps {
  currentUser: User;
}

export const HospitalDashboard: React.FC<HospitalDashboardProps> = ({ currentUser }) => {
  const { data: claims = [], isLoading, refetch } = useUserClaims();
  const { data: pricing = [] } = usePricingList();
  const [currentView, setCurrentView] = useState<HospView>('overview');

  const pricingMap: Record<string, number> = {};
  pricing.forEach(p => { pricingMap[p.bill_item_name] = p.standard_price; });

  if (isLoading) return <div style={{ minHeight: '100vh', background: 'var(--paper)' }}></div>;

  const totalClaims = claims.length;
  const approvedClaims = claims.filter(c => c.claim_status === 'approved').length;
  const pendingClaims = claims.filter(c => c.claim_status === 'pending').length;
  const approvalRate = totalClaims > 0 ? Math.round((approvedClaims / totalClaims) * 100) : 0;

  const navItems: { id: HospView; label: string }[] = [
    { id: 'overview', label: 'Dashboard' },
    { id: 'batch', label: 'Submit Claims' },
    { id: 'billing', label: 'Billing Report' },
    { id: 'verification', label: 'Accreditation' },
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
              onClick={() => setCurrentView(item.id)}
              className={currentView === item.id ? 'active' : ''}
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
            <div className="role-tag">Hospital Provider Console</div>
            <h1 className="tear-title">{currentUser.full_name || 'Hospital Node'}</h1>
          </div>
          <div className="stamp" style={{ borderColor: currentUser.is_verified ? 'var(--green)' : 'var(--amber)', color: currentUser.is_verified ? 'var(--green)' : 'var(--amber)' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M20 6L9 17l-5-5"/></svg>
            <span>{currentUser.is_verified ? 'VERIFIED' : 'PENDING'}</span>
          </div>
        </div>

        {currentView === 'overview' && (
          <>
            <div className="stats">
              <div className="stat-card">
                <div className="stat-label">Total Submissions</div>
                <div className="stat-value">{totalClaims}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Approval Rate</div>
                <div className="stat-value green">{approvalRate}%</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Pending Processing</div>
                <div className="stat-value">{pendingClaims}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Rejected</div>
                <div className="stat-value red">{claims.filter(c => c.claim_status === 'rejected').length}</div>
              </div>
            </div>

            <div className="panel">
              <div className="panel-head">
                <h2>Submission History</h2>
              </div>
              <table>
                <thead>
                  <tr>
                    <th>Claim ID</th>
                    <th>Patient</th>
                    <th>Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {claims.map((claim) => (
                    <tr key={claim.claim_id}>
                      <td><span className="claim-id">{claim.claim_number}</span></td>
                      <td>{claim.patient_id.slice(0,8)}...</td>
                      <td className="amount">${claim.total_amount.toFixed(2)}</td>
                      <td>
                        <span style={{ fontSize: '11px', textTransform: 'uppercase', fontWeight: 500, letterSpacing: '0.5px', color: claim.claim_status === 'approved' ? 'var(--green)' : 'var(--ink)' }}>
                          {claim.claim_status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {currentView === 'batch' && (
          <div className="panel" style={{ padding: '24px' }}>
            <h2 style={{ fontFamily: '"Fraunces", serif', marginBottom: '16px', fontSize: '18px' }}>Batch Submission</h2>
            <BatchClaimSubmission hospitalId={currentUser.user_id} onSuccess={refetch} />
          </div>
        )}

        {currentView === 'billing' && (
          <div className="panel" style={{ padding: '24px' }}>
            <h2 style={{ fontFamily: '"Fraunces", serif', marginBottom: '16px', fontSize: '18px' }}>Billing Report</h2>
            <BillValidationReport claims={claims} pricingMap={pricingMap} />
          </div>
        )}

        {currentView === 'verification' && (
          <div className="panel" style={{ padding: '24px' }}>
            <h2 style={{ fontFamily: '"Fraunces", serif', marginBottom: '16px', fontSize: '18px' }}>Institutional Accreditation</h2>
            <HospitalVerificationForm hospitalName={currentUser.full_name || currentUser.user_id} isVerified={currentUser.is_verified || false} onSubmitVerification={() => refetch()} />
          </div>
        )}
      </main>
    </div>
  );
};

export default HospitalDashboard;
