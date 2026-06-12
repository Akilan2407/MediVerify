import React from 'react';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
import { Claim } from '../../types';

interface BillValidationReportProps {
  claims: Claim[];
  pricingMap: Record<string, number>;
}

export const BillValidationReport: React.FC<BillValidationReportProps> = ({ claims, pricingMap }) => {
  const flaggedItems: any[] = [];
  claims.forEach((claim) => {
    if (claim.items) {
      claim.items.forEach((item) => {
        if (!item.is_validated) {
          flaggedItems.push({
            claim_number: claim.claim_number, patient_name: claim.patient_name || claim.patient_id,
            item_name: item.bill_item_name, unit_price: item.unit_price, deviation: item.price_deviation,
            standard_price: pricingMap[item.bill_item_name] || (item.unit_price / (1 + item.price_deviation / 100))
          });
        }
      });
    }
  });

  return (
    <div className="card space-y-4">
      <div className="flex justify-between items-center pb-2" style={{ borderBottom: '1px solid var(--border)' }}>
        <h4 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Bill Validation Alerts</h4>
        <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full font-semibold border ${
          flaggedItems.length > 0
            ? 'bg-rose-500/10 text-rose-400 border-rose-500/25 animate-pulse'
            : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25'
        }`}>
          {flaggedItems.length > 0 ? (<><AlertTriangle className="w-3.5 h-3.5" /> {flaggedItems.length} Flagged</>) : (<><ShieldCheck className="w-3.5 h-3.5" /> Clean</>)}
        </span>
      </div>

      {flaggedItems.length > 0 ? (
        <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--border)' }}>
          <table className="w-full text-left text-xs">
            <thead>
              <tr style={{ background: 'var(--bg-elevated)', color: 'var(--text-secondary)', borderBottom: '1px solid var(--border)' }}>
                <th className="p-3 text-[10px] font-semibold uppercase">Claim</th>
                <th className="p-3 text-[10px] font-semibold uppercase">Patient</th>
                <th className="p-3 text-[10px] font-semibold uppercase">Item</th>
                <th className="p-3 text-[10px] font-semibold uppercase text-right">Provider Price</th>
                <th className="p-3 text-[10px] font-semibold uppercase text-right">Standard</th>
                <th className="p-3 text-[10px] font-semibold uppercase text-right text-rose-400">Deviation</th>
              </tr>
            </thead>
            <tbody>
              {flaggedItems.map((item, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td className="p-3 font-semibold" style={{ color: 'var(--text-primary)' }}>{item.claim_number}</td>
                  <td className="p-3 truncate max-w-[120px]" style={{ color: 'var(--text-secondary)' }}>{item.patient_name}</td>
                  <td className="p-3" style={{ color: 'var(--text-secondary)' }}>{item.item_name}</td>
                  <td className="p-3 text-right font-mono" style={{ color: 'var(--text-primary)' }}>${item.unit_price.toFixed(2)}</td>
                  <td className="p-3 text-right font-mono" style={{ color: 'var(--text-secondary)' }}>${item.standard_price.toFixed(2)}</td>
                  <td className="p-3 text-right text-rose-400 font-bold font-mono">+{item.deviation}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-xs py-3 text-center italic" style={{ color: 'var(--text-secondary)' }}>
          No items exceeding 30% margin threshold.
        </p>
      )}
    </div>
  );
};
export default BillValidationReport;
