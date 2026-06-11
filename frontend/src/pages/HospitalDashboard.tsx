import React, { useState } from 'react';
import { ShieldCheck, ShieldAlert, Award, FileText, CheckCircle, Clock, Plus, Layers, Inbox, BarChart3, Database } from 'lucide-react';
import { useUserClaims, usePricingList, useVerifyHospital } from '../hooks/useClaims';
import { StatCard } from '../components/shared/StatCard';
import { StatusBadge } from '../components/shared/StatusBadge';
import { FraudScoreIndicator } from '../components/shared/FraudScoreIndicator';
import { BatchClaimSubmission } from '../components/hospital/BatchClaimSubmission';
import { BillValidationReport } from '../components/hospital/BillValidationReport';
import { HospitalVerificationForm } from '../components/hospital/HospitalVerificationForm';
import { ApprovalRateChart } from '../components/hospital/ApprovalRateChart';
import { ClaimSubmissionForm } from '../components/patient/ClaimSubmissionForm';
import { toast } from 'react-toastify';
import { User, Claim } from '../types';

interface HospitalDashboardProps {
  currentUser: User;
}

export const HospitalDashboard: React.FC<HospitalDashboardProps> = ({ currentUser }) => {
  const { data: claims = [], isLoading, refetch } = useUserClaims();
  const { data: pricing = [] } = usePricingList();
  const verifyHospitalMutation = useVerifyHospital();
  
  // Tab/View states
  const [currentView, setCurrentView] = useState<'overview' | 'batch' | 'verify' | 'pricing' | 'single'>('overview');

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
  const totalClaims = claims.length;
  const approvedClaims = claims.filter(c => c.claim_status === 'approved').length;
  const pendingClaims = claims.filter(c => c.claim_status === 'pending').length;
  const rejectedClaims = claims.filter(c => c.claim_status === 'rejected' || c.claim_status === 'fraud_detected').length;

  const pricingMap = pricing.reduce((acc, curr) => {
    acc[curr.bill_item_name] = curr.standard_price;
    return acc;
  }, {} as Record<string, number>);

  // Extracted flagged items
  let flaggedCount = 0;
  claims.forEach((claim) => {
    if (claim.items) {
      claim.items.forEach((item) => {
        if (!item.is_validated) flaggedCount++;
      });
    }
  });

  const handleVerifySubmission = async () => {
    try {
      await verifyHospitalMutation.mutateAsync({
        hospitalId: currentUser.user_id,
        isVerified: true
      });
      // Update local storage representation to align roles
      const cached = localStorage.getItem('user');
      if (cached) {
        const u = JSON.parse(cached);
        u.is_verified = true;
        localStorage.setItem('user', JSON.stringify(u));
      }
      toast.success('Trust verification verified');
      refetch();
    } catch {
      toast.error('Verification mutation failed');
    }
  };

  return (
    <div className="space-y-6">
      {/* Brand Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 pb-2 border-b border-white/5">
        <div>
          <h2 className="text-xl font-bold text-white">Hospital Provider: {currentUser.full_name}</h2>
          <p className="text-xs text-gray-400">Accredited Node • ID: {currentUser.user_id}</p>
        </div>

        {/* Verification status header */}
        <div className="flex gap-2">
          {currentUser.is_verified ? (
            <div className="flex items-center gap-1 text-[11px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/15 px-3 py-1.5 rounded-xl font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" /> Verified Provider Node
            </div>
          ) : (
            <button
              onClick={() => setCurrentView('verify')}
              className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/25 px-3 py-1.5 rounded-xl text-[11px] font-semibold flex items-center gap-1 transition"
            >
              <ShieldAlert className="w-3.5 h-3.5" /> Apply for Trust Node Verification
            </button>
          )}
        </div>
      </div>

      {/* Sub navigation bar */}
      <div className="flex gap-4 border-b border-white/5 pb-1 text-xs">
        <button
          onClick={() => setCurrentView('overview')}
          className={`pb-2 font-semibold border-b-2 transition ${
            currentView === 'overview' ? 'border-blue-500 text-white' : 'border-transparent text-gray-500 hover:text-gray-300'
          }`}
        >
          Claims Dashboard
        </button>
        <button
          onClick={() => setCurrentView('batch')}
          className={`pb-2 font-semibold border-b-2 transition ${
            currentView === 'batch' ? 'border-blue-500 text-white' : 'border-transparent text-gray-500 hover:text-gray-300'
          }`}
        >
          Batch CSV Ingestion
        </button>
        <button
          onClick={() => setCurrentView('pricing')}
          className={`pb-2 font-semibold border-b-2 transition ${
            currentView === 'pricing' ? 'border-blue-500 text-white' : 'border-transparent text-gray-500 hover:text-gray-300'
          }`}
        >
          Reference Pricing
        </button>
      </div>

      {currentView === 'single' && (
        <ClaimSubmissionForm
          patientId="PATIENT-01"
          hospitals={[currentUser]}
          onSuccess={() => { refetch(); setCurrentView('overview'); }}
          onCancel={() => setCurrentView('overview')}
        />
      )}

      {currentView === 'batch' && (
        <BatchClaimSubmission 
          hospitalId={currentUser.user_id} 
          onSuccess={() => { refetch(); setCurrentView('overview'); }} 
        />
      )}

      {currentView === 'verify' && (
        <HospitalVerificationForm
          hospitalName={currentUser.full_name}
          isVerified={currentUser.is_verified ?? false}
          onSubmitVerification={handleVerifySubmission}
        />
      )}

      {currentView === 'pricing' && (
        <div className="bg-gray-900/40 border border-white/5 rounded-2xl p-5 backdrop-blur-md space-y-4">
          <h4 className="text-sm font-bold text-gray-200">System Standard Code Pricing reference</h4>
          <div className="border border-white/5 rounded-xl overflow-hidden bg-black/10">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-white/5 text-gray-400 font-semibold border-b border-white/5 uppercase text-[10px]">
                  <th className="p-3">Category</th>
                  <th className="p-3">Item Coding Name</th>
                  <th className="p-3 text-right">Standard Reference Price ($)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 font-mono">
                {pricing.map((item) => (
                  <tr key={item.id}>
                    <td className="p-3 font-sans text-gray-400">{item.bill_category}</td>
                    <td className="p-3 font-sans text-gray-200">{item.bill_item_name}</td>
                    <td className="p-3 text-right text-emerald-400 font-bold">${item.standard_price.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {currentView === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 columns: Stats and claims queue */}
          <div className="lg:col-span-2 space-y-6">
            {/* Quick action shortcuts */}
            <div className="grid grid-cols-3 gap-4 text-xs font-semibold">
              <button
                onClick={() => setCurrentView('single')}
                className="bg-blue-500 hover:bg-blue-600 text-white p-3.5 rounded-xl flex items-center justify-center gap-1.5 transition shadow-lg shadow-blue-500/10"
              >
                <Plus className="w-4 h-4" /> Submit Claim
              </button>
              
              <button
                onClick={() => setCurrentView('batch')}
                className="bg-black/30 hover:bg-white/5 border border-white/10 text-gray-300 p-3.5 rounded-xl flex items-center justify-center gap-1.5 transition"
              >
                <FileText className="w-4 h-4 text-blue-400" /> Batch CSV
              </button>

              <button
                onClick={() => setCurrentView('verify')}
                className="bg-black/30 hover:bg-white/5 border border-white/10 text-gray-300 p-3.5 rounded-xl flex items-center justify-center gap-1.5 transition"
              >
                <Award className="w-4 h-4 text-emerald-400" /> Node Certificate
              </button>
            </div>

            {/* Claims list */}
            <div className="bg-gray-900/40 border border-white/5 rounded-2xl p-5 backdrop-blur-md space-y-4">
              <h4 className="text-sm font-bold text-gray-200">Recent Claim Invoices Billed</h4>
              
              {claims.length > 0 ? (
                <div className="border border-white/5 rounded-xl overflow-hidden bg-black/10">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-white/5 text-gray-400 font-semibold uppercase tracking-wider text-[10px] border-b border-white/5">
                        <th className="p-3">Claim Ref</th>
                        <th className="p-3">Patient Node</th>
                        <th className="p-3 text-right">Total Amount</th>
                        <th className="p-3">Fraud Score</th>
                        <th className="p-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-mono">
                      {claims.map((claim) => (
                        <tr key={claim.claim_id} className="hover:bg-white/[0.01] transition-colors">
                          <td className="p-3 font-sans font-bold text-gray-200">{claim.claim_number}</td>
                          <td className="p-3 font-sans text-gray-300">{claim.patient_name || claim.patient_id}</td>
                          <td className="p-3 text-right text-gray-200">${claim.total_amount.toFixed(2)}</td>
                          <td className="p-3 w-40">
                            <div className="font-sans">
                              <FraudScoreIndicator score={claim.fraud_score} />
                            </div>
                          </td>
                          <td className="p-3">
                            <StatusBadge status={claim.claim_status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center p-8 text-center bg-black/10 border border-white/5 rounded-xl text-gray-500 py-12">
                  <Inbox className="w-10 h-10 text-gray-600 mb-2" />
                  <p className="text-xs italic">No claim invoices submitted from this provider.</p>
                </div>
              )}
            </div>
          </div>

          {/* Right column: Charts and Alert banners */}
          <div className="space-y-6">
            <ApprovalRateChart
              approvedCount={approvedClaims}
              pendingCount={pendingClaims}
              rejectedCount={rejectedClaims}
            />

            <BillValidationReport
              claims={claims}
              pricingMap={pricingMap}
            />
          </div>
        </div>
      )}
    </div>
  );
};
export default HospitalDashboard;
