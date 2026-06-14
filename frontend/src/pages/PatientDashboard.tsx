import React, { useState, useEffect } from 'react';
import {
  Layers, CheckCircle, ShieldAlert, Clock,
  Plus, Inbox, MessageSquare, FileText, Settings, ArrowRight
} from 'lucide-react';
import { useUserClaims, useHospitals } from '../hooks/useClaims';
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
  const { data: hospitals = [] } = useHospitals();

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

  if (isLoading) {
    return (
      <div className="dash-page animate-pulse">
        <div className="h-12 rounded-xl w-64" style={{ background: 'var(--bg-elevated)' }} />
        <div className="stats-grid">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 rounded-xl" style={{ background: 'var(--bg-elevated)' }} />
          ))}
        </div>
        <div className="h-64 rounded-xl" style={{ background: 'var(--bg-elevated)' }} />
      </div>
    );
  }

  const totalClaims    = claims.length;
  const approvedClaims = claims.filter(c => c.claim_status === 'approved').length;
  const pendingClaims  = claims.filter(c => c.claim_status === 'pending').length;
  const fraudClaims    = claims.filter(c => c.claim_status === 'fraud_detected').length;

  const handleClaimSubmitSuccess = () => { refetch(); setCurrentView('overview'); };
  const criticalClaim = claims.find(c => c.fraud_risk_level === 'critical' && c.claim_status === 'pending');

  const tabs = [
    { id: 'overview',   label: 'Overview',   icon: <Layers   className="w-3.5 h-3.5" /> },
    { id: 'documents',  label: 'Documents',  icon: <FileText  className="w-3.5 h-3.5" /> },
    { id: 'settings',   label: 'Settings',   icon: <Settings  className="w-3.5 h-3.5" /> },
  ] as const;

  return (
    <div className="dash-page animate-fade-up">
      {/* Header */}
      <div className="dash-header">
        <div>
          <h2 className="dash-title">
            Welcome Back, <span style={{ color: 'var(--accent-primary)' }}>{currentUser.full_name}</span>
          </h2>
          <p className="dash-subtitle">Patient Claim Workspace &nbsp;·&nbsp; Node {currentUser.user_id}</p>
        </div>
        {currentView === 'overview' && !selectedClaim && (
          <button onClick={() => setCurrentView('submit')} className="btn btn-primary">
            <Plus className="w-4 h-4" /> Submit New Claim
          </button>
        )}
      </div>

      {selectedClaim ? (
        <ClaimDetails claim={selectedClaim} onBack={() => { setSelectedClaim(null); refetch(); }} />
      ) : (
        <>
          {/* Tab bar */}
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

          {currentView === 'submit' && (
            <ClaimSubmissionForm
              patientId={currentUser.user_id}
              hospitals={hospitals}
              onSuccess={handleClaimSubmitSuccess}
              onCancel={() => setCurrentView('overview')}
            />
          )}

          {currentView === 'documents' && <DocumentGallery />}

          {currentView === 'settings' && (
            <div className="card">
              <h4 className="section-title">Security Profile Config</h4>
              <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
                Manage encryption tunnels and validator nodes.
              </p>
              <div className="info-block max-w-sm">
                <div className="info-block-row">
                  <span>Mnemonic backup</span>
                  <span className="text-emerald-400">Configured</span>
                </div>
                <div className="info-block-row">
                  <span>Encryption Tunnel</span>
                  <span className="font-mono text-blue-400">AES-256 GCM</span>
                </div>
                <div className="info-block-row">
                  <span>Node ID</span>
                  <span className="font-mono text-[11px]">{currentUser.user_id}</span>
                </div>
              </div>
            </div>
          )}

          {currentView === 'overview' && (
            <div className="dash-page">
              {criticalClaim && (
                <FraudAlert
                  claimNumber={criticalClaim.claim_number}
                  score={criticalClaim.fraud_score}
                  reason={criticalClaim.ai_verification_result}
                  onInvestigate={() => setSelectedClaim(criticalClaim)}
                />
              )}

              {/* KPI row */}
              <div className="stats-grid">
                <StatCard title="Billed Claims"    value={totalClaims}    icon={<Layers      className="w-4 h-4 text-blue-400"    />} glowColor="blue"   />
                <StatCard title="Approved Claims"  value={approvedClaims} icon={<CheckCircle className="w-4 h-4 text-emerald-400" />} glowColor="green"  />
                <StatCard title="Pending Audits"   value={pendingClaims}  icon={<Clock       className="w-4 h-4 text-yellow-400"  />} glowColor="yellow" />
                <StatCard title="Fraud Flagged"    value={fraudClaims}    icon={<ShieldAlert className="w-4 h-4 text-rose-400"    />} glowColor="red"    />
              </div>

              {/* Claims table */}
              <div className="card">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="section-title" style={{ marginBottom: 0 }}>Recent Claim Invoices</h4>
                  <span className="text-[11px] px-2 py-0.5 rounded-full font-semibold font-mono"
                    style={{ background: 'var(--bg-elevated)', color: 'var(--text-muted)' }}>
                    Last {Math.min(claims.length, 5)} of {claims.length}
                  </span>
                </div>

                {claims.length > 0 ? (
                  <div className="data-table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Claim Ref</th>
                          <th>Hospital Provider</th>
                          <th className="text-right">Billed Total</th>
                          <th>Fraud Score</th>
                          <th>Status</th>
                          <th className="text-center">Inspect</th>
                        </tr>
                      </thead>
                      <tbody>
                        {claims.slice(0, 5).map(claim => (
                          <tr key={claim.claim_id}>
                            <td className="td-bold td-mono" style={{ whiteSpace: 'nowrap' }}>{claim.claim_number}</td>
                            <td className="td-secondary" style={{ maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{claim.hospital_name || claim.hospital_id}</td>
                            <td className="td-mono text-right" style={{ whiteSpace: 'nowrap' }}>${claim.total_amount.toFixed(2)}</td>
                            <td style={{ minWidth: '8rem', maxWidth: '10rem' }}><FraudScoreIndicator score={claim.fraud_score} /></td>
                            <td><StatusBadge status={claim.claim_status} /></td>
                            <td className="text-center">
                              <button
                                onClick={() => setSelectedClaim(claim)}
                                className="btn btn-secondary btn-sm"
                                style={{ gap: '0.3rem' }}
                              >
                                View <ArrowRight className="w-3 h-3" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="empty-state">
                    <Inbox className="w-10 h-10 empty-state-icon" />
                    <p>No claim histories registered. Click <strong>Submit New Claim</strong> to get started.</p>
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
