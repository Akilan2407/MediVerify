import React, { useState } from 'react';
import {
  Clock, CheckCircle, ShieldAlert, BarChart3,
  Send, BadgeCheck, Inbox, FileSearch,
  TrendingUp, TrendingDown, Building2, Stethoscope, FilePlus
} from 'lucide-react';
import { useUserClaims, usePricingList } from '../hooks/useClaims';
import { StatusBadge } from '../components/shared/StatusBadge';
import { FraudScoreIndicator } from '../components/shared/FraudScoreIndicator';
import { ApprovalRateChart } from '../components/hospital/ApprovalRateChart';
import { BatchClaimSubmission } from '../components/hospital/BatchClaimSubmission';
import { BillValidationReport } from '../components/hospital/BillValidationReport';
import { HospitalVerificationForm } from '../components/hospital/HospitalVerificationForm';
import { User } from '../types';

type HospView = 'overview' | 'batch' | 'verification' | 'billing';

interface HospitalDashboardProps {
  currentUser: User;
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

export const HospitalDashboard: React.FC<HospitalDashboardProps> = ({ currentUser }) => {
  const { data: claims = [], isLoading, refetch } = useUserClaims();
  const { data: pricing = [] } = usePricingList();
  const [currentView, setCurrentView] = useState<HospView>('overview');

  const pricingMap: Record<string, number> = {};
  pricing.forEach(p => { pricingMap[p.bill_item_name] = p.standard_price; });

  if (isLoading) {
    return (
      <div className="dash-shell role-hospital">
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
  const rejectedClaims = claims.filter(c => c.claim_status === 'rejected').length;
  const fraudClaims    = claims.filter(c => c.claim_status === 'fraud_detected').length;
  const approvalRate   = totalClaims > 0 ? Math.round((approvedClaims / totalClaims) * 100) : 0;
  const riskRate       = totalClaims > 0 ? Math.round(((rejectedClaims + fraudClaims) / totalClaims) * 100) : 0;

  const navItems: { id: HospView; label: string; icon: React.ReactNode }[] = [
    { id: 'overview',      label: 'Dashboard',       icon: <BarChart3   className="w-4 h-4" /> },
    { id: 'batch',         label: 'Submit Claims',    icon: <FilePlus    className="w-4 h-4" /> },
    { id: 'billing',       label: 'Billing Report',   icon: <FileSearch  className="w-4 h-4" /> },
    { id: 'verification',  label: 'Accreditation',    icon: <BadgeCheck  className="w-4 h-4" /> },
  ];

  const initials = (currentUser.full_name || 'HP').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="dash-shell role-hospital">
      {/* ── Sidebar ── */}
      <aside className="sidebar animate-slide-left">
        <div className="sidebar-role-banner">
          <div className="sidebar-role-avatar">{initials}</div>
          <div className="sidebar-role-name">{currentUser.full_name}</div>
          <div className="sidebar-role-label">Hospital Provider</div>
        </div>

        <span className="sidebar-section-label">Navigation</span>

        {navItems.map(item => (
          <button
            key={item.id}
            onClick={() => setCurrentView(item.id)}
            className={`sidebar-item ${currentView === item.id ? 'active' : ''}`}
          >
            <span className="sidebar-icon">{item.icon}</span>
            {item.label}
          </button>
        ))}

        <div className="sidebar-divider" />
        <span className="sidebar-section-label">Status</span>

        {/* Verification status */}
        <div style={{ padding: '0.75rem', background: 'var(--bg-elevated)', borderRadius: 'var(--radius-sm)', margin: '0.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
            <div style={{
              width: 8, height: 8, borderRadius: '50%',
              background: currentUser.is_verified ? '#10B981' : '#F59E0B',
              boxShadow: `0 0 6px ${currentUser.is_verified ? '#10B981' : '#F59E0B'}`,
            }} />
            <span style={{ fontSize: '0.70rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
              {currentUser.is_verified ? 'VERIFIED' : 'PENDING'}
            </span>
          </div>
          <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace' }}>
            ID: {currentUser.user_id.slice(0, 8)}…
          </div>
        </div>
      </aside>

      {/* ── Content ── */}
      <div className="dash-content">
        {/* Page header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div className="dash-page-header">
            <h1 className="dash-page-title">
              {navItems.find(n => n.id === currentView)?.label ?? 'Hospital'}
            </h1>
            <p className="dash-page-subtitle">Hospital Provider Console · Claims Workflow & Accreditation</p>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
            {currentUser.is_verified ? (
              <div className="pill pill-green">
                <CheckCircle className="w-3 h-3" /> Verified Provider
              </div>
            ) : (
              <div className="pill pill-yellow animate-soft-pulse">
                <Clock className="w-3 h-3" /> Pending Verification
              </div>
            )}
            {currentView === 'overview' && (
              <button onClick={() => setCurrentView('batch')} className="btn btn-primary">
                <Send className="w-4 h-4" /> Submit Batch
              </button>
            )}
          </div>
        </div>

        {/* ── BATCH SUBMIT ── */}
        {currentView === 'batch' && (
          <div className="animate-slide-up">
            <BatchClaimSubmission hospitalId={currentUser.user_id} onSuccess={refetch} />
          </div>
        )}

        {/* ── ACCREDITATION ── */}
        {currentView === 'verification' && (
          <div className="animate-slide-up">
            <HospitalVerificationForm
              hospitalName={currentUser.full_name}
              isVerified={currentUser.is_verified || false}
              onSubmitVerification={refetch}
            />
          </div>
        )}

        {/* ── BILLING REPORT ── */}
        {currentView === 'billing' && (
          <div className="animate-slide-up">
            <BillValidationReport claims={claims} pricingMap={pricingMap} />
          </div>
        )}

        {/* ── OVERVIEW ── */}
        {currentView === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* KPI Ribbon */}
            <div className="kpi-ribbon">
              <KpiCard label="Total Submitted"  value={totalClaims}                    icon={<Building2   style={{ width: 40, height: 40 }} />} color="#0EA5E9" meta="All-time claims"               delay="anim-delay-1" />
              <KpiCard label="Approved"         value={approvedClaims}                 icon={<CheckCircle style={{ width: 40, height: 40 }} />} color="#10B981" meta={`${approvalRate}% approval rate`} delay="anim-delay-2" />
              <KpiCard label="Pending Review"   value={pendingClaims}                  icon={<Clock       style={{ width: 40, height: 40 }} />} color="#F59E0B" meta="Awaiting insurer"              delay="anim-delay-3" />
              <KpiCard label="Rejected / Fraud" value={rejectedClaims + fraudClaims}   icon={<ShieldAlert style={{ width: 40, height: 40 }} />} color="#EF4444" meta={`${riskRate}% risk rate`}       delay="anim-delay-4" />
            </div>

            {/* Accreditation banner if not verified */}
            {!currentUser.is_verified && (
              <div className="glass-card" style={{ borderLeft: '3px solid #F59E0B', background: 'rgba(245,158,11,0.04)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flex: 1, minWidth: 0 }}>
                    <Stethoscope style={{ width: 20, height: 20, color: '#F59E0B', flexShrink: 0 }} />
                    <div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                        Accreditation Pending
                      </div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        Complete verification to unlock full claiming privileges
                      </div>
                    </div>
                  </div>
                  <button onClick={() => setCurrentView('verification')} className="btn btn-outline" style={{ fontSize: '0.80rem', padding: '0.5rem 1rem' }}>
                    Complete Now →
                  </button>
                </div>
              </div>
            )}

            {/* Two-column layout */}
            <div className="content-grid">
              {/* Claims table */}
              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.1rem' }}>
                  <h4 className="section-title" style={{ marginBottom: 0 }}>Recent Submissions</h4>
                  <span style={{ fontSize: '0.70rem', padding: '0.2rem 0.6rem', borderRadius: '999px', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace', background: 'var(--bg-elevated)', color: 'var(--text-muted)' }}>
                    {Math.min(claims.length, 8)} / {totalClaims}
                  </span>
                </div>
                {claims.length > 0 ? (
                  <div className="data-table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Claim</th>
                          <th>Patient</th>
                          <th className="text-right">Amount</th>
                          <th>Risk Score</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {claims.slice(0, 8).map(claim => (
                          <tr key={claim.claim_id}>
                            <td className="td-bold td-mono">{claim.claim_number}</td>
                            <td className="td-secondary">{claim.patient_name || claim.patient_id}</td>
                            <td className="td-mono text-right">${claim.total_amount.toFixed(2)}</td>
                            <td style={{ minWidth: '8rem' }}><FraudScoreIndicator score={claim.fraud_score} /></td>
                            <td><StatusBadge status={claim.claim_status} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="empty-state">
                    <Inbox className="w-10 h-10 empty-state-icon" />
                    <p>No claims submitted yet. Use <strong>Submit Claims</strong> to get started.</p>
                  </div>
                )}
              </div>

              {/* Right column */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <ApprovalRateChart
                  approvedCount={approvedClaims}
                  rejectedCount={rejectedClaims + fraudClaims}
                  pendingCount={pendingClaims}
                />

                <div className="card">
                  <h4 className="section-title">Provider Summary</h4>
                  <div className="info-block">
                    {[
                      { label: 'Hospital ID',    value: currentUser.user_id.slice(0, 12) + '…', mono: true },
                      { label: 'Approval Rate',  value: `${approvalRate}%`,   color: '#10B981' },
                      { label: 'Risk Rate',      value: `${riskRate}%`,       color: riskRate > 20 ? '#EF4444' : '#10B981' },
                      { label: 'Total Revenue',  value: `$${claims.filter(c => c.claim_status === 'approved').reduce((s, c) => s + c.total_amount, 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`, color: '#10B981' },
                    ].map(row => (
                      <div className="info-block-row" key={row.label}>
                        <span>{row.label}</span>
                        <span style={{ color: row.color, fontFamily: row.mono ? 'JetBrains Mono, monospace' : undefined, fontSize: row.mono ? '0.70rem' : undefined }}>
                          {row.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Trend indicators */}
                <div className="card">
                  <h4 className="section-title">Performance Trend</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {[
                      { label: 'Approval Rate', value: approvalRate, good: true, icon: <TrendingUp className="w-4 h-4" style={{ color: '#10B981' }} /> },
                      { label: 'Fraud Rate',    value: riskRate,     good: riskRate < 15, icon: riskRate < 15 ? <TrendingDown className="w-4 h-4" style={{ color: '#10B981' }} /> : <TrendingUp className="w-4 h-4" style={{ color: '#EF4444' }} /> },
                    ].map(item => (
                      <div key={item.label}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', marginBottom: '0.35rem' }}>
                          <span style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>{item.icon}{item.label}</span>
                          <span style={{ fontWeight: 700, fontFamily: 'JetBrains Mono, monospace', color: item.good ? '#10B981' : '#EF4444' }}>{item.value}%</span>
                        </div>
                        <div style={{ height: 6, borderRadius: 999, background: 'var(--bg-elevated)', overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${Math.min(item.value, 100)}%`, borderRadius: 999, background: item.good ? '#10B981' : '#EF4444', transition: 'width 0.6s ease' }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default HospitalDashboard;
