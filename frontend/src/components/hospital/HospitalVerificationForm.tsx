import React, { useState } from 'react';
import { UploadCloud, CheckCircle, ShieldAlert, FileCheck } from 'lucide-react';
import { toast } from 'react-toastify';

interface HospitalVerificationFormProps {
  hospitalName: string;
  isVerified: boolean;
  onSubmitVerification: () => void;
}

export const HospitalVerificationForm: React.FC<HospitalVerificationFormProps> = ({
  hospitalName,
  isVerified,
  onSubmitVerification,
}) => {
  const [licenseId, setLicenseId] = useState('LIC-HS-99812');
  const [accreditation, setAccreditation] = useState('Joint Commission International (JCI)');
  const [files, setFiles] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const names = Array.from(e.target.files).map(f => f.name);
      setFiles([...files, ...names]);
      toast.success('Accreditation certificate uploaded and encrypted');
    }
  };

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (files.length === 0) {
      toast.warning('Please upload at least one accreditation document.');
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      toast.success('Verification materials submitted to System Admin Queue.');
      onSubmitVerification(); // simulate verification in the UI
    }, 1500);
  };

  return (
    <div className="bg-gray-900/40 border border-white/5 rounded-2xl p-5 backdrop-blur-md space-y-4">
      <div className="flex justify-between items-center pb-2 border-b border-white/5">
        <h4 className="text-sm font-bold text-gray-200">Accreditation & Node Verification</h4>
        <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full font-semibold border ${
          isVerified 
            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25' 
            : 'bg-rose-500/10 text-rose-400 border-rose-500/25 animate-pulse'
        }`}>
          {isVerified ? (
            <>
              <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> Trust Verified Node
            </>
          ) : (
            <>
              <ShieldAlert className="w-3.5 h-3.5 text-rose-400" /> Trust Verification Required
            </>
          )}
        </span>
      </div>

      {isVerified ? (
        <div className="flex flex-col items-center justify-center p-6 text-center bg-emerald-500/[0.02] border border-emerald-500/10 rounded-xl">
          <FileCheck className="w-12 h-12 text-emerald-500 mb-3" />
          <h5 className="font-semibold text-sm text-gray-200">Cryptographic Identity Clear</h5>
          <p className="text-xs text-gray-500 mt-1 max-w-[280px]">
            {hospitalName} is verified. All submitted claims carry cryptographic validations and low fraud base ratings.
          </p>
        </div>
      ) : (
        <form onSubmit={handleApply} className="space-y-4">
          <p className="text-xs text-gray-400 leading-relaxed leading-4">
            Unverified nodes carry a <span className="text-red-400 font-semibold">+0.30 fraud index loading penalty</span>. Submit medical licenses to verify this node.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="flex flex-col gap-1.5">
              <label className="text-gray-500 font-semibold uppercase">Medical License ID</label>
              <input
                type="text"
                value={licenseId}
                onChange={(e) => setLicenseId(e.target.value)}
                className="bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-gray-300 focus:outline-none focus:border-blue-500"
              />
            </div>
            
            <div className="flex flex-col gap-1.5">
              <label className="text-gray-500 font-semibold uppercase">Accreditation Body</label>
              <input
                type="text"
                value={accreditation}
                onChange={(e) => setAccreditation(e.target.value)}
                className="bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-gray-300 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gray-400 uppercase">Acreditation Certificates (PDF/Images)</label>
            <div className="border border-dashed border-white/10 hover:border-white/20 rounded-xl p-4 flex flex-col items-center justify-center bg-black/10 relative">
              <input
                type="file"
                multiple
                onChange={handleFileUpload}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <UploadCloud className="w-6 h-6 text-gray-500 mb-1" />
              <span className="text-xs font-semibold text-gray-300">Click to attach accreditation files</span>
            </div>
            {files.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-1">
                {files.map((file, i) => (
                  <span key={i} className="text-[10px] bg-white/5 border border-white/5 px-2 py-0.5 rounded text-gray-400">
                    {file}
                  </span>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full text-xs font-semibold py-2 rounded-lg bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white transition flex items-center justify-center gap-1.5"
          >
            {isSubmitting ? 'Uploading Credentials...' : 'Submit Verification Request'}
          </button>
        </form>
      )}
    </div>
  );
};
export default HospitalVerificationForm;
