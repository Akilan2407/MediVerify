import React, { useState } from 'react';
import { UploadCloud, CheckCircle, ShieldAlert, FileCheck } from 'lucide-react';
import { toast } from 'react-toastify';

interface HospitalVerificationFormProps {
  hospitalName: string;
  isVerified: boolean;
  onSubmitVerification: () => void;
}

export const HospitalVerificationForm: React.FC<HospitalVerificationFormProps> = ({ hospitalName, isVerified, onSubmitVerification }) => {
  const [licenseId, setLicenseId] = useState('LIC-HS-99812');
  const [accreditation, setAccreditation] = useState('Joint Commission International (JCI)');
  const [files, setFiles] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFiles([...files, ...Array.from(e.target.files).map(f => f.name)]);
      toast.success('Certificate uploaded');
    }
  };

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (files.length === 0) { toast.warning('Upload at least one document.'); return; }
    setIsSubmitting(true);
    setTimeout(() => { setIsSubmitting(false); toast.success('Verification submitted.'); onSubmitVerification(); }, 1500);
  };

  return (
    <div className="card space-y-4">
      <div className="flex justify-between items-center pb-2" style={{ borderBottom: '1px solid var(--border)' }}>
        <h4 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Accreditation & Verification</h4>
        <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full font-semibold border ${
          isVerified ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25' : 'bg-rose-500/10 text-rose-400 border-rose-500/25 animate-pulse'
        }`}>
          {isVerified ? (<><CheckCircle className="w-3.5 h-3.5" /> Verified</>) : (<><ShieldAlert className="w-3.5 h-3.5" /> Verification Required</>)}
        </span>
      </div>

      {isVerified ? (
        <div className="flex flex-col items-center justify-center p-6 text-center rounded-xl" style={{ background: 'rgba(16,185,129,0.04)', border: '1px solid rgba(16,185,129,0.12)' }}>
          <FileCheck className="w-12 h-12 text-emerald-500 mb-3" />
          <h5 className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>Identity Verified</h5>
          <p className="text-xs mt-1 max-w-[280px]" style={{ color: 'var(--text-secondary)' }}>{hospitalName} is verified. All claims carry low fraud base ratings.</p>
        </div>
      ) : (
        <form onSubmit={handleApply} className="space-y-4">
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Unverified nodes carry a <span className="text-red-400 font-semibold">+0.30 fraud penalty</span>. Submit licenses to verify.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="flex flex-col gap-1.5">
              <label className="font-semibold uppercase" style={{ color: 'var(--text-secondary)' }}>Medical License ID</label>
              <input type="text" value={licenseId} onChange={(e) => setLicenseId(e.target.value)} className="input text-sm" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-semibold uppercase" style={{ color: 'var(--text-secondary)' }}>Accreditation Body</label>
              <input type="text" value={accreditation} onChange={(e) => setAccreditation(e.target.value)} className="input text-sm" />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold uppercase" style={{ color: 'var(--text-secondary)' }}>Certificates (PDF/Images)</label>
            <div className="rounded-xl p-4 flex flex-col items-center justify-center relative" style={{ border: '1px dashed var(--border)', background: 'var(--bg-elevated)' }}>
              <input type="file" multiple onChange={handleFileUpload} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
              <UploadCloud className="w-6 h-6 mb-1" style={{ color: 'var(--text-secondary)' }} />
              <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>Click to attach files</span>
            </div>
            {files.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-1">
                {files.map((file, i) => (
                  <span key={i} className="text-[10px] px-2 py-0.5 rounded" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>{file}</span>
                ))}
              </div>
            )}
          </div>
          <button type="submit" disabled={isSubmitting} className="btn btn-primary w-full text-xs font-semibold">
            {isSubmitting ? 'Uploading...' : 'Submit Verification Request'}
          </button>
        </form>
      )}
    </div>
  );
};
export default HospitalVerificationForm;
