import React from 'react';
import { ShieldAlert, Activity } from 'lucide-react';
import { HospitalPerformanceRow } from '../../types';

interface HospitalPerformanceReportProps {
  performanceData: HospitalPerformanceRow[];
}

export const HospitalPerformanceReport: React.FC<HospitalPerformanceReportProps> = ({
  performanceData,
}) => {
  return (
    <div className="bg-gray-900/40 border border-white/5 rounded-2xl p-5 backdrop-blur-md space-y-4">
      <div className="flex justify-between items-center pb-2 border-b border-white/5">
        <h4 className="text-sm font-bold text-gray-200">Clinical Providers Risk Summary</h4>
        <span className="flex items-center gap-1 text-[10px] bg-blue-500/10 text-blue-400 border border-blue-500/15 px-2 py-0.5 rounded font-mono">
          <Activity className="w-3.5 h-3.5" /> Performance Auditing
        </span>
      </div>

      <div className="border border-white/5 rounded-xl overflow-hidden bg-black/10">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="bg-white/5 text-gray-400 text-[10px] font-semibold uppercase tracking-wider border-b border-white/5">
              <th className="p-3">Hospital Provider</th>
              <th className="p-3 text-center">Billed Claims</th>
              <th className="p-3 text-center">Approved %</th>
              <th className="p-3 text-center">Rejected %</th>
              <th className="p-3 text-center text-red-400">Fraud Flag %</th>
              <th className="p-3 text-right">Avg Risk Index</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 font-mono">
            {performanceData.length > 0 ? (
              performanceData.map((row) => {
                const total = row.total_claims || 1;
                const approvedPct = Math.round((row.approved_claims / total) * 100);
                const rejectedPct = Math.round((row.rejected_claims / total) * 100);
                const fraudPct = Math.round((row.fraud_claims / total) * 100);
                
                return (
                  <tr key={row.hospital_id} className="hover:bg-white/[0.01]">
                    <td className="p-3 font-sans font-semibold text-gray-200">{row.hospital_name}</td>
                    <td className="p-3 text-center text-gray-400">{row.total_claims}</td>
                    <td className="p-3 text-center text-emerald-400">{approvedPct}%</td>
                    <td className="p-3 text-center text-gray-500">{rejectedPct}%</td>
                    <td className="p-3 text-center text-rose-400 font-bold">{fraudPct}%</td>
                    <td className="p-3 text-right font-bold">
                      <span className={row.avg_fraud_score > 0.6 ? 'text-red-400' : 'text-gray-300'}>
                        {Math.round(row.avg_fraud_score * 100)}%
                      </span>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={6} className="p-5 text-center text-gray-500 font-sans">
                  No medical provider records registered.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
export default HospitalPerformanceReport;
