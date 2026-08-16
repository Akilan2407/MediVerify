import React, { useState } from 'react';
import { useUserClaims, useHospitals } from '../hooks/useClaims';
import { ClaimSubmissionForm } from '../components/patient/ClaimSubmissionForm';
import { ClaimDetails } from '../components/patient/ClaimDetails';
import { DocumentGallery } from '../components/patient/DocumentGallery';
import { User, Claim } from '../types';
import {
  LayoutDashboard,
  UploadCloud,
  FolderOpen,
  Settings,
} from 'lucide-react';

type PatientView = 'overview' | 'submit' | 'documents' | 'settings';

interface PatientDashboardProps {
  currentUser: User;
}

export const PatientDashboard: React.FC<PatientDashboardProps> = ({ currentUser }) => {
  const { data: claims = [], isLoading, refetch } = useUserClaims();
  const { data: hospitals = [] } = useHospitals();

  const [currentView, setCurrentView] = useState<PatientView>('overview');
  const [selectedClaim, setSelectedClaim] = useState<Claim | null>(null);

  if (isLoading) return <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}></div>;

  const totalClaims = claims.length;
  const approvedClaims = claims.filter(c => c.claim_status === 'approved').length;
  const pendingClaims = claims.filter(c => c.claim_status === 'pending').length;
  const fraudClaims = claims.filter(c => c.claim_status === 'fraud_detected').length;

  const navItems = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'submit', label: 'Submit Claim', icon: UploadCloud },
    { id: 'documents', label: 'Documents', icon: FolderOpen },
    { id: 'settings', label: 'Settings', icon: Settings },
  ] as const;

  return (
    <div className="dash-shell">
      {/* SIDEBAR */}
      <aside className="sidebar">
        {navItems.map(item => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => { setCurrentView(item.id); setSelectedClaim(null); }}
              className={`sidebar-item ${currentView === item.id && !selectedClaim ? 'active' : ''}`}
            >
              <div className="sidebar-icon">
                <Icon style={{ width: '16px', height: '16px' }} />
              </div>
              {item.label}
            </button>
          );
        })}

        {/* Cryptographic metadata in sidebar */}
        <div style={{ marginTop: 'auto', paddingTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', borderTop: '1px solid var(--border)' }}>
          <div style={{ fontSize: '0.65rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>
            — Latest Blocks
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontFamily: 'JetBrains Mono, monospace' }}>
              <span style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>#48213</span> a91f...c72e
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontFamily: 'JetBrains Mono, monospace' }}>
              <span style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>#48212</span> 7cd0...44ab
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontFamily: 'JetBrains Mono, monospace' }}>
              <span style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>#48211</span> 15e9...ff31
            </div>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="dash-content">
        <div className="flex justify-between items-center pb-6 mb-6" style={{ borderBottom: '1px solid var(--border)' }}>
          <div>
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted mb-1">Patient Portal</div>
            <h1 className="text-2xl font-extrabold" style={{ color: 'var(--text-primary)' }}>{currentUser.full_name}'s File</h1>
          </div>
          <div className="px-3 py-1.5 rounded border text-xs font-bold flex items-center gap-1.5" style={{
            borderColor: 'var(--accent-primary)',
            color: 'var(--accent-primary)',
            background: 'var(--fill-violet)'
          }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: '14px', height: '14px' }}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
            <span>SECURE SYSTEM</span>
          </div>
        </div>

        {selectedClaim ? (
          <ClaimDetails claim={selectedClaim} onBack={() => { setSelectedClaim(null); refetch(); }} />
        ) : (
          <>
            {currentView === 'overview' && (
              <>
                {/* STATS GRID */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                  <div className="p-5 rounded-lg border shadow-sm" style={{ borderColor: 'var(--border)', background: 'var(--bg-secondary)' }}>
                    <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>Total Claims</div>
                    <div className="text-3xl font-extrabold" style={{ color: 'var(--text-primary)' }}>{totalClaims}</div>
                  </div>
                  <div className="p-5 rounded-lg border shadow-sm" style={{ borderColor: 'var(--border)', background: 'var(--bg-secondary)' }}>
                    <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>Approved</div>
                    <div className="text-3xl font-extrabold" style={{ color: 'var(--accent-emerald)' }}>{approvedClaims}</div>
                  </div>
                  <div className="p-5 rounded-lg border shadow-sm" style={{ borderColor: 'var(--border)', background: 'var(--bg-secondary)' }}>
                    <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>Pending Review</div>
                    <div className="text-3xl font-extrabold" style={{ color: 'var(--warning)' }}>{pendingClaims}</div>
                  </div>
                  <div className="p-5 rounded-lg border shadow-sm" style={{ borderColor: 'var(--border)', background: 'var(--bg-secondary)' }}>
                    <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>Flags / Issues</div>
                    <div className="text-3xl font-extrabold" style={{ color: 'var(--danger)' }}>{fraudClaims}</div>
                  </div>
                </div>

                {/* TABLE PANEL */}
                <div className="p-6 rounded-lg border shadow-sm" style={{ borderColor: 'var(--border)', background: 'var(--bg-secondary)' }}>
                  <div className="pb-4 mb-4" style={{ borderBottom: '1px solid var(--border)' }}>
                    <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Recent History</h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="pro-table w-full">
                      <thead>
                        <tr>
                          <th>Claim ID</th>
                          <th>Hospital</th>
                          <th className="amount">Amount</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {claims.map((claim) => (
                          <tr key={claim.claim_id}>
                            <td><span className="mono" style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>{claim.claim_number}</span></td>
                            <td>{claim.hospital_name || claim.hospital_id.slice(0, 8)}</td>
                            <td className="amount mono">${claim.total_amount.toFixed(2)}</td>
                            <td>
                              <span style={{ fontSize: '11px', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.5px', color: claim.claim_status === 'approved' ? 'var(--accent-emerald)' : claim.claim_status === 'pending' ? 'var(--warning)' : 'var(--danger)' }}>
                                {claim.claim_status}
                              </span>
                            </td>
                            <td>
                              <button
                                className="px-3 py-1 text-xs font-bold rounded border cursor-pointer transition-all"
                                onClick={() => setSelectedClaim(claim)}
                                style={{
                                  borderColor: 'var(--border)',
                                  background: 'transparent',
                                  color: 'var(--text-primary)',
                                }}
                                onMouseEnter={e => {
                                  (e.currentTarget as HTMLButtonElement).style.background = 'var(--bg-hover)';
                                }}
                                onMouseLeave={e => {
                                  (e.currentTarget as HTMLButtonElement).style.background = 'transparent';
                                }}
                              >
                                View
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}

            {currentView === 'submit' && (
              <div className="p-6 rounded-lg border shadow-sm" style={{ borderColor: 'var(--border)', background: 'var(--bg-secondary)' }}>
                <ClaimSubmissionForm patientId={currentUser.user_id} hospitals={hospitals} onSuccess={() => { refetch(); setCurrentView('overview'); }} onCancel={() => setCurrentView('overview')} />
              </div>
            )}

            {currentView === 'documents' && (
              <div className="p-6 rounded-lg border shadow-sm" style={{ borderColor: 'var(--border)', background: 'var(--bg-secondary)' }}>
                <DocumentGallery />
              </div>
            )}

            {currentView === 'settings' && (
              <div className="p-6 rounded-lg border shadow-sm" style={{ borderColor: 'var(--border)', background: 'var(--bg-secondary)' }}>
                <h2 className="text-lg font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Settings</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Patient portal configuration and key pair controls.</p>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default PatientDashboard;
