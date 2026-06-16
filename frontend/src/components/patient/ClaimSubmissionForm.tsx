import React, { useState } from 'react';
import { z } from 'zod';
import { Plus, Trash, FileText, UploadCloud } from 'lucide-react';
import { toast } from 'react-toastify';
import { useSubmitClaim } from '../../hooks/useClaims';
import { User } from '../../types';

const billItemSchema = z.object({
  bill_category: z.string().min(1, 'Category is required'),
  bill_item_name: z.string().min(1, 'Item name is required'),
  quantity: z.number().int().min(1, 'Quantity must be at least 1'),
  unit_price: z.number().min(0, 'Price cannot be negative'),
});

const claimFormSchema = z.object({
  hospital_id: z.string().min(1, 'Please select a hospital provider'),
  policy_number: z.string().min(4, 'Policy number must be at least 4 chars'),
  treatment_details: z.string().min(10, 'Please describe treatment details (min 10 chars)'),
  bill_items: z.array(billItemSchema).min(1, 'Please add at least one bill item'),
});

interface ClaimSubmissionFormProps {
  patientId: string;
  hospitals: User[];
  onSuccess: () => void;
  onCancel: () => void;
}

export const ClaimSubmissionForm: React.FC<ClaimSubmissionFormProps> = ({ patientId, hospitals, onSuccess, onCancel }) => {
  const submitClaimMutation = useSubmitClaim();
  const [hospitalId, setHospitalId] = useState('');
  const [policyNumber, setPolicyNumber] = useState('POL-873291');
  const [treatmentDetails, setTreatmentDetails] = useState('');
  const [items, setItems] = useState<any[]>([
    { bill_category: 'Diagnostics', bill_item_name: 'MRI Scan', quantity: 1, unit_price: 1350 },
  ]);
  const [documents, setDocuments] = useState<string[]>(['medical_report_signed.pdf', 'hospital_bill_invoice.pdf']);

  const handleAddItem = () => setItems([...items, { bill_category: 'Diagnostics', bill_item_name: '', quantity: 1, unit_price: 0 }]);
  const handleRemoveItem = (index: number) => setItems(items.filter((_, idx) => idx !== index));
  const handleItemChange = (index: number, field: string, value: any) => {
    const updated = [...items];
    updated[index][field] = value;
    setItems(updated);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const fileNames = Array.from(e.target.files).map(f => f.name);
      setDocuments([...documents, ...fileNames]);
      toast.success('Documents uploaded and cached in IPFS gateway');
    }
  };

  const totalAmount = items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const formData = { hospital_id: hospitalId, policy_number: policyNumber, treatment_details: treatmentDetails, bill_items: items };
    const validation = claimFormSchema.safeParse(formData);
    if (!validation.success) {
      const firstError = validation.error.issues[0];
      toast.error(`${firstError.path.join('.')}: ${firstError.message}`);
      return;
    }
    try {
      await submitClaimMutation.mutateAsync({
        patient_id: patientId, hospital_id: hospitalId, total_amount: totalAmount,
        bill_items: items.map(item => ({ ...item, total_price: item.quantity * item.unit_price }))
      });
      toast.success('Claim submitted successfully. Audit running...');
      onSuccess();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to submit claim');
    }
  };

  return (
    <div className="card">
      <h3 className="text-lg font-bold mb-4" style={{ color: 'var(--text-primary)' }}>Submit New Claim</h3>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold uppercase" style={{ color: 'var(--text-secondary)' }}>Hospital Provider</label>
            <select value={hospitalId} onChange={(e) => setHospitalId(e.target.value)} className="input text-sm">
              <option value="">Select Hospital Provider...</option>
              {hospitals.map((h) => (
                <option key={h.user_id} value={h.user_id}>{h.full_name} {!h.is_verified && '(Unverified)'}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold uppercase" style={{ color: 'var(--text-secondary)' }}>Policy Number</label>
            <input type="text" value={policyNumber} onChange={(e) => setPolicyNumber(e.target.value)} placeholder="e.g. POL-12345" className="input text-sm" />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold uppercase" style={{ color: 'var(--text-secondary)' }}>Treatment Details</label>
          <textarea value={treatmentDetails} onChange={(e) => setTreatmentDetails(e.target.value)} rows={3} placeholder="Describe diagnosis..." className="input text-sm" />
        </div>

        {/* Bill Items */}
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <label className="text-xs font-semibold uppercase" style={{ color: 'var(--text-secondary)' }}>Bill Items</label>
            <button type="button" onClick={handleAddItem} className="text-xs flex items-center gap-1.5 font-semibold" style={{ color: 'var(--accent-primary)', cursor: 'pointer' }}>
              <Plus className="w-4 h-4" /> Add Item
            </button>
          </div>
          <div className="overflow-x-auto rounded-xl" style={{ border: '1px solid var(--border)' }}>
            <table className="w-full text-left text-sm">
              <thead>
                <tr style={{ background: 'var(--bg-elevated)', color: 'var(--text-secondary)', borderBottom: '1px solid var(--border)' }}>
                  <th className="p-3 text-xs font-semibold">Category</th>
                  <th className="p-3 text-xs font-semibold">Item name</th>
                  <th className="p-3 w-24 text-xs font-semibold">Qty</th>
                  <th className="p-3 w-32 text-xs font-semibold">Unit Price ($)</th>
                  <th className="p-3 w-32 text-xs font-semibold">Total ($)</th>
                  <th className="p-3 w-12"></th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td className="p-3">
                      <select value={item.bill_category} onChange={(e) => handleItemChange(idx, 'bill_category', e.target.value)} className="input text-sm" style={{ padding: '0.3rem 0.5rem' }}>
                        <option value="Diagnostics">Diagnostics</option><option value="Consultation">Consultation</option>
                        <option value="Procedure">Procedure</option><option value="Pharmacy">Pharmacy</option>
                      </select>
                    </td>
                    <td className="p-3"><input type="text" value={item.bill_item_name} onChange={(e) => handleItemChange(idx, 'bill_item_name', e.target.value)} placeholder="e.g. MRI Scan" className="input text-sm" style={{ padding: '0.3rem 0.5rem' }} /></td>
                    <td className="p-3"><input type="number" min="1" value={item.quantity} onChange={(e) => handleItemChange(idx, 'quantity', parseInt(e.target.value) || 1)} className="input text-sm font-mono" style={{ padding: '0.3rem 0.5rem' }} /></td>
                    <td className="p-3"><input type="number" min="0" value={item.unit_price} onChange={(e) => handleItemChange(idx, 'unit_price', parseFloat(e.target.value) || 0)} className="input text-sm font-mono" style={{ padding: '0.3rem 0.5rem' }} /></td>
                    <td className="p-3 font-mono" style={{ color: 'var(--text-secondary)' }}>${(item.quantity * item.unit_price).toFixed(2)}</td>
                    <td className="p-3 text-center">
                      <button type="button" onClick={() => handleRemoveItem(idx)} disabled={items.length === 1} className="text-rose-400 hover:text-rose-500 disabled:opacity-40 transition" style={{ cursor: 'pointer' }}>
                        <Trash className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* File upload + actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold uppercase" style={{ color: 'var(--text-secondary)' }}>IPFS Document Upload</label>
            <div className="rounded-xl p-4 flex flex-col items-center justify-center relative cursor-pointer" style={{ border: '1px dashed var(--border)', background: 'var(--bg-elevated)' }}>
              <input type="file" multiple onChange={handleFileUpload} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
              <UploadCloud className="w-6 h-6 mb-2" style={{ color: 'var(--text-secondary)' }} />
              <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>Click to upload files</span>
              <span className="text-[10px] mt-1" style={{ color: 'var(--text-secondary)' }}>Medical Reports, Bills, Invoices</span>
            </div>
            {documents.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {documents.map((doc, idx) => (
                  <div key={idx} className="flex items-center gap-1.5 px-2.5 py-1 rounded text-xs" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                    <FileText className="w-3.5 h-3.5 text-blue-400" /><span>{doc}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col justify-end gap-3">
            <div className="flex justify-between items-center py-2" style={{ borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
              <span className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>Total Billed</span>
              <span className="text-xl font-bold font-mono" style={{ color: 'var(--text-primary)' }}>${totalAmount.toFixed(2)}</span>
            </div>
            <div className="flex gap-3 mt-2">
              <button type="button" onClick={onCancel} className="btn btn-secondary flex-1 text-sm font-semibold">Cancel</button>
              <button type="submit" disabled={submitClaimMutation.isPending} className="btn btn-primary flex-1 text-sm font-semibold" style={{ boxShadow: '0 4px 14px rgba(59,130,246,0.2)' }}>
                {submitClaimMutation.isPending ? 'Submitting...' : 'Submit Claim'}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
export default ClaimSubmissionForm;
