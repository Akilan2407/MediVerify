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

export const HospitalDashboard: React.FC<HospitalDashboardProps> = ({ currentUser }) => {
  const { data: claims = [], isLoading, refetch } = useUserClaims();
  const { data: pricing = [] } = usePricingList();
  const [currentView, setCurrentView] = useState<HospView>('overview');

  const pricingMap: Record<string, number> = {};
  pricing.forEach(p => { pricingMap[p.bill_item_name] = p.standard_price; });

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
  const rejectedClaims = claims.filter(c => c.claim_status === 'rejected').length;
  const fraudClaims = claims.filter(c => c.claim_status === 'fraud_detected').length;
  const approvalRate = totalClaims > 0 ? Math.round((approvedClaims / totalClaims) * 100) : 0;
  const riskRate = totalClaims > 0 ? Math.round(((rejectedClaims + fraudClaims) / totalClaims) * 100) : 0;

  const navItems: { id: HospView; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Dashboard', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'batch', label: 'Submit Claims', icon: <FilePlus className="w-4 h-4" /> },
    { id: 'billing', label: 'Billing Report', icon: <FileSearch className="w-4 h-4" /> },
    { id: 'verification', label: 'Accreditation', icon: <BadgeCheck className="w-4 h-4" /> },
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', display: 'flex', flexDirection: 'column' }}>
      
      {/* ── HERO HEADER ── */}
      <header className="hero-header">
        <div style={{ display: 'inline-block', background: '#0EA5E9', color: '#fff', padding: '0.4rem 1rem', fontWeight: 800, fontSize: '0.9rem', letterSpacing: '0.05em', marginBottom: '1rem', borderRadius: '4px' }}>
          HOSPITAL PROVIDER CONSOLE
        </div>
        <h1>{currentUser.full_name || 'Hospital Dashboard'}</h1>
        <p>Submit claims to the blockchain ledger and verify accreditation status securely.</p>
        
        {/* Verification Status Badge inline in hero */}
        <div style={{ marginTop: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--bg-elevated)', padding: '0.5rem 1rem', borderRadius: '999px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: currentUser.is_verified ? '#10B981' : '#F59E0B', boxShadow: `0 0 8px ${currentUser.is_verified ? '#10B981' : '#F59E0B'}` }} />
          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
            {currentUser.is_verified ? 'VERIFIED PROVIDER' : 'PENDING VERIFICATION'}
          </span>
        </div>
      </header>

      {/* ── HORIZONTAL TABS ── */}
      <nav className="horizontal-tabs">
        {navItems.map(item => (
          <button
            key={item.id}
            onClick={() => setCurrentView(item.id)}
            className={currentView === item.id ? 'active' : ''}
            style={currentView === item.id ? { '--fill-violet': 'rgba(14,165,233,0.1)', color: '#0EA5E9' } as React.CSSProperties : {}}
          >
            {item.icon} {item.label}
          </button>
        ))}
      </nav>

      {/* ── CONTENT ── */}
      <main style={{ flex: 1, maxWidth: '1200px', width: '100%', margin: '0 auto', padding: '3rem 2rem' }}>
        
        {/* VIEW: OVERVIEW */}
        {currentView === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            
            {/* KPI Ribbon */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1.5rem' }}>
              <KpiCard label="Submitted Claims" value={totalClaims} icon={<Send />} color="#0EA5E9" meta="Total volume" />
              <KpiCard label="Approval Rate" value={`${approvalRate}%`} icon={<BadgeCheck />} color={approvalRate > 80 ? '#10B981' : '#F59E0B'} meta={`${approvedClaims} approved`} />
              <KpiCard label="Pending Processing" value={pendingClaims} icon={<Clock />} color="#F59E0B" meta="In queue" />
              <KpiCard label="Risk & Rejections" value={`${riskRate}%`} icon={<ShieldAlert />} color={riskRate > 15 ? '#EF4444' : '#10B981'} meta={`${rejectedClaims + fraudClaims} flagged`} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
              <div className="card" style={{ borderTop: '4px solid #0EA5E9' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '1.5rem' }}>Approval Trends (30 Days)</h3>
                <div style={{ height: '300px' }}>
                  <ApprovalRateChart claims={claims} />
                </div>
              </div>

              <div className="card" style={{ borderTop: '4px solid #8B5CF6' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '1.5rem' }}>Recent Submissions</h3>
                {claims.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>No recent claims</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                    {claims.slice(0, 5).map(claim => (
                      <div key={claim.claim_id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', background: 'var(--bg-primary)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
                        <div>
                          <div style={{ fontSize: '0.95rem', fontWeight: 700, fontFamily: 'JetBrains Mono', color: 'var(--text-primary)' }}>{claim.claim_number}</div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>${claim.total_amount.toFixed(2)} • {new Date(claim.created_at).toLocaleDateString()}</div>
                        </div>
                        <StatusBadge status={claim.claim_status} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* VIEW: BATCH */}
        {currentView === 'batch' && (
          <div className="card animate-slide-up" style={{ borderTop: '4px solid #0EA5E9' }}>
            <div style={{ marginBottom: '2rem' }}>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)' }}>Batch Claim Submission</h2>
              <p style={{ color: 'var(--text-secondary)' }}>Upload a CSV of claims to instantly cryptographically hash and submit them to the ledger.</p>
            </div>
            <BatchClaimSubmission
              hospitalId={currentUser.user_id}
              hospitalName={currentUser.full_name}
              onSuccess={refetch}
            />
          </div>
        )}

        {/* VIEW: BILLING */}
        {currentView === 'billing' && (
          <div className="card animate-slide-up" style={{ borderTop: '4px solid #10B981' }}>
            <div style={{ marginBottom: '2rem' }}>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)' }}>Price Validation Audit</h2>
              <p style={{ color: 'var(--text-secondary)' }}>Compare your submitted claims against the standardized ledger pricing to detect discrepancies.</p>
            </div>
            <BillValidationReport claims={claims} pricingMap={pricingMap} />
          </div>
        )}

        {/* VIEW: VERIFICATION */}
        {currentView === 'verification' && (
          <div className="card animate-slide-up" style={{ borderTop: '4px solid #F59E0B' }}>
            <div style={{ marginBottom: '2rem' }}>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)' }}>Institutional Accreditation</h2>
              <p style={{ color: 'var(--text-secondary)' }}>Manage your cryptographic identity and upload required compliance documents.</p>
            </div>
            <HospitalVerificationForm hospitalId={currentUser.user_id} isVerified={currentUser.is_verified} />
          </div>
        )}

      </main>
    </div>
  );
};

export default HospitalDashboard;
