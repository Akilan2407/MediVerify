import React from 'react';
import { FileText, Download, ShieldCheck, Database } from 'lucide-react';
import { toast } from 'react-toastify';

interface Document {
  name: string;
  size: string;
  cid: string;
  uploadedAt: string;
}

export const DocumentGallery: React.FC = () => {
  const documents: Document[] = [
    { name: 'MRI_Scan_Knee_Report.pdf', size: '2.4 MB', cid: 'QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco', uploadedAt: '2026-06-08' },
    { name: 'Physiotherapy_Referral_Invoice.pdf', size: '850 KB', cid: 'QmTY1Yd8P93Y1gD3N6V5Q2pZ7oW6bL5hD4kM1qT8sR9uio', uploadedAt: '2026-06-09' },
    { name: 'Lab_Report_Blood_Panel.pdf', size: '1.2 MB', cid: 'QmP1iT9sR8qT7sW6bL5hD4kM2pZ3Y1gD4nK5Q2oW6bL7vc', uploadedAt: '2026-06-10' },
  ];

  const handleDownload = (docName: string) => {
    toast.info(`Initiating secure download for ${docName} from IPFS node...`);
  };

  return (
    <div className="card space-y-4">
      <div className="flex justify-between items-center pb-2" style={{ borderBottom: '1px solid var(--border)' }}>
        <h4 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>IPFS Document Storage Gateway</h4>
        <span className="flex items-center gap-1 text-[10px] bg-blue-500/10 text-blue-400 border border-blue-500/15 px-2 py-0.5 rounded font-mono">
          <Database className="w-3 h-3" /> Pinning Active
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {documents.map((doc, idx) => (
          <div
            key={idx}
            className="card flex flex-col justify-between gap-3 hover:translate-y-[-2px] transition duration-200"
          >
            <div className="flex items-start gap-2.5">
              <div className="p-2 bg-blue-500/10 rounded-lg text-blue-400">
                <FileText className="w-5 h-5" />
              </div>
              <div className="overflow-hidden">
                <h5 className="font-semibold text-sm truncate" style={{ color: 'var(--text-primary)' }} title={doc.name}>{doc.name}</h5>
                <span className="text-[10px] font-mono" style={{ color: 'var(--text-secondary)' }}>{doc.size}</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex flex-col gap-0.5 p-1.5 rounded-lg text-[9px] font-mono break-all" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                <span className="font-sans font-semibold text-[8px] uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>IPFS CID</span>
                {doc.cid}
              </div>
              <div className="flex justify-between items-center text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                <span>Uploaded: {doc.uploadedAt}</span>
                <span className="flex items-center gap-0.5 text-emerald-400 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5" /> Immutable
                </span>
              </div>
            </div>

            <button
              onClick={() => handleDownload(doc.name)}
              className="btn-secondary w-full text-xs font-semibold gap-1.5 flex items-center justify-center"
              style={{ padding: '0.4rem 0.75rem', borderRadius: '8px', cursor: 'pointer' }}
            >
              <Download className="w-3.5 h-3.5" /> Download File
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
export default DocumentGallery;
