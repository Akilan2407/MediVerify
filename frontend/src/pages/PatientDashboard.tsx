import React, { useState } from 'react';
import {
  Layers, CheckCircle, ShieldAlert, Clock,
  Plus, Inbox, FileText, Settings, ArrowRight,
  User, Lock, Bell, Wallet
} from 'lucide-react';
import { useUserClaims, useHospitals } from '../hooks/useClaims';
import { StatusBadge } from '../components/shared/StatusBadge';
import { FraudScoreIndicator } from '../components/shared/FraudScoreIndicator';
import { FraudAlert } from '../components/shared/FraudAlert';
import { ClaimSubmissionForm } from '../components/patient/ClaimSubmissionForm';
import { ClaimDetails } from '../components/patient/ClaimDetails';
import { DocumentGallery } from '../components/patient/DocumentGallery';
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

const statusDotColor: Record<string, string> = {
  approved: '#10B981',
  pending: '#F59E0B',
  rejected: '#EF4444',
  fraud_detected: '#EF4444',
};

export const PatientDashboard: React.FC<PatientDashboardProps> = ({ currentUser }) => {
  const { data: claims = [], isLoading, refetch } = useUserClaims();
  const { data: hospitals = [] } = useHospitals();

  const [currentView, setCurrentView] = useState<PatView>('overview');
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

  const totalClaims = claims.length;
  const approvedClaims = claims.filter(c => c.claim_status === 'approved').length;
  const pendingClaims = claims.filter(c => c.claim_status === 'pending').length;
  const fraudClaims = claims.filter(c => c.claim_status === 'fraud_detected').length;
  const totalBilled = claims.reduce((s, c) => s + c.total_amount, 0);

  const handleClaimSubmitSuccess = () => { refetch(); setCurrentView('overview'); };
  const criticalClaim = claims.find(c => c.fraud_risk_level === 'critical' && c.claim_status === 'pending');

  const navItems: { id: PatView; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'My Claims', icon: <Layers className="w-4 h-4" /> },
    { id: 'submit', label: 'New Claim', icon: <Plus className="w-4 h-4" /> },
    { id: 'documents', label: 'Documents', icon: <FileText className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', display: 'flex', flexDirection: 'column' }}>
      
      {/* ── HERO HEADER ── */}
      <header className="hero-header">
        <div style={{ display: 'inline-block', background: '#10B981', color: '#fff', padding: '0.4rem 1rem', fontWeight: 800, fontSize: '0.9rem', letterSpacing: '0.05em', marginBottom: '1rem', borderRadius: '4px' }}>
          PATIENT PORTAL
        </div>
        <h1>Welcome, {currentUser.full_name}</h1>
        <p>Manage your medical claims, upload documents, and track verifications in real-time.</p>
      </header>

      {/* ── HORIZONTAL TABS ── */}
      <nav className="horizontal-tabs">
        {navItems.map(item => (
          <button
            key={item.id}
            onClick={() => { setCurrentView(item.id); setSelectedClaim(null); }}
            className={currentView === item.id && !selectedClaim ? 'active' : ''}
            style={currentView === item.id && !selectedClaim ? { '--fill-violet': 'rgba(16,185,129,0.1)', color: '#10B981' } as React.CSSProperties : {}}
          >
            {item.icon} {item.label}
          </button>
        ))}
      </nav>

      {/* ── CONTENT ── */}
      <main style={{ flex: 1, maxWidth: '1200px', width: '100%', margin: '0 auto', padding: '3rem 2rem' }}>
        {selectedClaim ? (
          <div className="card" style={{ borderTop: '4px solid #10B981' }}>
            <ClaimDetails
              claim={selectedClaim}
              onBack={() => { setSelectedClaim(null); refetch(); }}
            />
          </div>
        ) : (
          <>
            {/* Fraud alert banner */}
            {criticalClaim && currentView === 'overview' && (
              <div style={{ marginBottom: '2rem' }}>
                <FraudAlert
                  claimNumber={criticalClaim.claim_number}
                  score={criticalClaim.fraud_score}
                  reason={criticalClaim.ai_verification_result}
                  onInvestigate={() => setSelectedClaim(criticalClaim)}
                />
              </div>
            )}

            {/* ── SUBMIT CLAIM ── */}
            {currentView === 'submit' && (
              <div className="card animate-slide-up" style={{ borderTop: '4px solid #F59E0B' }}>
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
              <div className="card animate-slide-up" style={{ borderTop: '4px solid #0EA5E9' }}>
                <DocumentGallery />
              </div>
            )}

            {/* ── SETTINGS ── */}
            {currentView === 'settings' && (
              <div className="animate-slide-up" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>
                {/* Security profile */}
                <div className="card" style={{ borderTop: '4px solid #8B5CF6' }}>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Lock style={{ color: '#8B5CF6' }} /> Security Profile Config
                  </h3>
                  <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Manage encryption tunnels and validator nodes.</p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {[
                      { label: 'Mnemonic Backup', value: 'Configured', color: '#10B981' },
                      { label: 'Encryption Tunnel', value: 'AES-256 GCM', color: '#0EA5E9', mono: true },
                      { label: 'Node ID', value: currentUser.user_id, mono: true },
                      { label: 'MFA Status', value: 'Active', color: '#10B981' },
                    ].map(row => (
                      <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border)' }}>
                        <span style={{ fontWeight: 500, color: 'var(--text-secondary)' }}>{row.label}</span>
                        <span style={{ color: row.color, fontFamily: row.mono ? 'JetBrains Mono, monospace' : undefined, fontWeight: 700 }}>{row.value}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Notification preferences */}
                <div className="card" style={{ borderTop: '4px solid #F59E0B' }}>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Bell style={{ color: '#F59E0B' }} /> Notification Preferences
                  </h3>
                  <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Control how you receive updates.</p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {['Claim Status Updates', 'Fraud Alerts', 'Document Requests', 'Weekly Summary'].map(label => (
                      <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border)' }}>
                        <span style={{ fontWeight: 500, color: 'var(--text-secondary)' }}>{label}</span>
                        <div style={{ width: 40, height: 24, borderRadius: 999, background: 'rgba(16,185,129,0.2)', border: '2px solid #10B981', display: 'flex', alignItems: 'center', padding: '2px', cursor: 'pointer' }}>
                          <div style={{ width: 14, height: 14, borderRadius: '50%', background: '#10B981', marginLeft: 'auto' }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ── OVERVIEW ── */}
            {currentView === 'overview' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2.5rem' }}>
                {/* KPI Ribbon */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem' }}>
                  <KpiCard label="Total Claims" value={totalClaims} icon={<Layers />} color="#0EA5E9" meta="All submitted claims" />
                  <KpiCard label="Approved" value={approvedClaims} icon={<CheckCircle />} color="#10B981" meta="Successfully processed" />
                  <KpiCard label="Pending Audits" value={pendingClaims} icon={<Clock />} color="#F59E0B" meta="Awaiting insurer review" />
                  <KpiCard label="Fraud Flagged" value={fraudClaims} icon={<ShieldAlert />} color="#EF4444" meta="Requires attention" />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2.5rem', alignItems: 'start' }}>
                  {/* Left: Claims timeline */}
                  {claims.length > 0 ? (
                    <div className="card" style={{ borderTop: '4px solid #25c2a1' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                        <h3 style={{ fontSize: '1.3rem', fontWeight: 800, margin: 0 }}>Recent Claim Invoices</h3>
                        <span style={{ fontSize: '0.8rem', padding: '0.3rem 0.8rem', borderRadius: 999, background: 'var(--bg-primary)', fontWeight: 700 }}>
                          Last {Math.min(claims.length, 5)} of {totalClaims}
                        </span>
                      </div>

                      <div className="timeline">
                        {claims.slice(0, 5).map((claim, idx) => (
                          <div key={claim.claim_id} className="timeline-item" style={{ animationDelay: `${idx * 0.07}s` }}>
                            <div className="timeline-dot" style={{ background: `${statusDotColor[claim.claim_status] || '#888'}22`, color: statusDotColor[claim.claim_status] || '#888' }}>
                              {claim.claim_status === 'approved' ? '✓' : claim.claim_status === 'pending' ? '…' : '✗'}
                            </div>
                            <div className="timeline-content card" style={{ cursor: 'pointer', padding: '1rem 1.5rem' }} onClick={() => setSelectedClaim(claim)}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                                <span style={{ fontSize: '1rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-primary)' }}>
                                  {claim.claim_number}
                                </span>
                                <StatusBadge status={claim.claim_status} />
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                                  {claim.hospital_name || claim.hospital_id}
                                </span>
                                <span style={{ fontSize: '1.1rem', fontWeight: 800, fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-primary)' }}>
                                  ${claim.total_amount.toFixed(2)}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="card" style={{ borderTop: '4px solid #25c2a1', textAlign: 'center', padding: '4rem 2rem' }}>
                      <Inbox style={{ width: 48, height: 48, color: 'var(--text-muted)', margin: '0 auto 1rem' }} />
                      <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.5rem' }}>No Claims Yet</h3>
                      <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>You haven't submitted any medical claims.</p>
                      <button onClick={() => setCurrentView('submit')} className="btn btn-primary" style={{ margin: '0 auto' }}>
                        <Plus className="w-4 h-4" /> Submit Your First Claim
                      </button>
                    </div>
                  )}

                  {/* Right panel */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    
                    <div className="card" style={{ cursor: 'pointer', borderTop: '4px solid #0EA5E9', transition: 'transform 0.2s' }} onClick={() => setCurrentView('submit')} onMouseEnter={e => (e.currentTarget.style.transform = 'translateY(-4px)')} onMouseLeave={e => (e.currentTarget.style.transform = '')}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <div style={{ width: 48, height: 48, borderRadius: 12, background: 'rgba(14,165,233,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0EA5E9' }}>
                          <Plus style={{ width: 24, height: 24 }} />
                        </div>
                        <div>
                          <div style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary)' }}>Submit New Claim</div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Upload medical documents</div>
                        </div>
                      </div>
                    </div>

                    <div className="card" style={{ borderTop: '4px solid #F59E0B' }}>
                      <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Wallet style={{ color: '#F59E0B' }} /> Financial Overview
                      </h3>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {[
                          { label: 'Total Billed', value: `$${totalBilled.toLocaleString()}` },
                          { label: 'Approved', value: `$${claims.filter(c => c.claim_status === 'approved').reduce((s, c) => s + c.total_amount, 0).toLocaleString()}`, color: '#10B981' },
                          { label: 'Pending', value: `$${claims.filter(c => c.claim_status === 'pending').reduce((s, c) => s + c.total_amount, 0).toLocaleString()}`, color: '#F59E0B' },
                        ].map(row => (
                          <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', borderBottom: '1px solid var(--border)' }}>
                            <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{row.label}</span>
                            <span style={{ color: row.color, fontFamily: 'JetBrains Mono, monospace', fontSize: '1rem', fontWeight: 800 }}>{row.value}</span>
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
      </main>
    </div>
  );
};

export default PatientDashboard;
