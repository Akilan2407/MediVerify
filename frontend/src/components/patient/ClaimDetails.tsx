import React, { useState } from 'react';
import { ShieldCheck, ShieldAlert, Clock, ChevronLeft, Link as LinkIcon, Info } from 'lucide-react';
import { Claim } from '../../types';
import { StatusBadge } from '../shared/StatusBadge';
import { FraudScoreIndicator } from '../shared/FraudScoreIndicator';
import { ledgerService } from '../../services/api';
import { toast } from 'react-toastify';

interface ClaimDetailsProps {
  claim: Claim;
  onBack: () => void;
}

export const ClaimDetails: React.FC<ClaimDetailsProps> = ({ claim, onBack }) => {
  const [verifyingBlock, setVerifyingBlock] = useState(false);
  const [verificationResult, setVerificationResult] = useState<any>(null);

  const handleBlockchainVerify = async () => {
    if (!claim.blockchain_tx_hash) {
      toast.warning('This claim is not yet cryptographically anchored to the blockchain.');
      return;
    }
    setVerifyingBlock(true);
    setVerificationResult(null);
    try {
      const data = await ledgerService.verifyBlockHash(claim.blockchain_tx_hash);
      setVerificationResult(data);
      if (data.verified) {
        toast.success('Block authenticity verified successfully.');
      } else {
        toast.error('Cryptographic signature check failed!');
      }
    } catch {
      toast.error('Connection to ledger validator failed');
    } finally {
      setVerifyingBlock(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header action */}
      <button 
        onClick={onBack}
        className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition"
      >
        <ChevronLeft className="w-4 h-4" /> Back to Dashboard
      </button>

      {/* Main card panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 cols: Details and items */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-gray-900/40 border border-white/5 rounded-2xl p-6 backdrop-blur-md space-y-5">
            <div className="flex justify-between items-center pb-4 border-b border-white/5">
              <div>
                <span className="text-xs font-semibold text-gray-500 font-mono">{claim.claim_id}</span>
                <h3 className="text-xl font-bold text-white mt-1">{claim.claim_number}</h3>
              </div>
              <StatusBadge status={claim.claim_status} />
            </div>

            {/* General Info Grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-gray-500">Patient Identifier</span>
                <span className="font-semibold text-gray-200">{claim.patient_name || claim.patient_id}</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-gray-500">Hospital Provider</span>
                <span className="font-semibold text-gray-200">{claim.hospital_name || claim.hospital_id}</span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-gray-500">Created Date</span>
                <span className="font-semibold text-gray-200">{new Date(claim.created_at).toLocaleDateString()}</span>
              </div>
            </div>

            {/* Bill Items table */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Bill Items Breakdown</h4>
              <div className="border border-white/5 rounded-xl overflow-hidden bg-black/10">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="bg-white/5 text-gray-400 text-xs font-semibold border-b border-white/5">
                      <th className="p-3">Category</th>
                      <th className="p-3">Item Details</th>
                      <th className="p-3 w-16 text-center">Qty</th>
                      <th className="p-3 w-28 text-right">Price</th>
                      <th className="p-3 w-28 text-right">Deviation</th>
                      <th className="p-3 w-24 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {claim.items && claim.items.length > 0 ? (
                      claim.items.map((item, idx) => (
                        <tr key={idx} className="hover:bg-white/[0.01] transition-colors">
                          <td className="p-3 font-medium text-gray-300">{item.bill_category}</td>
                          <td className="p-3 text-gray-300">{item.bill_item_name}</td>
                          <td className="p-3 text-center font-mono text-gray-400">{item.quantity}</td>
                          <td className="p-3 text-right font-mono text-gray-300">${item.unit_price.toFixed(2)}</td>
                          <td className="p-3 text-right font-mono">
                            {item.price_deviation > 0 ? (
                              <span className={item.price_deviation > 30 ? 'text-red-400' : 'text-yellow-400'}>
                                +{item.price_deviation}%
                              </span>
                            ) : (
                              <span className="text-emerald-400">{item.price_deviation}%</span>
                            )}
                          </td>
                          <td className="p-3 text-center">
                            {item.is_validated ? (
                              <span className="inline-flex px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/15">
                                Valid
                              </span>
                            ) : (
                              <span className="inline-flex px-1.5 py-0.5 rounded text-[10px] font-medium bg-red-500/10 text-red-400 border border-red-500/15 animate-pulse">
                                Flagged
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={6} className="p-5 text-center text-gray-500">No bill items recorded.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            
            <div className="flex justify-between items-center pt-3 border-t border-white/5">
              <span className="text-sm font-semibold text-gray-400">Total Claim Amount</span>
              <span className="text-xl font-bold font-mono text-white">${claim.total_amount.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Right col: AI and Blockchain audit */}
        <div className="space-y-6">
          {/* Risk Card */}
          <div className="bg-gray-900/40 border border-white/5 rounded-2xl p-5 backdrop-blur-md flex flex-col gap-4">
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">AI Security Profiler</h4>
            <FraudScoreIndicator score={claim.fraud_score} />
            
            <div className="p-3.5 bg-black/20 border border-white/5 rounded-xl text-xs space-y-2">
              <div className="flex items-center gap-1.5 font-semibold text-gray-300">
                <Info className="w-4 h-4 text-blue-400" />
                <span>AI Auditor Verdict</span>
              </div>
              <p className="text-gray-400 leading-relaxed leading-5">
                {claim.ai_verification_result}
              </p>
            </div>
          </div>

          {/* Cryptographic blockchain Tx Anchor */}
          <div className="bg-gray-900/40 border border-white/5 rounded-2xl p-5 backdrop-blur-md space-y-4">
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Blockchain Cryptographic Proof</h4>
            
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-500 font-medium">Verification Status</span>
                <span className={`inline-flex items-center gap-1 font-semibold ${
                  claim.blockchain_verified 
                    ? 'text-emerald-400' 
                    : 'text-gray-500'
                }`}>
                  {claim.blockchain_verified ? (
                    <>
                      <ShieldCheck className="w-4 h-4" /> Cryptographically Locked
                    </>
                  ) : (
                    <>
                      <Clock className="w-4 h-4" /> Unsubmitted
                    </>
                  )}
                </span>
              </div>

              {claim.blockchain_tx_hash ? (
                <div className="space-y-3">
                  <div className="flex flex-col gap-1 p-2.5 bg-black/20 border border-white/5 rounded-xl font-mono text-[10px] text-gray-400 word-break">
                    <span className="text-[9px] text-gray-500 font-sans font-semibold uppercase tracking-wider flex items-center gap-1">
                      <LinkIcon className="w-3.5 h-3.5 text-blue-400" /> Transaction Block Hash
                    </span>
                    <span className="mt-1 break-all select-all text-blue-300 hover:underline cursor-pointer">
                      {claim.blockchain_tx_hash}
                    </span>
                  </div>

                  <button
                    onClick={handleBlockchainVerify}
                    disabled={verifyingBlock}
                    className="w-full text-xs font-semibold py-2 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/25 hover:bg-blue-500/20 transition flex items-center justify-center gap-1.5"
                  >
                    {verifyingBlock ? 'Auditing Hash Linkage...' : 'Run Ledger Signature Check'}
                  </button>
                </div>
              ) : (
                <p className="text-xs text-gray-500 leading-relaxed leading-4 italic">
                  This claim is pending approval by the Insurer. Cryptographic blocks are generated upon claim approval and payout initiation.
                </p>
              )}
            </div>

            {/* Verification result output */}
            {verificationResult && (
              <div className={`p-3 rounded-xl border text-xs space-y-1 ${
                verificationResult.verified 
                  ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400' 
                  : 'bg-red-500/10 border-red-500/25 text-red-400'
              }`}>
                <div className="font-semibold flex items-center gap-1">
                  {verificationResult.verified ? (
                    <>
                      <ShieldCheck className="w-4 h-4" /> AUTHENTIC LEDGER RECORD
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="w-4 h-4" /> CHAIN COMPROMISED
                    </>
                  )}
                </div>
                <p className="text-[11px] mt-1 text-gray-300">
                  {verificationResult.message}
                </p>
                <div className="text-[10px] text-gray-500 font-mono mt-1.5 flex justify-between">
                  <span>Block Index: #{verificationResult.block_index}</span>
                  <span>Checked: {new Date(verificationResult.checked_at).toLocaleTimeString()}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
export default ClaimDetails;
