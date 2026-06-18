import React, { useState } from 'react';
import { FileSpreadsheet, Play, AlertCircle, CheckCircle, Loader2, Clock, UploadCloud } from 'lucide-react';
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
        tempClaims.push({
          rowNum: index + 1, patient_id, bill_category: category, bill_item_name: item_name,
          quantity, unit_price, total_price: quantity * unit_price, status: 'ready'
        });
      });
      if (tempClaims.length === 0) {
        toast.warning('No valid rows detected.');
      } else {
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
        await submitClaimMutation.mutateAsync({
          patient_id: updated[i].patient_id, hospital_id: hospitalId, total_amount: updated[i].total_price,
          bill_items: [{
            bill_category: updated[i].bill_category, bill_item_name: updated[i].bill_item_name,
            quantity: updated[i].quantity, unit_price: updated[i].unit_price, total_price: updated[i].total_price
          }]
        });
        updated[i].status = 'success'; successCount++;
      } catch { updated[i].status = 'error'; }
      setParsedClaims([...updated]);
    }
    setIsProcessing(false);
    toast.success(`Batch complete! ${successCount}/${parsedClaims.length} submitted.`);
    if (successCount > 0) onSuccess();
  };

  const totalBilled = parsedClaims.reduce((sum, c) => sum + c.total_price, 0);

  return (
    <div className="card space-y-5">
      {/* Header */}
      <div className="flex justify-between items-center pb-3" style={{ borderBottom: '2px solid var(--border)' }}>
        <div>
          <h4 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Bulk Claim Ingestion (CSV)</h4>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Format per row: <code style={{ background: 'var(--bg-elevated)', padding: '0.1rem 0.35rem', borderRadius: '4px', fontSize: '0.7rem' }}>
              email, category, item_name, qty, unit_price
            </code>
          </p>
        </div>
        <span className="badge badge-info">
          <FileSpreadsheet style={{ width: '0.65rem', height: '0.65rem' }} />
          CSV Import
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Input Panel */}
        <div className="space-y-4">
          <div className="form-section">
            <div className="form-section-title">
              <FileSpreadsheet style={{ width: '0.8rem', height: '0.8rem' }} /> CSV Input
            </div>
            <div className="form-group">
              <label className="form-label">Paste CSV Records</label>
              <textarea
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                rows={7}
                className="form-input"
                style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.78rem', lineHeight: 1.7 }}
              />
            </div>

            <div className="flex gap-3 mt-3 items-stretch">
              <div className="drop-zone flex-1" style={{ padding: '0.9rem 0.75rem', gap: '0.3rem' }}>
                <input type="file" accept=".csv,.txt" onChange={handleFileUpload} />
                <UploadCloud style={{ width: '1.25rem', height: '1.25rem', color: 'var(--text-muted)' }} />
                <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>Drag or click CSV</span>
              </div>
              <button
                onClick={handleParse}
                className="btn btn-outline"
                style={{
                  color: 'var(--accent-primary)',
                  borderColor: 'rgba(20,184,166,0.4)',
                  background: 'rgba(20,184,166,0.06)',
                  padding: '0.65rem 1rem',
                  fontSize: '0.82rem',
                }}
              >
                Parse Records
              </button>
            </div>
          </div>
        </div>

        {/* Preview Panel */}
        <div className="flex flex-col gap-3">
          <div className="form-section" style={{ padding: '0', overflow: 'hidden', flex: 1 }}>
            <div
              className="px-4 py-3 flex justify-between items-center"
              style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg-elevated)' }}
            >
              <span className="form-section-title" style={{ marginBottom: 0, fontSize: '0.68rem' }}>
                Preview
              </span>
              <span className="col-mono" style={{ fontSize: '0.7rem' }}>
                {parsedClaims.length} rows parsed
              </span>
            </div>

            <div style={{ maxHeight: '240px', overflowY: 'auto' }}>
              <table className="pro-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Patient</th>
                    <th>Item</th>
                    <th className="col-right">Total</th>
                    <th className="col-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {parsedClaims.length > 0 ? parsedClaims.map((claim, idx) => (
                    <tr key={idx}>
                      <td className="col-mono">#{claim.rowNum}</td>
                      <td style={{ maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
                        {claim.patient_id}
                      </td>
                      <td className="col-bold" style={{ maxWidth: '120px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {claim.bill_item_name}
                      </td>
                      <td className="col-amount">${claim.total_price.toFixed(2)}</td>
                      <td className="col-center">
                        {claim.status === 'ready' && (
                          <span className="badge badge-neutral" style={{ fontSize: '0.6rem' }}>Ready</span>
                        )}
                        {claim.status === 'loading' && (
                          <Loader2 style={{ width: '0.85rem', height: '0.85rem', color: '#60a5fa', animation: 'spin 1s linear infinite', display: 'inline-block' }} />
                        )}
                        {claim.status === 'success' && (
                          <CheckCircle style={{ width: '0.9rem', height: '0.9rem', color: '#34d399' }} />
                        )}
                        {claim.status === 'error' && (
                          <AlertCircle style={{ width: '0.9rem', height: '0.9rem', color: '#f87171' }} />
                        )}
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
                        <Clock style={{ width: '1.5rem', height: '1.5rem', opacity: 0.3, margin: '0 auto 0.5rem' }} />
                        <p style={{ fontSize: '0.78rem' }}>No records parsed yet.</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {parsedClaims.length > 0 && (
            <div className="total-row">
              <div>
                <span className="total-label">{parsedClaims.length} claims</span>
                <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>Ready for submission</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="total-amount">${totalBilled.toFixed(2)}</span>
                <button
                  onClick={executeBatchSubmit}
                  disabled={isProcessing}
                  className="btn btn-primary btn-sm"
                  style={{ gap: '0.4rem' }}
                >
                  {isProcessing
                    ? <><Loader2 style={{ width: '0.85rem', height: '0.85rem', animation: 'spin 1s linear infinite' }} /> Running...</>
                    : <><Play style={{ width: '0.85rem', height: '0.85rem' }} /> Submit Batch</>
                  }
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
export default BatchClaimSubmission;
