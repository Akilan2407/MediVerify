import React, { useState } from 'react';
import { useUserClaims, usePricingList } from '../hooks/useClaims';
import { BatchClaimSubmission } from '../components/hospital/BatchClaimSubmission';
import { BillValidationReport } from '../components/hospital/BillValidationReport';
import { HospitalVerificationForm } from '../components/hospital/HospitalVerificationForm';
import { User } from '../types';
import {
  LayoutDashboard,
  UploadCloud,
  FileBarChart2,
  Award,
} from 'lucide-react';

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

  if (isLoading) return <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}></div>;

  const totalClaims = claims.length;
  const approvedClaims = claims.filter(c => c.claim_status === 'approved').length;
  const pendingClaims = claims.filter(c => c.claim_status === 'pending').length;
  const approvalRate = totalClaims > 0 ? Math.round((approvedClaims / totalClaims) * 100) : 0;

  const navItems = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'batch', label: 'Submit Claims', icon: UploadCloud },
    { id: 'billing', label: 'Billing Report', icon: FileBarChart2 },
    { id: 'verification', label: 'Accreditation', icon: Award },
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
              onClick={() => setCurrentView(item.id)}
              className={`sidebar-item ${currentView === item.id ? 'active' : ''}`}
            >
              <div className="sidebar-icon">
                <Icon style={{ width: '16px', height: '16px' }} />
              </div>
              {item.label}
            </button>
          );
        })}

        {/* Cryptographic block tracker at bottom of sidebar */}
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
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted mb-1">Hospital Provider Console</div>
            <h1 className="text-2xl font-extrabold" style={{ color: 'var(--text-primary)' }}>{currentUser.full_name || 'Hospital Node'}</h1>
          </div>
          <div className="px-3 py-1.5 rounded border text-xs font-bold flex items-center gap-1.5" style={{
            borderColor: currentUser.is_verified ? 'var(--accent-emerald)' : 'var(--warning)',
            color: currentUser.is_verified ? 'var(--accent-emerald)' : 'var(--warning)',
            background: currentUser.is_verified ? 'var(--fill-emerald)' : 'var(--fill-amber)'
          }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: '14px', height: '14px' }}><path d="M20 6L9 17l-5-5" /></svg>
            <span>{currentUser.is_verified ? 'VERIFIED NODE' : 'UNVERIFIED NODE'}</span>
          </div>
        </div>

        {currentView === 'overview' && (
          <>
            {/* STATS GRID */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <div className="p-5 rounded-lg border shadow-sm" style={{ borderColor: 'var(--border)', background: 'var(--bg-secondary)' }}>
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>Total Submissions</div>
                <div className="text-3xl font-extrabold" style={{ color: 'var(--text-primary)' }}>{totalClaims}</div>
              </div>
              <div className="p-5 rounded-lg border shadow-sm" style={{ borderColor: 'var(--border)', background: 'var(--bg-secondary)' }}>
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>Approved Claims</div>
                <div className="text-3xl font-extrabold" style={{ color: 'var(--accent-emerald)' }}>{approvedClaims}</div>
              </div>
              <div className="p-5 rounded-lg border shadow-sm" style={{ borderColor: 'var(--border)', background: 'var(--bg-secondary)' }}>
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>Pending Review</div>
                <div className="text-3xl font-extrabold" style={{ color: 'var(--warning)' }}>{pendingClaims}</div>
              </div>
              <div className="p-5 rounded-lg border shadow-sm" style={{ borderColor: 'var(--border)', background: 'var(--bg-secondary)' }}>
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1" style={{ color: 'var(--text-secondary)' }}>Accreditation Rate</div>
                <div className="text-3xl font-extrabold" style={{ color: 'var(--accent-secondary)' }}>{approvalRate}%</div>
              </div>
            </div>

            {/* RECENT SUBMISSIONS PANEL */}
            <div className="p-6 rounded-lg border shadow-sm" style={{ borderColor: 'var(--border)', background: 'var(--bg-secondary)' }}>
              <div className="pb-4 mb-4" style={{ borderBottom: '1px solid var(--border)' }}>
                <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Submission History</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="pro-table w-full">
                  <thead>
                    <tr>
                      <th>Claim ID</th>
                      <th>Patient</th>
                      <th className="amount">Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {claims.map((claim) => (
                      <tr key={claim.claim_id}>
                        <td><span className="mono" style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>{claim.claim_number}</span></td>
                        <td>{claim.patient_id.slice(0, 8)}...</td>
                        <td className="amount mono">${claim.total_amount.toFixed(2)}</td>
                        <td>
                          <span style={{ fontSize: '11px', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.5px', color: claim.claim_status === 'approved' ? 'var(--accent-emerald)' : claim.claim_status === 'pending' ? 'var(--warning)' : 'var(--danger)' }}>
                            {claim.claim_status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {currentView === 'batch' && (
          <div className="p-6 rounded-lg border shadow-sm" style={{ borderColor: 'var(--border)', background: 'var(--bg-secondary)' }}>
            <h2 className="text-lg font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Batch Submission</h2>
            <BatchClaimSubmission hospitalId={currentUser.user_id} onSuccess={refetch} />
          </div>
        )}

        {currentView === 'billing' && (
          <div className="p-6 rounded-lg border shadow-sm" style={{ borderColor: 'var(--border)', background: 'var(--bg-secondary)' }}>
            <h2 className="text-lg font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Billing Report</h2>
            <BillValidationReport claims={claims} pricingMap={pricingMap} />
          </div>
        )}

        {currentView === 'verification' && (
          <div className="p-6 rounded-lg border shadow-sm" style={{ borderColor: 'var(--border)', background: 'var(--bg-secondary)' }}>
            <h2 className="text-lg font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Institutional Accreditation</h2>
            <HospitalVerificationForm hospitalName={currentUser.full_name || currentUser.user_id} isVerified={currentUser.is_verified || false} onSubmitVerification={() => refetch()} />
          </div>
        )}
      </main>
    </div>
  );
};

export default HospitalDashboard;
