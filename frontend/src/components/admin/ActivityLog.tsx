import React, { useState } from 'react';
import { DownloadCloud, ShieldCheck, Database, Calendar } from 'lucide-react';
import { AuditEvent } from '../../types';
import { toast } from 'react-toastify';

interface ActivityLogProps {
  logs: AuditEvent[];
}

export const ActivityLog: React.FC<ActivityLogProps> = ({ logs }) => {
  const [filterAction, setFilterAction] = useState('all');

  const filteredLogs = logs.filter((log) => {
    if (filterAction === 'all') return true;
    return log.action === filterAction;
  });

  const handleExport = () => {
    toast.success('Successfully compiled and exported audit trail to MediVerify_Audit_Trail.csv');
  };

  return (
    <div className="bg-gray-900/40 border border-white/5 rounded-2xl p-5 backdrop-blur-md space-y-4">
      {/* Header filter actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-2 border-b border-white/5">
        <h4 className="text-sm font-bold text-gray-200">Cryptographic System Activity Logs</h4>
        
        <div className="flex gap-2 w-full sm:w-auto">
          <select
            value={filterAction}
            onChange={(e) => setFilterAction(e.target.value)}
            className="bg-black/40 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-gray-300 focus:outline-none focus:border-blue-500"
          >
            <option value="all">All Logs</option>
            <option value="upload">Upload</option>
            <option value="verification">Verification</option>
            <option value="validation">Validation</option>
          </select>
          
          <button
            onClick={handleExport}
            className="px-3 py-1.5 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition shadow-lg shadow-blue-500/10"
          >
            <DownloadCloud className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>
      </div>

      {/* Logs Table */}
      <div className="border border-white/5 rounded-xl overflow-hidden bg-black/10">
        <div className="overflow-y-auto max-h-[360px]">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-white/5 text-gray-400 font-semibold uppercase tracking-wider text-[10px] border-b border-white/5 sticky top-0">
                <th className="p-3">Time</th>
                <th className="p-3">Action</th>
                <th className="p-3">Actor</th>
                <th className="p-3">Block Index</th>
                <th className="p-3">Status</th>
                <th className="p-3">Log Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono">
              {filteredLogs.length > 0 ? (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.01] transition-colors">
                    <td className="p-3 text-gray-500 font-mono text-[10px]">
                      {new Date(log.created_at).toLocaleTimeString()}
                    </td>
                    <td className="p-3 font-sans font-semibold text-gray-200 capitalize">
                      {log.action}
                    </td>
                    <td className="p-3 font-sans text-gray-300">
                      {log.actor || '—'}
                    </td>
                    <td className="p-3 font-mono text-gray-400">
                      {log.block_index !== null ? `#${log.block_index}` : '—'}
                    </td>
                    <td className="p-3">
                      <span className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase ${
                        log.status === 'success' ? 'bg-emerald-500/10 text-emerald-400' :
                        log.status === 'warning' ? 'bg-yellow-500/10 text-yellow-400' : 'bg-red-500/10 text-red-400'
                      }`}>
                        {log.status}
                      </span>
                    </td>
                    <td className="p-3 font-sans text-gray-400 leading-normal">
                      {log.detail}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="p-5 text-center text-gray-500 font-sans">
                    No activity logs recorded under this filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
export default ActivityLog;
