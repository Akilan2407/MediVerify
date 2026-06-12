import React, { useState } from 'react';
import { DownloadCloud } from 'lucide-react';
import { AuditEvent } from '../../types';
import { toast } from 'react-toastify';

interface ActivityLogProps { logs: AuditEvent[]; }

export const ActivityLog: React.FC<ActivityLogProps> = ({ logs }) => {
  const [filterAction, setFilterAction] = useState('all');
  const filteredLogs = logs.filter(log => filterAction === 'all' || log.action === filterAction);

  return (
    <div className="card space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-2" style={{ borderBottom: '1px solid var(--border)' }}>
        <h4 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>System Activity Logs</h4>
        <div className="flex gap-2 w-full sm:w-auto">
          <select value={filterAction} onChange={(e) => setFilterAction(e.target.value)} className="input text-xs" style={{ width: 'auto' }}>
            <option value="all">All Logs</option><option value="upload">Upload</option>
            <option value="verification">Verification</option><option value="validation">Validation</option>
          </select>
          <button onClick={() => toast.success('Exported audit trail.')} className="btn btn-primary text-xs font-semibold gap-1" style={{ padding: '0.35rem 0.75rem' }}>
            <DownloadCloud className="w-3.5 h-3.5" /> Export
          </button>
        </div>
      </div>

      <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--border)' }}>
        <div className="overflow-y-auto max-h-[360px]">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr style={{ background: 'var(--bg-elevated)', color: 'var(--text-secondary)', borderBottom: '1px solid var(--border)' }}>
                <th className="p-3 text-[10px] font-semibold uppercase sticky top-0" style={{ background: 'var(--bg-elevated)' }}>Time</th>
                <th className="p-3 text-[10px] font-semibold uppercase sticky top-0" style={{ background: 'var(--bg-elevated)' }}>Action</th>
                <th className="p-3 text-[10px] font-semibold uppercase sticky top-0" style={{ background: 'var(--bg-elevated)' }}>Actor</th>
                <th className="p-3 text-[10px] font-semibold uppercase sticky top-0" style={{ background: 'var(--bg-elevated)' }}>Block</th>
                <th className="p-3 text-[10px] font-semibold uppercase sticky top-0" style={{ background: 'var(--bg-elevated)' }}>Status</th>
                <th className="p-3 text-[10px] font-semibold uppercase sticky top-0" style={{ background: 'var(--bg-elevated)' }}>Detail</th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.length > 0 ? filteredLogs.map((log) => (
                <tr key={log.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td className="p-3 font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>{new Date(log.created_at).toLocaleTimeString()}</td>
                  <td className="p-3 font-semibold capitalize" style={{ color: 'var(--text-primary)' }}>{log.action}</td>
                  <td className="p-3" style={{ color: 'var(--text-secondary)' }}>{log.actor || '—'}</td>
                  <td className="p-3 font-mono" style={{ color: 'var(--text-secondary)' }}>{log.block_index !== null ? `#${log.block_index}` : '—'}</td>
                  <td className="p-3">
                    <span className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase ${
                      log.status === 'success' ? 'bg-emerald-500/10 text-emerald-400' :
                      log.status === 'warning' ? 'bg-yellow-500/10 text-yellow-400' : 'bg-red-500/10 text-red-400'
                    }`}>{log.status}</span>
                  </td>
                  <td className="p-3 leading-normal" style={{ color: 'var(--text-secondary)' }}>{log.detail}</td>
                </tr>
              )) : (
                <tr><td colSpan={6} className="p-5 text-center" style={{ color: 'var(--text-secondary)' }}>No logs match filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
export default ActivityLog;
