import React, { useState } from 'react';
import { FileSpreadsheet, Play, AlertCircle, CheckCircle } from 'lucide-react';
import { toast } from 'react-toastify';
import { useSubmitClaim } from '../../hooks/useClaims';

interface BatchClaimSubmissionProps {
  hospitalId: string;
  onSuccess: () => void;
}

export const BatchClaimSubmission: React.FC<BatchClaimSubmissionProps> = ({ hospitalId, onSuccess }) => {
  const submitClaimMutation = useSubmitClaim();
  const [csvText, setCsvText] = useState<string>(
    `patient@healthclaim.com,Diagnostics,MRI Scan,1,1400.00\npatient@healthclaim.com,Pharmacy,Insulin Supply,2,220.00\npatient@healthclaim.com,Consultation,General Physician Visit,1,180.00`
  );
  const [parsedClaims, setParsedClaims] = useState<any[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleParse = () => {
    try {
      const lines = csvText.trim().split('\n');
      const tempClaims: any[] = [];
      lines.forEach((line, index) => {
        const parts = line.split(',');
        if (parts.length < 5) return;
        const [patient_id, category, item_name, qtyStr, priceStr] = parts.map(p => p.trim());
        const quantity = parseInt(qtyStr) || 1;
        const unit_price = parseFloat(priceStr) || 0.0;
        tempClaims.push({ rowNum: index + 1, patient_id, bill_category: category, bill_item_name: item_name, quantity, unit_price, total_price: quantity * unit_price, status: 'ready' });
      });
      if (tempClaims.length === 0) { toast.warning('No valid rows detected.'); } else {
        setParsedClaims(tempClaims);
        toast.success(`Parsed ${tempClaims.length} items from CSV.`);
      }
    } catch { toast.error('Parsing failed.'); }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const reader = new FileReader();
      reader.onload = (event) => { setCsvText(event.target?.result as string); toast.info('File loaded.'); };
      reader.readAsText(e.target.files[0]);
    }
  };

  const executeBatchSubmit = async () => {
    if (parsedClaims.length === 0) { toast.error('No parsed claims.'); return; }
    setIsProcessing(true);
    let successCount = 0;
    const updated = [...parsedClaims];
    for (let i = 0; i < updated.length; i++) {
      updated[i].status = 'loading'; setParsedClaims([...updated]);
      try {
        await submitClaimMutation.mutateAsync({ patient_id: updated[i].patient_id, hospital_id: hospitalId, total_amount: updated[i].total_price, bill_items: [{ bill_category: updated[i].bill_category, bill_item_name: updated[i].bill_item_name, quantity: updated[i].quantity, unit_price: updated[i].unit_price, total_price: updated[i].total_price }] });
        updated[i].status = 'success'; successCount++;
      } catch { updated[i].status = 'error'; }
      setParsedClaims([...updated]);
    }
    setIsProcessing(false);
    toast.success(`Batch complete! ${successCount}/${parsedClaims.length} loaded.`);
    if (successCount > 0) onSuccess();
  };

  return (
    <div className="card space-y-5">
      <div className="flex justify-between items-center pb-2" style={{ borderBottom: '1px solid var(--border)' }}>
        <h4 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Bulk Claim Ingestion (CSV)</h4>
        <span className="text-[10px] font-mono" style={{ color: 'var(--text-secondary)' }}>Format: email,category,name,qty,price</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Input */}
        <div className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold uppercase" style={{ color: 'var(--text-secondary)' }}>Input CSV Records</span>
            <textarea value={csvText} onChange={(e) => setCsvText(e.target.value)} rows={6} className="input text-xs font-mono" />
          </div>
          <div className="flex gap-3 items-center">
            <div className="flex-1 rounded-xl p-3 flex flex-col items-center justify-center relative cursor-pointer" style={{ border: '1px dashed var(--border)', background: 'var(--bg-elevated)' }}>
              <input type="file" accept=".csv,.txt" onChange={handleFileUpload} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
              <FileSpreadsheet className="w-5 h-5 mb-1" style={{ color: 'var(--text-secondary)' }} />
              <span className="text-[10px] font-semibold" style={{ color: 'var(--text-primary)' }}>Drag or click CSV</span>
            </div>
            <button onClick={handleParse} className="btn btn-primary text-xs font-semibold" style={{ background: 'rgba(59,130,246,0.1)', color: '#3b82f6', border: '1px solid rgba(59,130,246,0.25)' }}>
              Parse Records
            </button>
          </div>
        </div>

        {/* Preview */}
        <div className="rounded-xl overflow-hidden flex flex-col justify-between" style={{ border: '1px solid var(--border)', maxHeight: '280px' }}>
          <div className="overflow-y-auto flex-1">
            <table className="w-full text-left text-xs">
              <thead>
                <tr style={{ background: 'var(--bg-elevated)', color: 'var(--text-secondary)', borderBottom: '1px solid var(--border)' }}>
                  <th className="p-2.5 text-[10px] font-semibold uppercase">Row</th>
                  <th className="p-2.5 text-[10px] font-semibold uppercase">Patient</th>
                  <th className="p-2.5 text-[10px] font-semibold uppercase">Item</th>
                  <th className="p-2.5 text-[10px] font-semibold uppercase text-right">Total</th>
                  <th className="p-2.5 text-[10px] font-semibold uppercase text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {parsedClaims.length > 0 ? parsedClaims.map((claim, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td className="p-2.5 font-mono" style={{ color: 'var(--text-secondary)' }}>#{claim.rowNum}</td>
                    <td className="p-2.5 truncate max-w-[120px]" style={{ color: 'var(--text-primary)' }}>{claim.patient_id}</td>
                    <td className="p-2.5" style={{ color: 'var(--text-primary)' }}>{claim.bill_item_name}</td>
                    <td className="p-2.5 text-right font-mono" style={{ color: 'var(--text-secondary)' }}>${claim.total_price.toFixed(2)}</td>
                    <td className="p-2.5 text-center">
                      {claim.status === 'ready' && <span className="text-[9px] px-1 rounded" style={{ color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>Ready</span>}
                      {claim.status === 'loading' && <span className="text-blue-400 text-[9px] animate-pulse">Running...</span>}
                      {claim.status === 'success' && <span className="text-emerald-400 text-[9px] flex items-center justify-center gap-0.5"><CheckCircle className="w-3 h-3" /> Ok</span>}
                      {claim.status === 'error' && <span className="text-red-400 text-[9px] flex items-center justify-center gap-0.5"><AlertCircle className="w-3 h-3" /> Err</span>}
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan={5} className="p-5 text-center" style={{ color: 'var(--text-secondary)' }}>No records parsed yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          {parsedClaims.length > 0 && (
            <div className="p-3 flex justify-between items-center" style={{ background: 'var(--bg-elevated)', borderTop: '1px solid var(--border)' }}>
              <span className="text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>Total: {parsedClaims.length}</span>
              <button onClick={executeBatchSubmit} disabled={isProcessing} className="btn btn-primary text-xs font-semibold gap-1" style={{ padding: '0.35rem 0.75rem' }}>
                <Play className="w-3.5 h-3.5" /> {isProcessing ? 'Loading...' : 'Submit Batch'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
export default BatchClaimSubmission;
