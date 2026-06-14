import React, { useState } from 'react';
import { Clock, CheckCircle, ShieldAlert, BarChart3, Inbox, Send, BadgeCheck } from 'lucide-react';
import { useUserClaims, usePricingList } from '../hooks/useClaims';
import { StatCard } from '../components/shared/StatCard';
import { StatusBadge } from '../components/shared/StatusBadge';
import { FraudScoreIndicator } from '../components/shared/FraudScoreIndicator';
import { ApprovalRateChart } from '../components/hospital/ApprovalRateChart';
import { BatchClaimSubmission } from '../components/hospital/BatchClaimSubmission';
import { BillValidationReport } from '../components/hospital/BillValidationReport';
import { HospitalVerificationForm } from '../components/hospital/HospitalVerificationForm';
import { User } from '../types';

interface HospitalDashboardProps {
  currentUser: User;
}

export const HospitalDashboard: React.FC<HospitalDashboardProps> = ({ currentUser }) => {
  const { data: claims = [], isLoading, refetch } = useUserClaims();
  const { data: pricing = [] } = usePricingList();
  const [currentView, setCurrentView] = useState<'overview' | 'batch' | 'verification'>('overview');

  const pricingMap: Record<string, number> = {};
  pricing.forEach(p => { pricingMap[p.bill_item_name] = p.standard_price; });

  if (isLoading) {
    return (
      <div className="dash-page animate-pulse">
        <div className="h-12 rounded-xl w-64" style={{ background: 'var(--bg-elevated)' }} />
        <div className="stats-grid">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 rounded-xl" style={{ background: 'var(--bg-elevated)' }} />
          ))}
        </div>
      </div>
    );
  }

  const totalClaims    = claims.length;
  const approvedClaims = claims.filter(c => c.claim_status === 'approved').length;
  const pendingClaims  = claims.filter(c => c.claim_status === 'pending').length;
  const rejectedClaims = claims.filter(c => c.claim_status === 'rejected').length;
  const fraudClaims    = claims.filter(c => c.claim_status === 'fraud_detected').length;

  const tabs = [
    { id: 'overview',      label: 'Dashboard',    icon: <BarChart3    className="w-3.5 h-3.5" /> },
    { id: 'batch',         label: 'Batch Submit',  icon: <Send          className="w-3.5 h-3.5" /> },
    { id: 'verification',  label: 'Accreditation', icon: <BadgeCheck    className="w-3.5 h-3.5" /> },
  ] as const;

  return (
    <div className="dash-page animate-fade-up">
      {/* Header */}
      <div className="dash-header">
        <div>
          <h2 className="dash-title">Hospital Provider Console</h2>
          <p className="dash-subtitle">Claims Workflow &amp; Accreditation Management</p>
        </div>
        {/* Verification badge */}
        {currentUser.is_verified ? (
          <div className="pill pill-green">
            <CheckCircle className="w-3 h-3" /> Verified Provider
          </div>
        ) : (
          <div className="pill pill-yellow">
            <Clock className="w-3 h-3" /> Pending Verification
          </div>
        )}
      </div>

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

      {/* Batch submission */}
      {currentView === 'batch' && (
        <BatchClaimSubmission hospitalId={currentUser.user_id} onSuccess={refetch} />
      )}

      {/* Accreditation */}
      {currentView === 'verification' && (
        <HospitalVerificationForm
          hospitalName={currentUser.full_name}
          isVerified={currentUser.is_verified || false}
          onSubmitVerification={refetch}
        />
      )}

      {/* Overview */}
      {currentView === 'overview' && (
        <div className="dash-page">
          {/* Stats */}
          <div className="stats-grid">
            <StatCard title="Total Submitted"  value={totalClaims}                    icon={<BarChart3    className="w-4 h-4 text-blue-400"    />} glowColor="blue"   />
            <StatCard title="Approved"         value={approvedClaims}                 icon={<CheckCircle  className="w-4 h-4 text-emerald-400" />} glowColor="green"  />
            <StatCard title="Pending Review"   value={pendingClaims}                  icon={<Clock        className="w-4 h-4 text-yellow-400"  />} glowColor="yellow" />
            <StatCard title="Rejected / Fraud" value={rejectedClaims + fraudClaims}   icon={<ShieldAlert  className="w-4 h-4 text-rose-400"    />} glowColor="red"    />
          </div>

          {/* Two-column layout */}
          <div className="content-grid">
            {/* Claims table */}
            <div className="card">
              <div className="flex justify-between items-center mb-4">
                <h4 className="section-title" style={{ marginBottom: 0 }}>Recent Submissions</h4>
                <span className="text-[11px] px-2 py-0.5 rounded-full font-semibold font-mono"
                  style={{ background: 'var(--bg-elevated)', color: 'var(--text-muted)' }}>
                  {Math.min(claims.length, 6)} / {totalClaims}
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
                        <th>Score</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {claims.slice(0, 6).map(claim => (
                          <tr key={claim.claim_id}>
                          <td className="td-bold td-mono" style={{ whiteSpace: 'nowrap' }}>{claim.claim_number}</td>
                          <td className="td-secondary" style={{ maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{claim.patient_name || claim.patient_id}</td>
                          <td className="td-mono text-right" style={{ whiteSpace: 'nowrap' }}>${claim.total_amount.toFixed(2)}</td>
                          <td style={{ minWidth: '8rem', maxWidth: '10rem' }}><FraudScoreIndicator score={claim.fraud_score} /></td>
                          <td><StatusBadge status={claim.claim_status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="empty-state">
                  <Inbox className="w-10 h-10 empty-state-icon" />
                  <p>No claims submitted yet. Use the <strong>Batch Submit</strong> tab to upload.</p>
                </div>
              )}
            </div>

            {/* Right column */}
            <div className="dash-page" style={{ gap: '1rem' }}>
              <ApprovalRateChart
                approvedCount={approvedClaims}
                rejectedCount={rejectedClaims + fraudClaims}
                pendingCount={pendingClaims}
              />

              <div className="card">
                <h4 className="section-title">Provider Summary</h4>
                <div className="info-block">
                  <div className="info-block-row">
                    <span>Hospital ID</span>
                    <span className="font-mono text-[11px]">{currentUser.user_id}</span>
                  </div>
                  <div className="info-block-row">
                    <span>Approval Rate</span>
                    <span className="text-emerald-400">
                      {totalClaims > 0 ? Math.round((approvedClaims / totalClaims) * 100) : 0}%
                    </span>
                  </div>
                  <div className="info-block-row">
                    <span>Fraud Rate</span>
                    <span className={fraudClaims > 0 ? 'text-rose-400' : 'text-emerald-400'}>
                      {totalClaims > 0 ? Math.round(((rejectedClaims + fraudClaims) / totalClaims) * 100) : 0}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Bill validation */}
          <BillValidationReport claims={claims} pricingMap={pricingMap} />
        </div>
      )}
    </div>
  );
};

export default HospitalDashboard;
