import React, { useState } from 'react';
import { useUserClaims, useHospitals } from '../hooks/useClaims';
import { ClaimSubmissionForm } from '../components/patient/ClaimSubmissionForm';
import { ClaimDetails } from '../components/patient/ClaimDetails';
import { DocumentGallery } from '../components/patient/DocumentGallery';
import { User as UserType, Claim } from '../types';

type PatView = 'overview' | 'submit' | 'documents' | 'settings';

interface PatientDashboardProps {
  currentUser: UserType;
}

export const PatientDashboard: React.FC<PatientDashboardProps> = ({ currentUser }) => {
  const { data: claims = [], isLoading, refetch } = useUserClaims();
  const { data: hospitals = [] } = useHospitals();

  const [currentView, setCurrentView] = useState<PatView>('overview');
  const [selectedClaim, setSelectedClaim] = useState<Claim | null>(null);

  if (isLoading) return <div style={{ minHeight: '100vh', background: 'var(--paper)' }}></div>;

  const totalClaims = claims.length;
  const approvedClaims = claims.filter(c => c.claim_status === 'approved').length;
  const pendingClaims = claims.filter(c => c.claim_status === 'pending').length;
  const fraudClaims = claims.filter(c => c.claim_status === 'fraud_detected').length;

  const navItems: { id: PatView; label: string }[] = [
    { id: 'overview', label: 'My Claims' },
    { id: 'submit', label: 'Submit Claim' },
    { id: 'documents', label: 'Documents' },
    { id: 'settings', label: 'Settings' },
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
            <div className="role-tag">Patient Portal</div>
            <h1 className="tear-title">{currentUser.full_name}'s File</h1>
          </div>
          <div className="stamp">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M20 6L9 17l-5-5"/></svg>
            <span>SECURE</span>
          </div>
        </div>

        {selectedClaim ? (
          <ClaimDetails claim={selectedClaim} onBack={() => { setSelectedClaim(null); refetch(); }} />
        ) : (
          <>
            {currentView === 'overview' && (
              <>
                <div className="stats">
                  <div className="stat-card">
                    <div className="stat-label">Total Claims</div>
                    <div className="stat-value">{totalClaims}</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">Approved</div>
                    <div className="stat-value green">{approvedClaims}</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">Pending</div>
                    <div className="stat-value">{pendingClaims}</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">Alerts</div>
                    <div className="stat-value red">{fraudClaims}</div>
                  </div>
                </div>
                
                <div className="panel">
                  <div className="panel-head">
                    <h2>Recent History</h2>
                  </div>
                  <table>
                    <thead>
                      <tr>
                        <th>Claim ID</th>
                        <th>Hospital</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {claims.map((claim) => (
                        <tr key={claim.claim_id}>
                          <td><span className="claim-id">{claim.claim_number}</span></td>
                          <td>{claim.hospital_name || claim.hospital_id.slice(0,8)}</td>
                          <td className="amount">${claim.total_amount.toFixed(2)}</td>
                          <td>
                            <span style={{ fontSize: '11px', textTransform: 'uppercase', fontWeight: 500, letterSpacing: '0.5px', color: claim.claim_status === 'approved' ? 'var(--green)' : 'var(--ink)' }}>
                              {claim.claim_status}
                            </span>
                          </td>
                          <td>
                            <button className="btn" onClick={() => setSelectedClaim(claim)} style={{ border: '1px solid var(--line)', background: 'transparent', color: 'var(--ink)' }}>View</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {currentView === 'submit' && (
              <div className="panel" style={{ padding: '24px' }}>
                <ClaimSubmissionForm patientId={currentUser.user_id} hospitals={hospitals} onSuccess={() => { refetch(); setCurrentView('overview'); }} onCancel={() => setCurrentView('overview')} />
              </div>
            )}
            
            {currentView === 'documents' && <div className="panel" style={{ padding: '24px' }}><DocumentGallery /></div>}
            {currentView === 'settings' && <div className="panel" style={{ padding: '24px' }}>Settings</div>}
          </>
        )}
      </main>
    </div>
  );
};

export default PatientDashboard;
