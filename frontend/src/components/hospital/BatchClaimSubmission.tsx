import React, { useState } from 'react';
import { UploadCloud, FileSpreadsheet, Play, AlertCircle, CheckCircle } from 'lucide-react';
import { toast } from 'react-toastify';
import { useSubmitClaim } from '../../hooks/useClaims';

interface BatchClaimSubmissionProps {
  hospitalId: string;
  onSuccess: () => void;
}

export const BatchClaimSubmission: React.FC<BatchClaimSubmissionProps> = ({
  hospitalId,
  onSuccess,
}) => {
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
          rowNum: index + 1,
          patient_id,
          bill_category: category,
          bill_item_name: item_name,
          quantity,
          unit_price,
          total_price: quantity * unit_price,
          status: 'ready' // ready | loading | success | error
        });
      });

      if (tempClaims.length === 0) {
        toast.warning('No valid claim rows detected. Confirm CSV format.');
      } else {
        setParsedClaims(tempClaims);
        toast.success(`Successfully parsed ${tempClaims.length} items from CSV input.`);
      }
    } catch {
      toast.error('Parsing failed. Make sure columns are: patient_id, category, name, qty, price');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        setCsvText(text);
        toast.info('File loaded in workspace. Click Parse to inspect.');
      };
      reader.readAsText(file);
    }
  };

  const executeBatchSubmit = async () => {
    if (parsedClaims.length === 0) {
      toast.error('No parsed claims to submit.');
      return;
    }

    setIsProcessing(true);
    let successCount = 0;
    
    // Process items sequentially
    const updated = [...parsedClaims];
    for (let i = 0; i < updated.length; i++) {
      updated[i].status = 'loading';
      setParsedClaims([...updated]);

      try {
        await submitClaimMutation.mutateAsync({
          patient_id: updated[i].patient_id,
          hospital_id: hospitalId,
          total_amount: updated[i].total_price,
          bill_items: [{
            bill_category: updated[i].bill_category,
            bill_item_name: updated[i].bill_item_name,
            quantity: updated[i].quantity,
            unit_price: updated[i].unit_price,
            total_price: updated[i].total_price,
          }]
        });
        updated[i].status = 'success';
        successCount++;
      } catch {
        updated[i].status = 'error';
      }
      setParsedClaims([...updated]);
    }

    setIsProcessing(false);
    toast.success(`Batch execution complete! Successfully loaded ${successCount}/${parsedClaims.length} claims.`);
    if (successCount > 0) onSuccess();
  };

  return (
    <div className="bg-gray-900/40 border border-white/5 rounded-2xl p-5 backdrop-blur-md space-y-5">
      <div className="flex justify-between items-center pb-2 border-b border-white/5">
        <h4 className="text-sm font-bold text-gray-200">Bulk Claim Ingestion (CSV Portal)</h4>
        <span className="text-[10px] text-gray-500 font-mono">Format: patient_email,category,name,qty,price</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Input pane */}
        <div className="space-y-4">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-gray-400 uppercase">Input CSV Records</span>
            <textarea
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              rows={6}
              className="bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-gray-300 font-mono focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex gap-3 items-center">
            <div className="flex-1 border border-dashed border-white/10 hover:border-white/20 rounded-xl p-3 flex flex-col items-center justify-center bg-black/10 relative cursor-pointer">
              <input 
                type="file" 
                accept=".csv,.txt"
                onChange={handleFileUpload}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
              />
              <FileSpreadsheet className="w-5 h-5 text-gray-500 mb-1" />
              <span className="text-[10px] font-semibold text-gray-300">Drag or click CSV file</span>
            </div>

            <button
              onClick={handleParse}
              className="px-4 py-3 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/25 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
            >
              Parse Records
            </button>
          </div>
        </div>

        {/* Preview pane */}
        <div className="border border-white/5 rounded-xl bg-black/20 overflow-hidden flex flex-col justify-between max-h-[280px]">
          <div className="overflow-y-auto flex-1">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-white/5 text-gray-400 text-[10px] font-semibold uppercase tracking-wider border-b border-white/5">
                  <th className="p-2.5">Row</th>
                  <th className="p-2.5">Patient Email</th>
                  <th className="p-2.5">Billing Item</th>
                  <th className="p-2.5 text-right">Total ($)</th>
                  <th className="p-2.5 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 font-mono">
                {parsedClaims.length > 0 ? (
                  parsedClaims.map((claim, idx) => (
                    <tr key={idx} className="hover:bg-white/[0.01]">
                      <td className="p-2.5 text-gray-500">#{claim.rowNum}</td>
                      <td className="p-2.5 text-gray-300 font-sans truncate max-w-[120px]" title={claim.patient_id}>
                        {claim.patient_id}
                      </td>
                      <td className="p-2.5 text-gray-300 font-sans">
                        {claim.bill_item_name}
                      </td>
                      <td className="p-2.5 text-right text-gray-400">${claim.total_price.toFixed(2)}</td>
                      <td className="p-2.5 text-center">
                        {claim.status === 'ready' && (
                          <span className="text-gray-500 text-[9px] border border-gray-500/20 px-1 rounded">Ready</span>
                        )}
                        {claim.status === 'loading' && (
                          <span className="text-blue-400 text-[9px] animate-pulse">Running...</span>
                        )}
                        {claim.status === 'success' && (
                          <span className="text-emerald-400 text-[9px] flex items-center justify-center gap-0.5">
                            <CheckCircle className="w-3 h-3" /> Ok
                          </span>
                        )}
                        {claim.status === 'error' && (
                          <span className="text-red-400 text-[9px] flex items-center justify-center gap-0.5">
                            <AlertCircle className="w-3 h-3" /> Err
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="p-5 text-center text-gray-500 font-sans">
                      No records parsed. Paste CSV rows on left and click Parse.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {parsedClaims.length > 0 && (
            <div className="p-3 bg-white/5 border-t border-white/5 flex justify-between items-center">
              <span className="text-[11px] text-gray-400 font-semibold">
                Total Claims: {parsedClaims.length}
              </span>
              <button
                onClick={executeBatchSubmit}
                disabled={isProcessing}
                className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition shadow-lg shadow-emerald-500/10"
              >
                <Play className="w-3.5 h-3.5" /> {isProcessing ? 'Loading Batch...' : 'Submit Batch Ingestion'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
export default BatchClaimSubmission;
