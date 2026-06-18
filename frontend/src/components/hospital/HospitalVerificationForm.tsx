import React, { useState } from 'react';
import { UploadCloud, CheckCircle, ShieldAlert, FileCheck, Hash, Award } from 'lucide-react';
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
      {/* Header */}
      <div className="flex justify-between items-center pb-3" style={{ borderBottom: '2px solid var(--border)' }}>
        <div>
          <h4 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Accreditation & Verification</h4>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>Submit license documents to get verified status</p>
        </div>
        <span
          className={`badge ${isVerified ? 'badge-success' : 'badge-danger'}`}
          style={{ animation: !isVerified ? 'soft-pulse 2s ease-in-out infinite' : 'none' }}
        >
          {isVerified
            ? <><CheckCircle style={{ width: '0.7rem', height: '0.7rem' }} /> Verified</>
            : <><ShieldAlert style={{ width: '0.7rem', height: '0.7rem' }} /> Required</>
          }
        </span>
      </div>

      {isVerified ? (
        <div
          className="flex flex-col items-center justify-center p-8 text-center rounded-xl gap-3"
          style={{ background: 'rgba(16,185,129,0.05)', border: '1px solid rgba(16,185,129,0.15)' }}
        >
          <FileCheck style={{ width: '3rem', height: '3rem', color: '#10b981' }} />
          <div>
            <h5 className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>Identity Verified</h5>
            <p className="text-xs mt-1.5 max-w-xs" style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              <strong style={{ color: 'var(--text-primary)' }}>{hospitalName}</strong> is a verified provider.
              All submitted claims carry reduced base fraud scores.
            </p>
          </div>
          <span className="badge badge-success" style={{ fontSize: '0.6rem' }}>Blockchain Anchored</span>
        </div>
      ) : (
        <form onSubmit={handleApply} className="space-y-4">
          {/* Warning banner */}
          <div
            className="flex items-start gap-3 p-3.5 rounded-xl text-xs"
            style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.18)', color: '#f87171' }}
          >
            <ShieldAlert style={{ width: '1rem', height: '1rem', flexShrink: 0, marginTop: '0.05rem' }} />
            <span style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              Unverified nodes carry a <strong style={{ color: '#f87171' }}>+0.30 fraud score penalty</strong> on all submitted claims.
              Submit valid license documents to remove this flag.
            </span>
          </div>

          {/* Form Section */}
          <div className="form-section">
            <div className="form-section-title">
              <Award style={{ width: '0.8rem', height: '0.8rem' }} /> License Information
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="form-group">
                <label className="form-label">
                  <Hash style={{ width: '0.7rem', height: '0.7rem' }} />
                  Medical License ID <span className="label-required">*</span>
                </label>
                <input
                  type="text"
                  value={licenseId}
                  onChange={(e) => setLicenseId(e.target.value)}
                  placeholder="e.g. LIC-HS-99812"
                  className="form-input"
                />
              </div>
              <div className="form-group">
                <label className="form-label">
                  <Award style={{ width: '0.7rem', height: '0.7rem' }} />
                  Accreditation Body <span className="label-required">*</span>
                </label>
                <input
                  type="text"
                  value={accreditation}
                  onChange={(e) => setAccreditation(e.target.value)}
                  placeholder="e.g. JCI, NABH..."
                  className="form-input"
                />
              </div>
            </div>
          </div>

          {/* Document Upload */}
          <div className="form-section">
            <div className="form-section-title">
              <UploadCloud style={{ width: '0.8rem', height: '0.8rem' }} /> Certificate Upload
            </div>
            <div className="form-group">
              <label className="form-label">Certificates <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>(PDF / JPG / PNG)</span></label>
              <div className="drop-zone">
                <input type="file" multiple onChange={handleFileUpload} />
                <UploadCloud style={{ width: '1.75rem', height: '1.75rem', color: 'var(--text-muted)' }} />
                <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>Click or drag to attach files</span>
                <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>License, Accreditation Certificate, Registration</span>
              </div>
              {files.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3">
                  {files.map((file, i) => (
                    <span
                      key={i}
                      className="badge badge-neutral"
                      style={{ fontSize: '0.65rem', gap: '0.3rem' }}
                    >
                      <FileCheck style={{ width: '0.65rem', height: '0.65rem', color: '#34d399' }} />
                      {file}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn btn-primary w-full"
          >
            {isSubmitting ? 'Uploading & Submitting...' : 'Submit Verification Request'}
          </button>
        </form>
      )}
    </div>
  );
};
export default HospitalVerificationForm;
