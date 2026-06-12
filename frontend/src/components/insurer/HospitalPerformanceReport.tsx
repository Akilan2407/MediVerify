import React from 'react';
import { Activity } from 'lucide-react';
import { HospitalPerformanceRow } from '../../types';

interface HospitalPerformanceReportProps { performanceData: HospitalPerformanceRow[]; }

export const HospitalPerformanceReport: React.FC<HospitalPerformanceReportProps> = ({ performanceData }) => {
  return (
    <div className="card space-y-4">
      <div className="flex justify-between items-center pb-2" style={{ borderBottom: '1px solid var(--border)' }}>
        <h4 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Clinical Providers Risk Summary</h4>
        <span className="flex items-center gap-1 text-[10px] bg-blue-500/10 text-blue-400 border border-blue-500/15 px-2 py-0.5 rounded font-mono">
          <Activity className="w-3.5 h-3.5" /> Performance Auditing
        </span>
      </div>
      <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--border)' }}>
        <table className="w-full text-left text-xs">
          <thead>
            <tr style={{ background: 'var(--bg-elevated)', color: 'var(--text-secondary)', borderBottom: '1px solid var(--border)' }}>
              <th className="p-3 text-[10px] font-semibold uppercase">Hospital</th>
              <th className="p-3 text-[10px] font-semibold uppercase text-center">Claims</th>
              <th className="p-3 text-[10px] font-semibold uppercase text-center">Approved %</th>
              <th className="p-3 text-[10px] font-semibold uppercase text-center">Rejected %</th>
              <th className="p-3 text-[10px] font-semibold uppercase text-center text-red-400">Fraud %</th>
              <th className="p-3 text-[10px] font-semibold uppercase text-right">Avg Risk</th>
            </tr>
          </thead>
          <tbody>
            {performanceData.length > 0 ? performanceData.map((row) => {
              const total = row.total_claims || 1;
              return (
                <tr key={row.hospital_id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td className="p-3 font-semibold" style={{ color: 'var(--text-primary)' }}>{row.hospital_name}</td>
                  <td className="p-3 text-center font-mono" style={{ color: 'var(--text-secondary)' }}>{row.total_claims}</td>
                  <td className="p-3 text-center text-emerald-400 font-mono">{Math.round((row.approved_claims / total) * 100)}%</td>
                  <td className="p-3 text-center font-mono" style={{ color: 'var(--text-secondary)' }}>{Math.round((row.rejected_claims / total) * 100)}%</td>
                  <td className="p-3 text-center text-rose-400 font-bold font-mono">{Math.round((row.fraud_claims / total) * 100)}%</td>
                  <td className="p-3 text-right font-bold font-mono">
                    <span className={row.avg_fraud_score > 0.6 ? 'text-red-400' : ''}
                      style={row.avg_fraud_score <= 0.6 ? { color: 'var(--text-primary)' } : undefined}>
                      {Math.round(row.avg_fraud_score * 100)}%
                    </span>
                  </td>
                </tr>
              );
            }) : (
              <tr><td colSpan={6} className="p-5 text-center" style={{ color: 'var(--text-secondary)' }}>No provider records.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
export default HospitalPerformanceReport;
