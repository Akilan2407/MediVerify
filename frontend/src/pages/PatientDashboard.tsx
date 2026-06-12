import React, { useState, useEffect } from 'react';
import { Layers, CheckCircle, ShieldAlert, Clock, Plus, Inbox, MessageSquare } from 'lucide-react';
import { useUserClaims, useUsers } from '../hooks/useClaims';
import { StatCard } from '../components/shared/StatCard';
import { StatusBadge } from '../components/shared/StatusBadge';
import { FraudScoreIndicator } from '../components/shared/FraudScoreIndicator';
import { FraudAlert } from '../components/shared/FraudAlert';
import { ClaimSubmissionForm } from '../components/patient/ClaimSubmissionForm';
import { ClaimDetails } from '../components/patient/ClaimDetails';
import { DocumentGallery } from '../components/patient/DocumentGallery';
import { toast } from 'react-toastify';
import { User, Claim } from '../types';

interface PatientDashboardProps {
  currentUser: User;
}

export const PatientDashboard: React.FC<PatientDashboardProps> = ({ currentUser }) => {
  const { data: claims = [], isLoading, refetch } = useUserClaims();
  const { data: users = [] } = useUsers();
  const hospitals = users.filter(u => u.user_type === 'hospital');

  const [currentView, setCurrentView] = useState<'overview' | 'submit' | 'documents' | 'settings'>('overview');
  const [selectedClaim, setSelectedClaim] = useState<Claim | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      const pendingClaims = claims.filter(c => c.claim_status === 'pending');
      if (pendingClaims.length > 0) {
        const target = pendingClaims[0];
        toast.info(
          <div className="flex flex-col gap-1 text-xs">
            <span className="font-bold flex items-center gap-1">
              <MessageSquare className="w-3.5 h-3.5 text-blue-400" /> WebSockets Link Event
            </span>
            <span>Claim {target.claim_number} status changed to APPROVED.</span>
          </div>,
          { autoClose: 5000 }
        );
        refetch();
      }
    }, 25000);
    return () => clearTimeout(timer);
  }, [claims, refetch]);

  const tabClass = (active: boolean) =>
    `pb-2 font-semibold border-b-2 transition cursor-pointer text-xs ${
      active
        ? 'border-blue-500 text-blue-500'
        : 'border-transparent hover:opacity-80'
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
        <div className="h-64 rounded-xl" style={{ background: 'var(--bg-elevated)' }} />
      </div>
    );
  }

  const totalClaims = claims.length;
  const approvedClaims = claims.filter(c => c.claim_status === 'approved').length;
  const pendingClaims = claims.filter(c => c.claim_status === 'pending').length;
  const fraudClaims = claims.filter(c => c.claim_status === 'fraud_detected').length;

  const handleClaimSubmitSuccess = () => { refetch(); setCurrentView('overview'); };
  const criticalClaim = claims.find(c => c.fraud_risk_level === 'critical' && c.claim_status === 'pending');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center pb-3" style={{ borderBottom: '1px solid var(--border)' }}>
        <div>
          <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
            Welcome Back, {currentUser.full_name}
          </h2>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Patient Claim Workspace • Node {currentUser.user_id}
          </p>
        </div>
        {currentView === 'overview' && !selectedClaim && (
          <button
            onClick={() => setCurrentView('submit')}
            className="btn btn-primary text-xs font-semibold gap-1.5"
          >
            <Plus className="w-4 h-4" /> Submit New Claim
          </button>
        )}
      </div>

      {selectedClaim ? (
        <ClaimDetails claim={selectedClaim} onBack={() => { setSelectedClaim(null); refetch(); }} />
      ) : (
        <>
          {/* Tabs */}
          <div className="flex gap-5 pb-1" style={{ borderBottom: '1px solid var(--border)' }}>
            <button onClick={() => setCurrentView('overview')} className={tabClass(currentView === 'overview')}
              style={currentView !== 'overview' ? { color: 'var(--text-secondary)' } : undefined}>
              Claims Overview
            </button>
            <button onClick={() => setCurrentView('documents')} className={tabClass(currentView === 'documents')}
              style={currentView !== 'documents' ? { color: 'var(--text-secondary)' } : undefined}>
              Documents Pinboard
            </button>
            <button onClick={() => setCurrentView('settings')} className={tabClass(currentView === 'settings')}
              style={currentView !== 'settings' ? { color: 'var(--text-secondary)' } : undefined}>
              Settings
            </button>
          </div>

          {currentView === 'submit' && (
            <ClaimSubmissionForm patientId={currentUser.user_id} hospitals={hospitals} onSuccess={handleClaimSubmitSuccess} onCancel={() => setCurrentView('overview')} />
          )}

          {currentView === 'documents' && <DocumentGallery />}

          {currentView === 'settings' && (
            <div className="card">
              <h4 className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>Security Profile Config</h4>
              <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>Manage encryption tunnels and validator nodes.</p>
              <div className="mt-4 p-4 rounded-xl text-xs space-y-2 max-w-sm" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--text-secondary)' }}>Mnemonic backup:</span>
                  <span className="text-emerald-500 font-semibold">Configured</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--text-secondary)' }}>Encryption Tunnel:</span>
                  <span className="text-blue-500 font-mono">AES-256 GCM</span>
                </div>
              </div>
            </div>
          )}

          {currentView === 'overview' && (
            <div className="space-y-6">
              {criticalClaim && (
                <FraudAlert claimNumber={criticalClaim.claim_number} score={criticalClaim.fraud_score} reason={criticalClaim.ai_verification_result} onInvestigate={() => setSelectedClaim(criticalClaim)} />
              )}

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard title="Billed Claims" value={totalClaims} icon={<Layers className="w-4 h-4 text-blue-400" />} glowColor="blue" />
                <StatCard title="Approved Claims" value={approvedClaims} icon={<CheckCircle className="w-4 h-4 text-emerald-400" />} glowColor="green" />
                <StatCard title="Pending Audits" value={pendingClaims} icon={<Clock className="w-4 h-4 text-yellow-400" />} glowColor="yellow" />
                <StatCard title="Fraud Flagged" value={fraudClaims} icon={<ShieldAlert className="w-4 h-4 text-rose-400" />} glowColor="red" />
              </div>

              {/* Claims Table */}
              <div className="card">
                <h4 className="text-sm font-bold mb-4" style={{ color: 'var(--text-primary)' }}>
                  Recent Claim Invoices (Last 5 Claims)
                </h4>

                {claims.length > 0 ? (
                  <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--border)' }}>
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr style={{ background: 'var(--bg-elevated)', color: 'var(--text-secondary)', borderBottom: '1px solid var(--border)' }}>
                          <th className="p-3 text-[10px] font-semibold uppercase tracking-wider">Claim Ref</th>
                          <th className="p-3 text-[10px] font-semibold uppercase tracking-wider">Hospital Provider</th>
                          <th className="p-3 text-[10px] font-semibold uppercase tracking-wider text-right">Billed Total ($)</th>
                          <th className="p-3 text-[10px] font-semibold uppercase tracking-wider">Fraud Score</th>
                          <th className="p-3 text-[10px] font-semibold uppercase tracking-wider">Status</th>
                          <th className="p-3 text-[10px] font-semibold uppercase tracking-wider text-center">Inspect</th>
                        </tr>
                      </thead>
                      <tbody>
                        {claims.slice(0, 5).map((claim) => (
                          <tr
                            key={claim.claim_id}
                            className="transition-colors"
                            style={{ borderBottom: '1px solid var(--border)' }}
                          >
                            <td className="p-3 font-bold" style={{ color: 'var(--text-primary)' }}>{claim.claim_number}</td>
                            <td className="p-3" style={{ color: 'var(--text-secondary)' }}>{claim.hospital_name || claim.hospital_id}</td>
                            <td className="p-3 text-right font-mono" style={{ color: 'var(--text-primary)' }}>${claim.total_amount.toFixed(2)}</td>
                            <td className="p-3 w-40">
                              <FraudScoreIndicator score={claim.fraud_score} />
                            </td>
                            <td className="p-3">
                              <StatusBadge status={claim.claim_status} />
                            </td>
                            <td className="p-3 text-center">
                              <button
                                onClick={() => setSelectedClaim(claim)}
                                className="btn-secondary text-[10px] font-semibold"
                                style={{ padding: '0.25rem 0.6rem', borderRadius: '6px', cursor: 'pointer' }}
                              >
                                View File
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center p-10 text-center rounded-xl" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
                    <Inbox className="w-10 h-10 mb-2" style={{ color: 'var(--text-secondary)' }} />
                    <p className="text-xs italic" style={{ color: 'var(--text-secondary)' }}>
                      No claim histories registered. Click 'Submit New Claim' above to seed.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
export default PatientDashboard;
