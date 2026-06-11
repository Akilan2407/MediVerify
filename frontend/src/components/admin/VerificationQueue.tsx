import React from 'react';
import { Check, X, ShieldCheck, FileText } from 'lucide-react';
import { User } from '../../types';
import { toast } from 'react-toastify';

interface VerificationQueueProps {
  pendingHospitals: User[];
  onApproveHospital: (hospitalId: string) => void;
}

export const VerificationQueue: React.FC<VerificationQueueProps> = ({
  pendingHospitals,
  onApproveHospital,
}) => {
  const handleApprove = (hId: string) => {
    onApproveHospital(hId);
    toast.success(`Hospital provider verified: ${hId}`);
  };

  const handleReject = (hId: string) => {
    toast.warn(`Verification rejected for ${hId}`);
  };

  return (
    <div className="bg-gray-900/40 border border-white/5 rounded-2xl p-5 backdrop-blur-md space-y-4">
      <div className="flex justify-between items-center pb-2 border-b border-white/5">
        <h4 className="text-sm font-bold text-gray-200">Pending Clinic Verification Queue</h4>
        <span className="text-[10px] text-gray-500 font-mono">Awaiting Review: {pendingHospitals.length}</span>
      </div>

      {pendingHospitals.length > 0 ? (
        <div className="border border-white/5 rounded-xl overflow-hidden bg-black/10">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-white/5 text-gray-400 font-semibold uppercase tracking-wider text-[10px] border-b border-white/5">
                <th className="p-3">Provider ID</th>
                <th className="p-3">Clinic Name</th>
                <th className="p-3">Email Address</th>
                <th className="p-3">Accreditation Files</th>
                <th className="p-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono">
              {pendingHospitals.map((h) => (
                <tr key={h.user_id} className="hover:bg-white/[0.01] transition-colors">
                  <td className="p-3 font-sans font-semibold text-gray-400">{h.user_id}</td>
                  <td className="p-3 font-sans text-gray-200">{h.full_name}</td>
                  <td className="p-3 text-gray-300">{h.email}</td>
                  <td className="p-3 font-sans">
                    <div className="flex items-center gap-1.5 text-blue-400">
                      <FileText className="w-3.5 h-3.5" />
                      <span className="text-[10px] hover:underline cursor-pointer">accreditation_licence.pdf</span>
                    </div>
                  </td>
                  <td className="p-3 flex gap-2 justify-center items-center">
                    <button
                      onClick={() => handleReject(h.user_id)}
                      className="p-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/25 rounded-md transition"
                      title="Decline Application"
                    >
                      <X className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleApprove(h.user_id)}
                      className="p-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/25 rounded-md transition"
                      title="Verify and Approve"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center p-6 text-center bg-black/10 border border-white/5 rounded-xl text-gray-500 py-10">
          <ShieldCheck className="w-10 h-10 text-emerald-500/40 mb-2" />
          <p className="text-xs italic">All medical providers are currently verified.</p>
        </div>
      )}
    </div>
  );
};
export default VerificationQueue;
