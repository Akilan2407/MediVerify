import React from 'react';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
import { Claim } from '../../types';

interface BillValidationReportProps {
  claims: Claim[];
  pricingMap: Record<string, number>;
}

export const BillValidationReport: React.FC<BillValidationReportProps> = ({
  claims,
  pricingMap,
}) => {
  // Extract all flagged bill items from claims list
  const flaggedItems: any[] = [];
  
  claims.forEach((claim) => {
    if (claim.items) {
      claim.items.forEach((item) => {
        if (!item.is_validated) {
          flaggedItems.push({
            claim_id: claim.claim_id,
            claim_number: claim.claim_number,
            patient_name: claim.patient_name || claim.patient_id,
            item_name: item.bill_item_name,
            category: item.bill_category,
            unit_price: item.unit_price,
            deviation: item.price_deviation,
            standard_price: pricingMap[item.bill_item_name] || (item.unit_price / (1 + item.price_deviation / 100))
          });
        }
      });
    }
  });

  return (
    <div className="bg-gray-900/40 border border-white/5 rounded-2xl p-5 backdrop-blur-md space-y-4">
      <div className="flex justify-between items-center pb-2 border-b border-white/5">
        <h4 className="text-sm font-bold text-gray-200">Bill Invoicing Validation Alerts</h4>
        <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full font-semibold border ${
          flaggedItems.length > 0 
            ? 'bg-rose-500/10 text-rose-400 border-rose-500/25 animate-pulse' 
            : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
        }`}>
          {flaggedItems.length > 0 ? (
            <>
              <AlertTriangle className="w-3.5 h-3.5 text-rose-400" /> {flaggedItems.length} Flagged Item(s)
            </>
          ) : (
            <>
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Billing Audit Clean
            </>
          )}
        </span>
      </div>

      {flaggedItems.length > 0 ? (
        <div className="border border-white/5 rounded-xl overflow-hidden bg-black/10">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-white/5 text-gray-400 text-[10px] font-semibold uppercase tracking-wider border-b border-white/5">
                <th className="p-3">Claim</th>
                <th className="p-3">Patient</th>
                <th className="p-3">Billing Item</th>
                <th className="p-3 text-right">Provider Price</th>
                <th className="p-3 text-right">Standard Price</th>
                <th className="p-3 text-right text-rose-400">Deviation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono">
              {flaggedItems.map((item, idx) => (
                <tr key={idx} className="hover:bg-white/[0.01]">
                  <td className="p-3 font-sans font-semibold text-gray-300">{item.claim_number}</td>
                  <td className="p-3 font-sans text-gray-300 truncate max-w-[120px]" title={item.patient_name}>{item.patient_name}</td>
                  <td className="p-3 font-sans text-gray-400">{item.item_name}</td>
                  <td className="p-3 text-right text-gray-300">${item.unit_price.toFixed(2)}</td>
                  <td className="p-3 text-right text-gray-500">${item.standard_price.toFixed(2)}</td>
                  <td className="p-3 text-right text-rose-400 font-bold">+{item.deviation}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-xs text-gray-500 py-3 text-center italic">
          No medical items detected exceeding reference price lists by the 30% margin threshold.
        </p>
      )}
    </div>
  );
};
export default BillValidationReport;
