import React, { useState } from 'react';
import { ShieldCheck, ShieldAlert, Eye, FileText, ChevronLeft, Info, HelpCircle, Check, X, ShieldQuestion } from 'lucide-react';
import { Claim } from '../../types';
import { StatusBadge } from '../shared/StatusBadge';
import { FraudScoreIndicator } from '../shared/FraudScoreIndicator';
import { useApproveClaim, useRejectClaim } from '../../hooks/useClaims';
import { toast } from 'react-toastify';

interface ClaimDetailReviewProps {
  claim: Claim;
  onBack: () => void;
}

export const ClaimDetailReview: React.FC<ClaimDetailReviewProps> = ({ claim, onBack }) => {
  const approveClaimMutation = useApproveClaim();
  const rejectClaimMutation = useRejectClaim();
  
  const [activeTab, setActiveTab] = useState<'info' | 'items' | 'docs' | 'ai'>('info');
  
  // Modals state
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  
  // Fields for approval
  const [approvedAmount, setApprovedAmount] = useState<number>(claim.total_amount);
  
  // Fields for rejection
  const [rejectionReason, setRejectionReason] = useState('Pricing anomaly flagged (>30% deviation)');
  const [customReason, setCustomReason] = useState('');

  const predefinedReasons = [
    'Pricing anomaly flagged (>30% deviation)',
    'Clinical accreditation node verification required',
    'Treatment details code mismatch',
    'Suspected duplicate claim record',
    'Incomplete clinical supporting documents',
  ];

  const handleApprove = async () => {
    try {
      await approveClaimMutation.mutateAsync(claim.claim_id);
      toast.success('Claim approved. Block generated and locked.');
      setShowApproveModal(false);
      onBack();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to approve claim');
    }
  };

  const handleReject = async () => {
    const finalReason = rejectionReason === 'Other (provide details below)'
      ? customReason
      : rejectionReason;
      
    if (!finalReason) {
      toast.warning('Please enter a rejection reason.');
      return;
    }

    try {
      await rejectClaimMutation.mutateAsync({
        claim_id: claim.claim_id,
        reason: finalReason
      });
      toast.success('Claim rejected successfully');
      setShowRejectModal(false);
      onBack();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to reject claim');
    }
  };

  // Approved amount formatter helper
  const handleAmountChange = (valStr: string) => {
    const numeric = parseFloat(valStr.replace(/[^0-9.]/g, '')) || 0;
    setApprovedAmount(numeric);
  };

  return (
    <div className="space-y-6">
      {/* Header action */}
      <button 
        onClick={onBack}
        className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition"
      >
        <ChevronLeft className="w-4 h-4" /> Back to Claims Queue
      </button>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left pane: Tab selection and tab content */}
        <div className="lg:col-span-2 space-y-5">
          <div className="bg-gray-900/40 border border-white/5 rounded-2xl p-6 backdrop-blur-md space-y-6">
            
            {/* Header info */}
            <div className="flex justify-between items-center pb-4 border-b border-white/5">
              <div>
                <span className="text-xs font-semibold text-gray-500 font-mono">{claim.claim_id}</span>
                <h3 className="text-xl font-bold text-white mt-1">{claim.claim_number}</h3>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={claim.claim_status} />
                
                {claim.claim_status === 'pending' && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => setShowRejectModal(true)}
                      className="px-3 py-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/25 rounded-lg text-xs font-semibold flex items-center gap-1 transition"
                    >
                      <X className="w-3.5 h-3.5" /> Reject
                    </button>
                    <button
                      onClick={() => setShowApproveModal(true)}
                      className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition shadow-lg shadow-emerald-500/10"
                    >
                      <Check className="w-3.5 h-3.5" /> Approve
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex border-b border-white/5">
              {[
                { id: 'info', label: 'Claim Info' },
                { id: 'items', label: 'Bill Items' },
                { id: 'docs', label: 'Documents' },
                { id: 'ai', label: 'AI Risk Audit' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-4 py-2 text-xs font-semibold border-b-2 transition ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-white'
                      : 'border-transparent text-gray-500 hover:text-gray-300'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab Contents */}
            <div className="text-sm pt-2">
              {/* Tab 1: Claims Info */}
              {activeTab === 'info' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs text-gray-500">Patient Full Name</span>
                      <span className="font-semibold text-gray-200">{claim.patient_name || claim.patient_id}</span>
                    </div>
                    
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs text-gray-500">Total Billed Amount</span>
                      <span className="font-semibold text-xl text-white font-mono">${claim.total_amount.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs text-gray-500">Medical Provider</span>
                      <span className="font-semibold text-gray-200">{claim.hospital_name || claim.hospital_id}</span>
                    </div>

                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs text-gray-500">Billed Date</span>
                      <span className="font-semibold text-gray-200">{new Date(claim.created_at).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 2: Bill Items */}
              {activeTab === 'items' && (
                <div className="border border-white/5 rounded-xl overflow-hidden bg-black/10">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-white/5 text-gray-400 font-semibold border-b border-white/5">
                        <th className="p-3">Category</th>
                        <th className="p-3">Billing Item</th>
                        <th className="p-3 text-center">Qty</th>
                        <th className="p-3 text-right">Unit Price</th>
                        <th className="p-3 text-right">Deviation</th>
                        <th className="p-3 text-center">Audit Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-mono">
                      {claim.items?.map((item, idx) => (
                        <tr key={idx} className="hover:bg-white/[0.01]">
                          <td className="p-3 font-sans font-medium text-gray-300">{item.bill_category}</td>
                          <td className="p-3 font-sans text-gray-300">{item.bill_item_name}</td>
                          <td className="p-3 text-center text-gray-400">{item.quantity}</td>
                          <td className="p-3 text-right text-gray-300">${item.unit_price.toFixed(2)}</td>
                          <td className="p-3 text-right">
                            {item.price_deviation > 0 ? (
                              <span className={item.price_deviation > 30 ? 'text-red-400 font-bold' : 'text-yellow-400'}>
                                +{item.price_deviation}%
                              </span>
                            ) : (
                              <span className="text-emerald-400">{item.price_deviation}%</span>
                            )}
                          </td>
                          <td className="p-3 text-center">
                            {item.is_validated ? (
                              <span className="inline-flex px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/15">
                                Verified
                              </span>
                            ) : (
                              <span className="inline-flex px-1.5 py-0.5 rounded text-[10px] font-medium bg-red-500/10 text-red-400 border border-red-500/15 animate-pulse">
                                Deviation Flag
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Tab 3: Documents */}
              {activeTab === 'docs' && (
                <div className="space-y-3">
                  <p className="text-xs text-gray-400 italic">Pre-fetched clinical files from IPFS:</p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center justify-between p-3.5 bg-black/20 border border-white/5 rounded-xl hover:border-white/10 transition">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-500/10 text-blue-400 rounded-lg">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div>
                          <h6 className="font-semibold text-xs text-gray-200">medical_report_signed.pdf</h6>
                          <span className="text-[10px] text-gray-500 font-mono">2.4 MB</span>
                        </div>
                      </div>
                      <button className="text-xs font-semibold text-blue-400 hover:underline">View IPFS</button>
                    </div>

                    <div className="flex items-center justify-between p-3.5 bg-black/20 border border-white/5 rounded-xl hover:border-white/10 transition">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-500/10 text-blue-400 rounded-lg">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div>
                          <h6 className="font-semibold text-xs text-gray-200">hospital_bill_invoice.pdf</h6>
                          <span className="text-[10px] text-gray-500 font-mono">850 KB</span>
                        </div>
                      </div>
                      <button className="text-xs font-semibold text-blue-400 hover:underline">View IPFS</button>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 4: AI Analysis */}
              {activeTab === 'ai' && (
                <div className="space-y-4">
                  <div className="p-4 bg-blue-500/5 border border-blue-500/10 rounded-xl space-y-2">
                    <h5 className="font-bold text-xs text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Info className="w-4 h-4 text-blue-400" /> AI Scoring Breakdown
                    </h5>
                    <p className="text-xs text-gray-400 leading-relaxed leading-5">
                      {claim.ai_verification_result}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                    <div className="p-3 bg-black/20 border border-white/5 rounded-xl flex justify-between">
                      <span className="text-gray-500 font-sans">Provider verified node:</span>
                      <span className={claim.fraud_score > 0.3 ? 'text-red-400' : 'text-emerald-400'}>
                        {claim.fraud_score > 0.3 ? 'Flagged Node' : 'Clear Node'}
                      </span>
                    </div>
                    
                    <div className="p-3 bg-black/20 border border-white/5 rounded-xl flex justify-between">
                      <span className="text-gray-500 font-sans">Item deviations count:</span>
                      <span className="text-gray-300 font-bold">
                        {claim.items?.filter(item => !item.is_validated).length || 0}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right pane: Risk scores and visual elements */}
        <div className="space-y-6">
          <div className="bg-gray-900/40 border border-white/5 rounded-2xl p-5 backdrop-blur-md space-y-4">
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">AI Fraud Evaluation</h4>
            <FraudScoreIndicator score={claim.fraud_score} />
            
            <div className="p-3 bg-black/20 border border-white/5 rounded-xl space-y-1.5">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Risk Classification</span>
              <p className={`text-sm font-bold capitalize ${
                claim.fraud_risk_level === 'critical' ? 'text-red-500 animate-pulse' :
                claim.fraud_risk_level === 'high' ? 'text-orange-500' :
                claim.fraud_risk_level === 'medium' ? 'text-yellow-500' : 'text-emerald-500'
              }`}>
                {claim.fraud_risk_level} Risk Profile
              </p>
              <p className="text-[11px] text-gray-400 leading-normal leading-4">
                This index represents pricing markup indices combined with blockchain node validation histories.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modals */}
      {/* 1. Approval Modal */}
      {showApproveModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-gray-900 border border-white/10 rounded-2xl max-w-sm w-full p-6 space-y-5 animate-slide-in">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-500/10 rounded-xl text-emerald-400">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-bold text-white text-base">Confirm Payout Approval</h4>
                <p className="text-xs text-gray-400">Claim {claim.claim_number}</p>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xs font-semibold text-gray-500 uppercase">Approved Amount ($)</label>
              <input
                type="text"
                value={`$ ${approvedAmount.toLocaleString()}`}
                onChange={(e) => handleAmountChange(e.target.value)}
                className="bg-black border border-white/10 rounded-lg px-3 py-2 text-base font-bold font-mono text-white focus:outline-none focus:border-blue-500"
              />
              <span className="text-[10px] text-gray-500">Co-pay breakdown: ${(approvedAmount * 0.8).toFixed(2)} Insurance (80%), ${(approvedAmount * 0.2).toFixed(2)} Patient (20%).</span>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setShowApproveModal(false)}
                className="flex-1 px-4 py-2 border border-white/10 rounded-lg text-xs font-semibold text-gray-300 hover:bg-white/5 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleApprove}
                disabled={approveClaimMutation.isPending}
                className="flex-1 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1 shadow-lg shadow-emerald-500/10"
              >
                Confirm Approval
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Rejection Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-gray-900 border border-white/10 rounded-2xl max-w-sm w-full p-6 space-y-5 animate-slide-in">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-rose-500/10 rounded-xl text-rose-400">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-bold text-white text-base">Reject Claim Request</h4>
                <p className="text-xs text-gray-400">Claim {claim.claim_number}</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-500 uppercase">Predefined Reason</label>
                <select
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="bg-black border border-white/10 rounded-lg px-3 py-2 text-xs text-gray-300 focus:outline-none focus:border-blue-500"
                >
                  {predefinedReasons.map((r, i) => (
                    <option key={i} value={r}>{r}</option>
                  ))}
                  <option value="Other (provide details below)">Other (provide details below)</option>
                </select>
              </div>

              {rejectionReason === 'Other (provide details below)' && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-500 uppercase">Custom Explanation</label>
                  <textarea
                    value={customReason}
                    onChange={(e) => setCustomReason(e.target.value)}
                    rows={3}
                    placeholder="Enter audit detail here..."
                    className="bg-black border border-white/10 rounded-lg px-3 py-2 text-xs text-gray-300 focus:outline-none focus:border-blue-500"
                  />
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setShowRejectModal(false)}
                className="flex-1 px-4 py-2 border border-white/10 rounded-lg text-xs font-semibold text-gray-300 hover:bg-white/5 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleReject}
                disabled={rejectClaimMutation.isPending}
                className="flex-1 px-4 py-2 bg-rose-500 hover:bg-rose-600 disabled:opacity-50 text-white rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1 shadow-lg shadow-rose-500/10"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default ClaimDetailReview;
