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
    className={`kpi-card animate-slide-up ${delay ?? ''}`}
    style={{ '--kpi-color': color } as React.CSSProperties}
  >
    <span className="kpi-card-label">{label}</span>
    <span className="kpi-card-value">{value}</span>
    {meta && <span className="kpi-card-meta">{meta}</span>}
    <div className="kpi-card-icon" style={{ color }}>{icon}</div>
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
      <div className="dash-shell role-insurer">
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
    <div className="dash-shell role-insurer">
      {/* ── Sidebar ── */}
      <aside className="sidebar animate-slide-left">
        <div className="sidebar-role-banner">
          <div className="sidebar-role-avatar">
            {(currentUser.full_name || 'IN').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}
          </div>
          <div className="sidebar-role-name">{currentUser.full_name}</div>
          <div className="sidebar-role-label">Insurer Portal</div>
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
            {item.badge ? <span className="sidebar-badge">{item.badge}</span> : null}
          </button>
        ))}

        <div className="sidebar-divider" />
        <span className="sidebar-section-label">Live Feed</span>

        <div style={{ padding: '0.75rem', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', margin: '0.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#0EA5E9', boxShadow: '0 0 6px #0EA5E9', animation: 'soft-pulse 2s infinite' }} />
            <span style={{ fontSize: '0.70rem', fontWeight: 700, color: 'var(--text-secondary)' }}>LIVE AUDIT</span>
          </div>
          <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
            {pendingCount} claims queued
          </div>
          {fraudCount > 0 && (
            <div style={{ fontSize: '0.65rem', color: '#f87171', marginTop: '0.2rem', fontWeight: 700 }}>
              ⚠ {fraudCount} fraud detected
            </div>
          )}
        </div>
      </aside>

      {/* ── Content ── */}
      <div className="dash-content">
        {selectedClaim ? (
          <ClaimDetailReview
            claim={selectedClaim}
            onBack={() => { setSelectedClaim(null); refetch(); }}
          />
        ) : (
          <>
            {/* Page header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
              <div className="dash-page-header">
                <h1 className="dash-page-title">
                  {navItems.find(n => n.id === currentView)?.label ?? 'Insurer'}
                </h1>
                <p className="dash-page-subtitle">Insurer Adjuster Portal · Claims Audit & Crypto Anchor</p>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <div className="pill pill-blue">
                  <Activity className="w-3 h-3" /> Live
                </div>
                {fraudCount > 0 && (
                  <div className="pill pill-red animate-soft-pulse">
                    <AlertTriangle className="w-3 h-3" /> {fraudCount} Fraud Detected
                  </div>
                )}
              </div>
            </div>

            {/* ── CLAIMS QUEUE ── */}
            {currentView === 'queue' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                {/* KPI Ribbon */}
                <div className="kpi-ribbon">
                  <KpiCard label="Awaiting Review" value={pendingCount} icon={<Clock style={{ width: 40, height: 40 }} />} color="#F59E0B" meta="Pending insurer decision" delay="anim-delay-1" />
                  <KpiCard label="Detected Fraud" value={fraudCount} icon={<ShieldAlert style={{ width: 40, height: 40 }} />} color="#EF4444" meta="Flagged by AI engine" delay="anim-delay-2" />
                  <KpiCard label="Audit Savings" value={`$${savingsAmount.toLocaleString(undefined, { maximumFractionDigits: 0 })}`} icon={<DollarSign style={{ width: 40, height: 40 }} />} color="#10B981" meta="Fraud prevented" delay="anim-delay-3" />
                  <KpiCard label="Detection Rate" value={`${detectionRate}%`} icon={<BarChart2 style={{ width: 40, height: 40 }} />} color="#0EA5E9" meta="Fraud detection accuracy" delay="anim-delay-4" />
                </div>

                <div className="content-grid">
                  {/* Claims queue */}
                  <ClaimsQueue claims={claims} onReview={(claim) => setSelectedClaim(claim)} />

                  {/* Right sidebar */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    {/* Critical risk panel */}
                    <div className="card">
                      <h4 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
                        <AlertTriangle className="w-4 h-4 animate-soft-pulse" style={{ color: 'var(--danger)' }} />
                        Critical Risk Claims
                        <span className="pill pill-red" style={{ marginLeft: 'auto' }}>&gt; 70%</span>
                      </h4>
                      {highRiskPending.length > 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                          {highRiskPending.map(claim => (
                            <div
                              key={claim.claim_id}
                              onClick={() => setSelectedClaim(claim)}
                              style={{
                                background: 'rgba(239,68,68,0.04)',
                                border: '1px solid rgba(239,68,68,0.16)',
                                borderRadius: 'var(--radius-sm)',
                                padding: '0.75rem',
                                cursor: 'pointer',
                                transition: 'all 0.16s',
                              }}
                              onMouseEnter={e => (e.currentTarget.style.background = 'rgba(239,68,68,0.09)')}
                              onMouseLeave={e => (e.currentTarget.style.background = 'rgba(239,68,68,0.04)')}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                                <span style={{ fontSize: '0.78rem', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-primary)' }}>
                                  {claim.claim_number}
                                </span>
                                <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#f87171' }}>
                                  {Math.round(claim.fraud_score * 100)}%
                                </span>
                              </div>
                              <FraudScoreIndicator score={claim.fraud_score} />
                              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.4rem', fontSize: '0.70rem', color: 'var(--text-muted)' }}>
                                <span>Billed: ${claim.total_amount.toFixed(2)}</span>
                                <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                  <Eye className="w-3 h-3" /> Review
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                          No critical pending claims. System healthy.
                        </p>
                      )}
                    </div>

                    {/* Quick stats */}
                    <div className="card">
                      <h4 className="section-title">Quick Stats</h4>
                      <div className="info-block">
                        {[
                          { label: 'Total Claims', value: totalCount.toString() },
                          { label: 'Approved', value: claims.filter(c => c.claim_status === 'approved').length.toString(), color: '#10B981' },
                          { label: 'Avg Amount', value: `$${totalCount > 0 ? (claims.reduce((s, c) => s + c.total_amount, 0) / totalCount).toFixed(0) : 0}` },
                          { label: 'High Risk', value: highRiskPending.length.toString(), color: '#EF4444' },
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

            {/* ── FRAUD PROFILES ── */}
            {currentView === 'fraud' && (
              <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <FraudReport claims={claims} />
                <BlockchainVerification claims={claims} />
              </div>
            )}

            {/* ── HOSPITALS ── */}
            {currentView === 'hospitals' && (
              <div className="animate-slide-up">
                <HospitalPerformanceReport performanceData={performance} />
              </div>
            )}

            {/* ── BLOCKCHAIN ── */}
            {currentView === 'blockchain' && (
              <div className="animate-slide-up">
                <BlockchainVerification claims={claims} />
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default InsurerDashboard;
