import React from 'react';
import { ShieldAlert, ChevronLeft, Link2, Info, Eye, AlertTriangle } from 'lucide-react';
import { Claim } from '../../types';
import { StatusBadge } from '../shared/StatusBadge';
import { FraudScoreIndicator } from '../shared/FraudScoreIndicator';

interface FraudCaseInvestigationProps {
  claim: Claim;
  onBack: () => void;
}

export const FraudCaseInvestigation: React.FC<FraudCaseInvestigationProps> = ({
  claim,
  onBack,
}) => {
  const flaggedItemsCount = claim.items?.filter(item => !item.is_validated).length || 0;
  
  return (
    <div className="space-y-6">
      {/* Header action */}
      <button 
        onClick={onBack}
        className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition"
      >
        <ChevronLeft className="w-4 h-4" /> Back to Admin Panel
      </button>

      {/* Main card panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 cols: details */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-gray-900/40 border border-white/5 rounded-2xl p-6 backdrop-blur-md space-y-5">
            <div className="flex justify-between items-center pb-4 border-b border-white/5">
              <div>
                <span className="text-xs font-semibold text-red-500 flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5" /> FRAUD AUDIT PORTAL
                </span>
                <h3 className="text-xl font-bold text-white mt-1">Case Investigation: {claim.claim_number}</h3>
              </div>
              <StatusBadge status={claim.claim_status} />
            </div>

            {/* Case Summary */}
            <div className="grid grid-cols-2 gap-4 text-xs font-mono text-gray-300">
              <div className="p-3 bg-black/20 border border-white/5 rounded-xl flex flex-col gap-1">
                <span className="text-gray-500 font-sans">Patient Node:</span>
                <span className="font-bold">{claim.patient_name || claim.patient_id}</span>
              </div>
              
              <div className="p-3 bg-black/20 border border-white/5 rounded-xl flex flex-col gap-1">
                <span className="text-gray-500 font-sans">Hospital Node:</span>
                <span className="font-bold">{claim.hospital_name || claim.hospital_id}</span>
              </div>
            </div>

            {/* Flagged items table */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" /> Detected Pricing Anomaly Markers
              </h4>

              <div className="border border-white/5 rounded-xl overflow-hidden bg-black/10">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-white/5 text-gray-400 font-semibold border-b border-white/5">
                      <th className="p-3">Category</th>
                      <th className="p-3">Item details</th>
                      <th className="p-3 text-right">Invoice price</th>
                      <th className="p-3 text-right">Reference limit</th>
                      <th className="p-3 text-right text-rose-400">Deviation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 font-mono">
                    {claim.items?.map((item, idx) => (
                      <tr 
                        key={idx} 
                        className={`hover:bg-white/[0.01] ${
                          !item.is_validated ? 'bg-red-500/[0.02]' : ''
                        }`}
                      >
                        <td className="p-3 font-sans text-gray-300">{item.bill_category}</td>
                        <td className="p-3 font-sans text-gray-300">{item.bill_item_name}</td>
                        <td className="p-3 text-right text-gray-200">${item.unit_price.toFixed(2)}</td>
                        <td className="p-3 text-right text-gray-500">
                          ${(item.unit_price / (1 + item.price_deviation / 100)).toFixed(2)}
                        </td>
                        <td className="p-3 text-right text-rose-400 font-bold">
                          {item.price_deviation > 0 ? `+${item.price_deviation}%` : '0%'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Right col: AI parameters */}
        <div className="space-y-6">
          <div className="bg-gray-900/40 border border-white/5 rounded-2xl p-5 backdrop-blur-md space-y-4">
            <h4 className="text-xs font-bold text-gray-200">AI Risk Assessment</h4>
            <FraudScoreIndicator score={claim.fraud_score} />
            
            <div className="p-3 bg-red-500/5 border border-red-500/10 rounded-xl space-y-2 text-xs">
              <div className="font-semibold text-red-400 flex items-center gap-1.5">
                <Info className="w-4 h-4 text-red-400" />
                <span>Fraud Analysis Factors</span>
              </div>
              <p className="text-gray-400 leading-normal leading-4">
                {claim.ai_verification_result}
              </p>
            </div>

            <div className="p-3.5 bg-black/20 border border-white/5 rounded-xl text-xs space-y-2">
              <span className="text-[10px] font-bold text-gray-500 uppercase block">Audit Vectors Checked</span>
              <ul className="space-y-1 text-gray-400 list-disc list-inside">
                <li>Billing deviation: <span className="text-rose-400 font-semibold">{flaggedItemsCount} items flagged</span></li>
                <li>Blockchain state: <span className="text-gray-200">{claim.blockchain_verified ? 'Intact record' : 'Unsubmitted'}</span></li>
                <li>Accreditation status: <span className="text-gray-200">Hospital Node Checked</span></li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default FraudCaseInvestigation;
