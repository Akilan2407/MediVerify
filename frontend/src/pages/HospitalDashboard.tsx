import React, { useState, useEffect } from 'react';
import { Clock, CheckCircle, ShieldAlert, BarChart3, Plus, Inbox } from 'lucide-react';
import { useUserClaims, useUsers, usePricingList, useSubmitClaim } from '../hooks/useClaims';
import { StatCard } from '../components/shared/StatCard';
import { StatusBadge } from '../components/shared/StatusBadge';
import { FraudScoreIndicator } from '../components/shared/FraudScoreIndicator';
import { ApprovalRateChart } from '../components/hospital/ApprovalRateChart';
import { BatchClaimSubmission } from '../components/hospital/BatchClaimSubmission';
import { BillValidationReport } from '../components/hospital/BillValidationReport';
import { HospitalVerificationForm } from '../components/hospital/HospitalVerificationForm';
import { User, Claim } from '../types';

interface HospitalDashboardProps {
  currentUser: User;
}

export const HospitalDashboard: React.FC<HospitalDashboardProps> = ({ currentUser }) => {
  const { data: claims = [], isLoading, refetch } = useUserClaims();
  const { data: pricing = [] } = usePricingList();
  const [currentView, setCurrentView] = useState<'overview' | 'batch' | 'verification'>('overview');

  const pricingMap: Record<string, number> = {};
  pricing.forEach(p => { pricingMap[p.item_name] = p.standard_price; });

  const tabClass = (active: boolean) =>
    `pb-2 font-semibold border-b-2 transition cursor-pointer text-xs ${
      active ? 'border-blue-500 text-blue-500' : 'border-transparent'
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
      </div>
    );
  }

  const totalClaims = claims.length;
  const approvedClaims = claims.filter(c => c.claim_status === 'approved').length;
  const pendingClaims = claims.filter(c => c.claim_status === 'pending').length;
  const rejectedClaims = claims.filter(c => c.claim_status === 'rejected').length;
  const fraudClaims = claims.filter(c => c.claim_status === 'fraud_detected').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center pb-3" style={{ borderBottom: '1px solid var(--border)' }}>
        <div>
          <h2 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
            Hospital Provider Console
          </h2>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Claims Workflow & Accreditation Management
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-5 pb-1" style={{ borderBottom: '1px solid var(--border)' }}>
        <button onClick={() => setCurrentView('overview')} className={tabClass(currentView === 'overview')}
          style={currentView !== 'overview' ? { color: 'var(--text-secondary)' } : undefined}>
          Dashboard
        </button>
        <button onClick={() => setCurrentView('batch')} className={tabClass(currentView === 'batch')}
          style={currentView !== 'batch' ? { color: 'var(--text-secondary)' } : undefined}>
          Batch Ingestion
        </button>
        <button onClick={() => setCurrentView('verification')} className={tabClass(currentView === 'verification')}
          style={currentView !== 'verification' ? { color: 'var(--text-secondary)' } : undefined}>
          Accreditation
        </button>
      </div>

      {currentView === 'batch' && (
        <BatchClaimSubmission hospitalId={currentUser.user_id} onSuccess={refetch} />
      )}

      {currentView === 'verification' && (
        <HospitalVerificationForm
          hospitalName={currentUser.full_name}
          isVerified={currentUser.is_verified || false}
          onSubmitVerification={refetch}
        />
      )}

      {currentView === 'overview' && (
        <div className="space-y-6">
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard title="Total Submitted" value={totalClaims} icon={<BarChart3 className="w-4 h-4 text-blue-400" />} glowColor="blue" />
            <StatCard title="Approved" value={approvedClaims} icon={<CheckCircle className="w-4 h-4 text-emerald-400" />} glowColor="green" />
            <StatCard title="Pending Review" value={pendingClaims} icon={<Clock className="w-4 h-4 text-yellow-400" />} glowColor="yellow" />
            <StatCard title="Rejected / Fraud" value={rejectedClaims + fraudClaims} icon={<ShieldAlert className="w-4 h-4 text-rose-400" />} glowColor="red" />
          </div>

          {/* Two-column grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Claims table (2 cols) */}
            <div className="lg:col-span-2">
              <div className="card">
                <h4 className="text-sm font-bold mb-4" style={{ color: 'var(--text-primary)' }}>
                  Recent Submissions
                </h4>
                {claims.length > 0 ? (
                  <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--border)' }}>
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr style={{ background: 'var(--bg-elevated)', color: 'var(--text-secondary)', borderBottom: '1px solid var(--border)' }}>
                          <th className="p-3 text-[10px] font-semibold uppercase tracking-wider">Claim</th>
                          <th className="p-3 text-[10px] font-semibold uppercase tracking-wider">Patient</th>
                          <th className="p-3 text-[10px] font-semibold uppercase tracking-wider text-right">Amount</th>
                          <th className="p-3 text-[10px] font-semibold uppercase tracking-wider">Score</th>
                          <th className="p-3 text-[10px] font-semibold uppercase tracking-wider">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {claims.slice(0, 6).map((claim) => (
                          <tr key={claim.claim_id} style={{ borderBottom: '1px solid var(--border)' }}>
                            <td className="p-3 font-bold" style={{ color: 'var(--text-primary)' }}>{claim.claim_number}</td>
                            <td className="p-3" style={{ color: 'var(--text-secondary)' }}>{claim.patient_name || claim.patient_id}</td>
                            <td className="p-3 text-right font-mono" style={{ color: 'var(--text-primary)' }}>${claim.total_amount.toFixed(2)}</td>
                            <td className="p-3 w-36"><FraudScoreIndicator score={claim.fraud_score} /></td>
                            <td className="p-3"><StatusBadge status={claim.claim_status} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center p-10 text-center rounded-xl" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
                    <Inbox className="w-10 h-10 mb-2" style={{ color: 'var(--text-secondary)' }} />
                    <p className="text-xs italic" style={{ color: 'var(--text-secondary)' }}>No claims submitted yet.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Right column: Approval chart */}
            <div className="space-y-6">
              <ApprovalRateChart approvedCount={approvedClaims} rejectedCount={rejectedClaims + fraudClaims} pendingCount={pendingClaims} />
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
