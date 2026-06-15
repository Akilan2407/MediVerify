import React, { useState, useEffect } from 'react';
import {
  Layers, CheckCircle, ShieldAlert, Clock,
  Plus, Inbox, FileText, Settings, ArrowRight,
  MessageSquare, User, Lock, Bell, Wallet
} from 'lucide-react';
import { useUserClaims, useHospitals } from '../hooks/useClaims';
import { StatusBadge } from '../components/shared/StatusBadge';
import { FraudScoreIndicator } from '../components/shared/FraudScoreIndicator';
import { FraudAlert } from '../components/shared/FraudAlert';
import { ClaimSubmissionForm } from '../components/patient/ClaimSubmissionForm';
import { ClaimDetails } from '../components/patient/ClaimDetails';
import { DocumentGallery } from '../components/patient/DocumentGallery';
import { toast } from 'react-toastify';
import { User as UserType, Claim } from '../types';

type PatView = 'overview' | 'submit' | 'documents' | 'settings';

interface PatientDashboardProps {
  currentUser: UserType;
}

const KpiCard: React.FC<{
  label: string; value: string | number; icon: React.ReactNode;
  color: string; meta?: string; delay?: string;
}> = ({ label, value, icon, color, meta, delay }) => (
  <div
    className={`kpi-card animate-slide-up ${delay ?? ''}`}
    style={{ '--kpi-color': color } as React.CSSProperties}
  >
    <span className="kpi-card-label">{label}</span>
    <span className="kpi-card-value">{value}</span>
    {meta && <span className="kpi-card-meta">{meta}</span>}
    <div className="kpi-card-icon" style={{ color }}>{icon}</div>
  </div>
);

const statusDotColor: Record<string, string> = {
  approved:       '#10B981',
  pending:        '#F59E0B',
  rejected:       '#EF4444',
  fraud_detected: '#EF4444',
};

export const PatientDashboard: React.FC<PatientDashboardProps> = ({ currentUser }) => {
  const { data: claims = [], isLoading, refetch } = useUserClaims();
  const { data: hospitals = [] } = useHospitals();

  const [currentView, setCurrentView] = useState<PatView>('overview');
  const [selectedClaim, setSelectedClaim] = useState<Claim | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      const pendingClaims = claims.filter(c => c.claim_status === 'pending');
      if (pendingClaims.length > 0) {
        const target = pendingClaims[0];
        toast.info(
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', fontSize: '0.78rem' }}>
            <span style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <MessageSquare style={{ width: 14, height: 14, color: '#38bdf8' }} /> Status Update
            </span>
            <span>Claim {target.claim_number} moved to APPROVED.</span>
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
      <div className="dash-shell role-patient">
        <div className="sidebar animate-pulse" style={{ gap: '0.5rem' }}>
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-9 rounded-lg" style={{ background: 'var(--bg-elevated)' }} />
          ))}
        </div>
        <div className="dash-content">
          <div className="kpi-ribbon">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="kpi-card animate-pulse" style={{ height: '96px', background: 'var(--bg-elevated)' }} />
            ))}
          </div>
          <div className="h-64 rounded-xl animate-pulse" style={{ background: 'var(--bg-elevated)' }} />
        </div>
      </div>
    );
  }

  const totalClaims    = claims.length;
  const approvedClaims = claims.filter(c => c.claim_status === 'approved').length;
  const pendingClaims  = claims.filter(c => c.claim_status === 'pending').length;
  const fraudClaims    = claims.filter(c => c.claim_status === 'fraud_detected').length;
  const totalBilled    = claims.reduce((s, c) => s + c.total_amount, 0);

  const handleClaimSubmitSuccess = () => { refetch(); setCurrentView('overview'); };
  const criticalClaim = claims.find(c => c.fraud_risk_level === 'critical' && c.claim_status === 'pending');

  const initials = (currentUser.full_name || 'PT').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

  const navItems: { id: PatView; label: string; icon: React.ReactNode }[] = [
    { id: 'overview',   label: 'My Claims',      icon: <Layers   className="w-4 h-4" /> },
    { id: 'submit',     label: 'New Claim',       icon: <Plus     className="w-4 h-4" /> },
    { id: 'documents',  label: 'Documents',       icon: <FileText className="w-4 h-4" /> },
    { id: 'settings',   label: 'Settings',        icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="dash-shell role-patient">
      {/* ── Sidebar ── */}
      <aside className="sidebar animate-slide-left">
        <div className="sidebar-role-banner">
          <div className="sidebar-role-avatar">{initials}</div>
          <div className="sidebar-role-name">{currentUser.full_name}</div>
          <div className="sidebar-role-label">Patient Portal</div>
        </div>

        <span className="sidebar-section-label">Navigation</span>

        {navItems.map(item => (
          <button
            key={item.id}
            onClick={() => { setCurrentView(item.id); setSelectedClaim(null); }}
            className={`sidebar-item ${currentView === item.id && !selectedClaim ? 'active' : ''}`}
          >
            <span className="sidebar-icon">{item.icon}</span>
            {item.label}
          </button>
        ))}

        <div className="sidebar-divider" />
        <span className="sidebar-section-label">Account</span>

        {/* Patient summary card */}
        <div style={{ padding: '0.75rem', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', margin: '0.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.5rem' }}>
            <User style={{ width: 12, height: 12, color: '#F59E0B' }} />
            <span style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-secondary)' }}>PATIENT</span>
          </div>
          <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
            <span>{totalClaims} total claims</span>
            <span style={{ color: '#10B981' }}>{approvedClaims} approved</span>
            {pendingClaims > 0 && <span style={{ color: '#F59E0B' }}>{pendingClaims} pending</span>}
          </div>
        </div>
      </aside>

      {/* ── Content ── */}
      <div className="dash-content">
        {selectedClaim ? (
          <ClaimDetails
            claim={selectedClaim}
            onBack={() => { setSelectedClaim(null); refetch(); }}
          />
        ) : (
          <>
            {/* Page header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
              <div className="dash-page-header">
                <h1 className="dash-page-title">
                  Welcome, <span style={{ color: 'var(--role-accent, #F59E0B)' }}>{currentUser.full_name}</span>
                </h1>
                <p className="dash-page-subtitle">Patient Claim Workspace · Node {currentUser.user_id.slice(0, 8)}</p>
              </div>
              {currentView === 'overview' && !selectedClaim && (
                <button onClick={() => setCurrentView('submit')} className="btn btn-primary">
                  <Plus className="w-4 h-4" /> Submit New Claim
                </button>
              )}
            </div>

            {/* Fraud alert banner */}
            {criticalClaim && currentView === 'overview' && (
              <FraudAlert
                claimNumber={criticalClaim.claim_number}
                score={criticalClaim.fraud_score}
                reason={criticalClaim.ai_verification_result}
                onInvestigate={() => setSelectedClaim(criticalClaim)}
              />
            )}

            {/* ── SUBMIT CLAIM ── */}
            {currentView === 'submit' && (
              <div className="animate-slide-up">
                <ClaimSubmissionForm
                  patientId={currentUser.user_id}
                  hospitals={hospitals}
                  onSuccess={handleClaimSubmitSuccess}
                  onCancel={() => setCurrentView('overview')}
                />
              </div>
            )}

            {/* ── DOCUMENTS ── */}
            {currentView === 'documents' && (
              <div className="animate-slide-up">
                <DocumentGallery />
              </div>
            )}

            {/* ── SETTINGS ── */}
            {currentView === 'settings' && (
              <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {/* Security profile */}
                <div className="glass-card glass-card-role">
                  <h3 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Lock className="w-4 h-4" style={{ color: 'var(--role-accent, #F59E0B)' }} />
                    Security Profile Config
                  </h3>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                    Manage encryption tunnels and validator nodes.
                  </p>
                  <div className="info-block" style={{ maxWidth: '28rem' }}>
                    {[
                      { label: 'Mnemonic Backup',    value: 'Configured',        color: '#10B981' },
                      { label: 'Encryption Tunnel',  value: 'AES-256 GCM',       color: '#0EA5E9', mono: true },
                      { label: 'Node ID',            value: currentUser.user_id, mono: true },
                      { label: 'MFA Status',         value: 'Active',            color: '#10B981' },
                    ].map(row => (
                      <div className="info-block-row" key={row.label}>
                        <span>{row.label}</span>
                        <span style={{ color: row.color, fontFamily: row.mono ? 'JetBrains Mono, monospace' : undefined, fontSize: row.mono ? '0.68rem' : undefined }}>{row.value}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Notification preferences */}
                <div className="card">
                  <h4 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Bell className="w-4 h-4" style={{ color: 'var(--role-accent, #F59E0B)' }} />
                    Notification Preferences
                  </h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {['Claim Status Updates', 'Fraud Alerts', 'Document Requests', 'Weekly Summary'].map(label => (
                      <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0', borderBottom: '1px solid var(--border-subtle)' }}>
                        <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{label}</span>
                        <div style={{ width: 36, height: 20, borderRadius: 999, background: 'rgba(245,158,11,0.3)', border: '2px solid #F59E0B', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: '2px', transition: 'all 0.2s' }}>
                          <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#F59E0B', marginLeft: 'auto' }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ── OVERVIEW ── */}
            {currentView === 'overview' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {/* KPI Ribbon */}
                <div className="kpi-ribbon">
                  <KpiCard label="Total Claims"    value={totalClaims}    icon={<Layers      style={{ width: 40, height: 40 }} />} color="#F59E0B" meta="All submitted claims"      delay="anim-delay-1" />
                  <KpiCard label="Approved"         value={approvedClaims} icon={<CheckCircle style={{ width: 40, height: 40 }} />} color="#10B981" meta="Successfully processed"    delay="anim-delay-2" />
                  <KpiCard label="Pending Audits"   value={pendingClaims}  icon={<Clock       style={{ width: 40, height: 40 }} />} color="#0EA5E9" meta="Awaiting insurer review"   delay="anim-delay-3" />
                  <KpiCard label="Fraud Flagged"    value={fraudClaims}    icon={<ShieldAlert style={{ width: 40, height: 40 }} />} color="#EF4444" meta="Requires attention"        delay="anim-delay-4" />
                </div>

                {/* Quick submit + billing summary */}
                <div className="content-grid">
                  {/* Left: Claims timeline */}
                  <div>
                    {claims.length > 0 ? (
                      <div className="card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.1rem' }}>
                          <h4 className="section-title" style={{ marginBottom: 0 }}>Recent Claim Invoices</h4>
                          <span style={{ fontSize: '0.70rem', padding: '0.2rem 0.6rem', borderRadius: 999, fontWeight: 700, fontFamily: 'JetBrains Mono, monospace', background: 'var(--bg-elevated)', color: 'var(--text-muted)' }}>
                            Last {Math.min(claims.length, 5)} of {totalClaims}
                          </span>
                        </div>

                        {/* Timeline view */}
                        <div className="timeline">
                          {claims.slice(0, 5).map((claim, idx) => (
                            <div key={claim.claim_id} className="timeline-item" style={{ animationDelay: `${idx * 0.07}s` }}>
                              <div
                                className="timeline-dot"
                                style={{ background: `${statusDotColor[claim.claim_status] || '#888'}22`, color: statusDotColor[claim.claim_status] || '#888' }}
                              >
                                {claim.claim_status === 'approved' ? '✓' :
                                 claim.claim_status === 'pending'  ? '…' : '✗'}
                              </div>
                              <div className="timeline-content" onClick={() => setSelectedClaim(claim)}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                                  <span style={{ fontSize: '0.80rem', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-primary)' }}>
                                    {claim.claim_number}
                                  </span>
                                  <StatusBadge status={claim.claim_status} />
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                                    {claim.hospital_name || claim.hospital_id}
                                  </span>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <span style={{ fontSize: '0.78rem', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>
                                      ${claim.total_amount.toFixed(2)}
                                    </span>
                                    <ArrowRight style={{ width: 12, height: 12, color: 'var(--text-muted)' }} />
                                  </div>
                                </div>
                                <div style={{ marginTop: '0.35rem' }}>
                                  <FraudScoreIndicator score={claim.fraud_score} />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="card">
                        <div className="empty-state">
                          <Inbox className="w-10 h-10 empty-state-icon" />
                          <p>No claim history registered. Click <strong>Submit New Claim</strong> to get started.</p>
                          <button onClick={() => setCurrentView('submit')} className="btn btn-primary" style={{ marginTop: '0.5rem' }}>
                            <Plus className="w-4 h-4" /> Submit Claim
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right panel */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {/* Quick submit CTA */}
                    <div
                      className="glass-card glass-card-role"
                      style={{ cursor: 'pointer' }}
                      onClick={() => setCurrentView('submit')}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(245,158,11,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, border: '1px solid rgba(245,158,11,0.3)' }}>
                          <Plus style={{ width: 20, height: 20, color: '#F59E0B' }} />
                        </div>
                        <div>
                          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.15rem' }}>Submit New Claim</div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Upload medical documents & request reimbursement</div>
                        </div>
                        <ArrowRight style={{ width: 16, height: 16, color: 'var(--text-muted)', marginLeft: 'auto', flexShrink: 0 }} />
                      </div>
                    </div>

                    {/* Financial summary */}
                    <div className="card">
                      <h4 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Wallet className="w-4 h-4" style={{ color: '#F59E0B' }} />
                        Financial Overview
                      </h4>
                      <div className="info-block">
                        {[
                          { label: 'Total Billed',    value: `$${totalBilled.toLocaleString(undefined, { maximumFractionDigits: 0 })}` },
                          { label: 'Approved Amount', value: `$${claims.filter(c => c.claim_status === 'approved').reduce((s, c) => s + c.total_amount, 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`, color: '#10B981' },
                          { label: 'Pending Amount',  value: `$${claims.filter(c => c.claim_status === 'pending').reduce((s, c) => s + c.total_amount, 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`, color: '#F59E0B' },
                          { label: 'Rejection Rate',  value: `${totalClaims > 0 ? Math.round(((fraudClaims + claims.filter(c => c.claim_status === 'rejected').length) / totalClaims) * 100) : 0}%`, color: '#EF4444' },
                        ].map(row => (
                          <div className="info-block-row" key={row.label}>
                            <span>{row.label}</span>
                            <span style={{ color: row.color, fontFamily: 'JetBrains Mono, monospace', fontSize: '0.78rem', fontWeight: 700 }}>{row.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default PatientDashboard;
