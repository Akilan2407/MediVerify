import React from 'react';
import { Check, X, ShieldCheck, FileText, Clock } from 'lucide-react';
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
      {/* Header */}
      <div className="flex justify-between items-center pb-3" style={{ borderBottom: '2px solid var(--border)' }}>
        <div>
          <h4 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Verification Queue</h4>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>Review and approve hospital accreditation requests</p>
        </div>
        <span
          className="badge"
          style={{
            background: pendingHospitals.length > 0 ? 'rgba(245,158,11,0.12)' : 'rgba(16,185,129,0.12)',
            color: pendingHospitals.length > 0 ? '#fbbf24' : '#34d399',
            borderColor: pendingHospitals.length > 0 ? 'rgba(245,158,11,0.25)' : 'rgba(16,185,129,0.25)',
          }}
        >
          <Clock style={{ width: '0.65rem', height: '0.65rem' }} />
          {pendingHospitals.length} Awaiting
        </span>
      </div>

      {pendingHospitals.length > 0 ? (
        <div className="pro-table-wrap" style={{ overflowX: 'auto' }}>
          <table className="pro-table" style={{ minWidth: '560px' }}>
            <thead>
              <tr>
                <th>User ID</th>
                <th>Hospital / Clinic</th>
                <th>Email</th>
                <th className="col-center">Documents</th>
                <th className="col-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pendingHospitals.map((h) => (
                <tr key={h.user_id}>
                  <td className="col-mono" style={{ fontSize: '0.72rem' }}>
                    {h.user_id.slice(0, 12)}…
                  </td>
                  <td className="col-bold">{h.full_name}</td>
                  <td className="col-mono" style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    {h.email}
                  </td>
                  <td className="col-center">
                    <div
                      className="inline-flex items-center gap-1.5 cursor-pointer hover:opacity-80 transition"
                      style={{ color: '#60a5fa', fontSize: '0.75rem', fontWeight: 500 }}
                    >
                      <FileText style={{ width: '0.85rem', height: '0.85rem' }} />
                      <span style={{ textDecoration: 'underline' }}>licence.pdf</span>
                    </div>
                  </td>
                  <td className="col-center">
                    <div className="flex gap-2 justify-center items-center">
                      <button
                        onClick={() => handleReject(h.user_id)}
                        className="p-1.5 rounded-lg border transition cursor-pointer"
                        style={{ background: 'rgba(239,68,68,0.08)', borderColor: 'rgba(239,68,68,0.22)', color: '#f87171' }}
                        title="Decline"
                      >
                        <X style={{ width: '0.9rem', height: '0.9rem' }} />
                      </button>
                      <button
                        onClick={() => handleApprove(h.user_id)}
                        className="p-1.5 rounded-lg border transition cursor-pointer"
                        style={{ background: 'rgba(16,185,129,0.08)', borderColor: 'rgba(16,185,129,0.22)', color: '#34d399' }}
                        title="Approve"
                      >
                        <Check style={{ width: '0.9rem', height: '0.9rem' }} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div
          className="flex flex-col items-center justify-center p-8 text-center rounded-xl gap-3"
          style={{ background: 'rgba(16,185,129,0.04)', border: '1px solid rgba(16,185,129,0.12)' }}
        >
          <ShieldCheck style={{ width: '2.5rem', height: '2.5rem', color: 'rgba(16,185,129,0.5)' }} />
          <div>
            <p className="text-sm font-semibold" style={{ color: '#34d399' }}>All Clear</p>
            <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>All providers are verified. No pending requests.</p>
          </div>
        </div>
      )}
    </div>
  );
};
export default VerificationQueue;
