import React, { useState } from 'react';
import { ShieldCheck, ShieldAlert, Award, FileText, CheckCircle, Clock, AlertTriangle, Layers, Inbox, BarChart3, Users, DollarSign, Activity } from 'lucide-react';
import { useUserClaims, useHospitalPerformance } from '../hooks/useClaims';
import { StatCard } from '../components/shared/StatCard';
import { StatusBadge } from '../components/shared/StatusBadge';
import { FraudScoreIndicator } from '../components/shared/FraudScoreIndicator';
import { ClaimsQueue } from '../components/insurer/ClaimsQueue';
import { ClaimDetailReview } from '../components/insurer/ClaimDetailReview';
import { FraudReport } from '../components/insurer/FraudReport';
import { BlockchainVerification } from '../components/insurer/BlockchainVerification';
import { HospitalPerformanceReport } from '../components/insurer/HospitalPerformanceReport';
import { Claim } from '../types';

export const InsurerDashboard: React.FC = () => {
  const { data: claims = [], isLoading, refetch } = useUserClaims();
  const { data: performance = [] } = useHospitalPerformance();
  
  // Dashboard Navigation view states
  const [currentView, setCurrentView] = useState<'queue' | 'fraud' | 'hospitals'>('queue');
  const [selectedClaim, setSelectedClaim] = useState<Claim | null>(null);

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-10 bg-white/5 rounded-xl w-48" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 bg-white/5 rounded-xl" />
          ))}
        </div>
        <div className="h-64 bg-white/5 rounded-xl" />
      </div>
    );
  }

  // Calculate metrics
  const pendingCount = claims.filter(c => c.claim_status === 'pending').length;
  const fraudCount = claims.filter(c => c.claim_status === 'fraud_detected').length;
  const totalCount = claims.length;
  const detectionRate = totalCount > 0 ? Math.round((fraudCount / totalCount) * 100) : 0;
  
  // Calculate mock savings amount
  const savingsAmount = claims
    .filter(c => c.claim_status === 'fraud_detected' || c.claim_status === 'rejected')
    .reduce((sum, c) => sum + c.total_amount, 0);

  // Top high risk pending claims (fraud_score > 0.7)
  const highRiskPending = claims
    .filter(c => c.claim_status === 'pending' && c.fraud_score > 0.7)
    .sort((a, b) => b.fraud_score - a.fraud_score)
    .slice(0, 5);

  const handleReviewSelect = (claim: Claim) => {
    setSelectedClaim(claim);
  };

  return (
    <div className="space-y-6">
      {/* Brand Header */}
      <div className="pb-2 border-b border-white/5">
        <h2 className="text-xl font-bold text-white">Insurer Adjuster Portal</h2>
        <p className="text-xs text-gray-400">Claims Audit and Crypto Anchor Panel</p>
      </div>

      {selectedClaim ? (
        <ClaimDetailReview
          claim={selectedClaim}
          onBack={() => { setSelectedClaim(null); refetch(); }}
        />
      ) : (
        <>
          {/* Main Navigation tabs */}
          <div className="flex gap-4 border-b border-white/5 pb-1 text-xs">
            <button
              onClick={() => setCurrentView('queue')}
              className={`pb-2 font-semibold border-b-2 transition ${
                currentView === 'queue' ? 'border-blue-500 text-white' : 'border-transparent text-gray-500 hover:text-gray-300'
              }`}
            >
              Claims Queue
            </button>
            <button
              onClick={() => setCurrentView('fraud')}
              className={`pb-2 font-semibold border-b-2 transition ${
                currentView === 'fraud' ? 'border-blue-500 text-white' : 'border-transparent text-gray-500 hover:text-gray-300'
              }`}
            >
              Fraud Profiles
            </button>
            <button
              onClick={() => setCurrentView('hospitals')}
              className={`pb-2 font-semibold border-b-2 transition ${
                currentView === 'hospitals' ? 'border-blue-500 text-white' : 'border-transparent text-gray-500 hover:text-gray-300'
              }`}
            >
              Accredited Hospitals
            </button>
          </div>

          {currentView === 'fraud' && (
            <div className="grid grid-cols-1 gap-6">
              <FraudReport claims={claims} />
              <BlockchainVerification claims={claims} />
            </div>
          )}

          {currentView === 'hospitals' && (
            <HospitalPerformanceReport performanceData={performance} />
          )}

          {currentView === 'queue' && (
            <div className="space-y-6">
              {/* Summary KPIs */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard
                  title="Awaiting Review"
                  value={pendingCount}
                  icon={<Clock className="w-4 h-4 text-yellow-400" />}
                  glowColor="yellow"
                />
                <StatCard
                  title="Detected Fraud Cases"
                  value={fraudCount}
                  icon={<ShieldAlert className="w-4 h-4 text-rose-400" />}
                  glowColor="red"
                />
                <StatCard
                  title="Audit Savings Amount"
                  value={`$${savingsAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                  icon={<DollarSign className="w-4 h-4 text-emerald-400" />}
                  glowColor="green"
                />
                <StatCard
                  title="AI Detection Rate"
                  value={`${detectionRate}%`}
                  icon={<Activity className="w-4 h-4 text-blue-400" />}
                  glowColor="blue"
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main Queue Table (Left 2 cols) */}
                <div className="lg:col-span-2">
                  <ClaimsQueue
                    claims={claims}
                    onReview={handleReviewSelect}
                  />
                </div>

                {/* High Risk Pending Claims Side Panel */}
                <div className="space-y-6">
                  {/* High Risk Table widget */}
                  <div className="bg-gray-900/40 border border-white/5 rounded-2xl p-5 backdrop-blur-md space-y-4">
                    <h4 className="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center gap-1.5 animate-pulse">
                      <AlertTriangle className="w-4 h-4 text-rose-400" /> Critical Risk Claims (Score &gt; 0.70)
                    </h4>

                    {highRiskPending.length > 0 ? (
                      <div className="space-y-3">
                        {highRiskPending.map((claim) => (
                          <div 
                            key={claim.claim_id}
                            onClick={() => handleReviewSelect(claim)}
                            className="bg-red-500/[0.02] border border-red-500/10 hover:border-red-500/30 rounded-xl p-3.5 flex flex-col gap-2 hover:translate-y-[-1px] transition cursor-pointer"
                          >
                            <div className="flex justify-between items-center text-xs">
                              <span className="font-bold text-gray-200">{claim.claim_number}</span>
                              <span className="font-mono text-rose-400 font-bold">
                                {Math.round(claim.fraud_score * 100)}% Risk
                              </span>
                            </div>
                            
                            <div className="flex justify-between items-center text-[10px] text-gray-500">
                              <span>Billed: ${claim.total_amount.toFixed(2)}</span>
                              <span>Provider: {claim.hospital_name || claim.hospital_id}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-gray-500 italic py-2 leading-relaxed">
                        No critical pending claims awaiting adjustments. Excellent.
                      </p>
                    )}
                  </div>

                  {/* Blockchain summary card */}
                  <BlockchainVerification claims={claims} />
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
export default InsurerDashboard;
