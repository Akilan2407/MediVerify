import React from 'react';
import { Check, X, ShieldCheck, FileText } from 'lucide-react';
import { User } from '../../types';
import { toast } from 'react-toastify';

interface VerificationQueueProps {
  pendingHospitals: User[];
  onApproveHospital: (hospitalId: string) => void;
}

export const VerificationQueue: React.FC<VerificationQueueProps> = ({ pendingHospitals, onApproveHospital }) => {
  const handleApprove = (hId: string) => { onApproveHospital(hId); toast.success(`Verified: ${hId}`); };
  const handleReject = (hId: string) => { toast.warn(`Rejected: ${hId}`); };

  return (
    <div className="card space-y-4">
      <div className="flex justify-between items-center pb-2" style={{ borderBottom: '1px solid var(--border)' }}>
        <h4 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Verification Queue</h4>
        <span className="text-[10px] font-mono" style={{ color: 'var(--text-secondary)' }}>Awaiting: {pendingHospitals.length}</span>
      </div>

      {pendingHospitals.length > 0 ? (
        <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--border)' }}>
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr style={{ background: 'var(--bg-elevated)', color: 'var(--text-secondary)', borderBottom: '1px solid var(--border)' }}>
                <th className="p-3 text-[10px] font-semibold uppercase">ID</th>
                <th className="p-3 text-[10px] font-semibold uppercase">Clinic</th>
                <th className="p-3 text-[10px] font-semibold uppercase">Email</th>
                <th className="p-3 text-[10px] font-semibold uppercase">Files</th>
                <th className="p-3 text-[10px] font-semibold uppercase text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pendingHospitals.map((h) => (
                <tr key={h.user_id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td className="p-3 font-mono" style={{ color: 'var(--text-secondary)' }}>{h.user_id}</td>
                  <td className="p-3 font-semibold" style={{ color: 'var(--text-primary)' }}>{h.full_name}</td>
                  <td className="p-3 font-mono" style={{ color: 'var(--text-secondary)' }}>{h.email}</td>
                  <td className="p-3">
                    <div className="flex items-center gap-1.5 text-blue-400 text-[10px]">
                      <FileText className="w-3.5 h-3.5" /><span className="hover:underline cursor-pointer">licence.pdf</span>
                    </div>
                  </td>
                  <td className="p-3 flex gap-2 justify-center items-center">
                    <button onClick={() => handleReject(h.user_id)} className="p-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/25 rounded-md transition cursor-pointer" title="Decline">
                      <X className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleApprove(h.user_id)} className="p-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/25 rounded-md transition cursor-pointer" title="Approve">
                      <Check className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center p-6 text-center rounded-xl" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
          <ShieldCheck className="w-10 h-10 text-emerald-500/40 mb-2" />
          <p className="text-xs italic" style={{ color: 'var(--text-secondary)' }}>All providers are verified.</p>
        </div>
      )}
    </div>
  );
};
export default VerificationQueue;
