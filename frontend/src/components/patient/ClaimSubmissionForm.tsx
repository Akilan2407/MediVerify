import React, { useState } from 'react';
import { z } from 'zod';
import { Plus, Trash, FileText, UploadCloud, HelpCircle } from 'lucide-react';
import { toast } from 'react-toastify';
import { useSubmitClaim } from '../../hooks/useClaims';
import { User } from '../../types';

// Zod Validation Schema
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

export const ClaimSubmissionForm: React.FC<ClaimSubmissionFormProps> = ({
  patientId,
  hospitals,
  onSuccess,
  onCancel,
}) => {
  const submitClaimMutation = useSubmitClaim();
  
  // Local Form states
  const [hospitalId, setHospitalId] = useState('');
  const [policyNumber, setPolicyNumber] = useState('POL-873291');
  const [treatmentDetails, setTreatmentDetails] = useState('');
  const [items, setItems] = useState<any[]>([
    { bill_category: 'Diagnostics', bill_item_name: 'MRI Scan', quantity: 1, unit_price: 1350 },
  ]);
  const [documents, setDocuments] = useState<string[]>(['medical_report_signed.pdf', 'hospital_bill_invoice.pdf']);
  
  const handleAddItem = () => {
    setItems([...items, { bill_category: 'Diagnostics', bill_item_name: '', quantity: 1, unit_price: 0 }]);
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, idx) => idx !== index));
  };

  const handleItemChange = (index: number, field: string, value: any) => {
    const updated = [...items];
    updated[index][field] = value;
    setItems(updated);
  };

  // Document upload simulation
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const fileNames = Array.from(e.target.files).map(f => f.name);
      setDocuments([...documents, ...fileNames]);
      toast.success('Documents uploaded and cached in IPFS gateway');
    }
  };

  // Calculate totals
  const totalAmount = items.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Prepare data
    const formData = {
      hospital_id: hospitalId,
      policy_number: policyNumber,
      treatment_details: treatmentDetails,
      bill_items: items,
    };

    // Zod validation check
    const validation = claimFormSchema.safeParse(formData);
    if (!validation.success) {
      const firstError = validation.error.errors[0];
      toast.error(`${firstError.path.join('.')}: ${firstError.message}`);
      return;
    }

    try {
      await submitClaimMutation.mutateAsync({
        patient_id: patientId,
        hospital_id: hospitalId,
        total_amount: totalAmount,
        bill_items: items.map(item => ({
          ...item,
          total_price: item.quantity * item.unit_price
        }))
      });
      toast.success('Claim submitted successfully. Audit running...');
      onSuccess();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to submit claim');
    }
  };

  return (
    <div className="bg-gray-900/40 border border-white/5 rounded-2xl p-6 backdrop-blur-md">
      <h3 className="text-lg font-bold text-white mb-4">Submit New Claim</h3>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Top details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gray-400 uppercase">Hospital Provider</label>
            <select
              value={hospitalId}
              onChange={(e) => setHospitalId(e.target.value)}
              className="bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
            >
              <option value="">Select Hospital Provider...</option>
              {hospitals.map((h) => (
                <option key={h.user_id} value={h.user_id}>
                  {h.full_name} {!h.is_verified && '(Unverified Provider)'}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gray-400 uppercase">Policy Number</label>
            <input
              type="text"
              value={policyNumber}
              onChange={(e) => setPolicyNumber(e.target.value)}
              placeholder="e.g. POL-12345"
              className="bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Treatment Details */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-gray-400 uppercase">Treatment Details / Symptoms</label>
          <textarea
            value={treatmentDetails}
            onChange={(e) => setTreatmentDetails(e.target.value)}
            rows={3}
            placeholder="Describe medical diagnostics, surgery reasons, or diagnosis code description..."
            className="bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-blue-500"
          />
        </div>

        {/* Bill Items Grid */}
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <label className="text-xs font-semibold text-gray-400 uppercase">Bill Items Breakdown</label>
            <button
              type="button"
              onClick={handleAddItem}
              className="text-xs flex items-center gap-1.5 text-blue-400 hover:text-blue-300 font-semibold transition"
            >
              <Plus className="w-4 h-4" /> Add Line Item
            </button>
          </div>

          <div className="overflow-x-auto border border-white/5 rounded-xl bg-black/20">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-white/5 text-gray-400 text-xs font-semibold border-b border-white/5">
                  <th className="p-3">Category</th>
                  <th className="p-3">Item name</th>
                  <th className="p-3 w-24">Qty</th>
                  <th className="p-3 w-32">Unit Price ($)</th>
                  <th className="p-3 w-32">Total ($)</th>
                  <th className="p-3 w-12 text-center"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {items.map((item, idx) => (
                  <tr key={idx}>
                    <td className="p-3">
                      <select
                        value={item.bill_category}
                        onChange={(e) => handleItemChange(idx, 'bill_category', e.target.value)}
                        className="bg-transparent text-gray-200 w-full focus:outline-none text-sm border-0"
                      >
                        <option value="Diagnostics">Diagnostics</option>
                        <option value="Consultation">Consultation</option>
                        <option value="Procedure">Procedure</option>
                        <option value="Pharmacy">Pharmacy</option>
                      </select>
                    </td>
                    <td className="p-3">
                      <input
                        type="text"
                        value={item.bill_item_name}
                        onChange={(e) => handleItemChange(idx, 'bill_item_name', e.target.value)}
                        placeholder="e.g. MRI Scan"
                        className="bg-transparent text-gray-200 w-full focus:outline-none text-sm border-b border-transparent focus:border-blue-500/50"
                      />
                    </td>
                    <td className="p-3">
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => handleItemChange(idx, 'quantity', parseInt(e.target.value) || 1)}
                        className="bg-transparent text-gray-200 w-full focus:outline-none text-sm font-mono"
                      />
                    </td>
                    <td className="p-3">
                      <input
                        type="number"
                        min="0"
                        value={item.unit_price}
                        onChange={(e) => handleItemChange(idx, 'unit_price', parseFloat(e.target.value) || 0)}
                        className="bg-transparent text-gray-200 w-full focus:outline-none text-sm font-mono"
                      />
                    </td>
                    <td className="p-3 font-mono text-gray-400">
                      ${(item.quantity * item.unit_price).toFixed(2)}
                    </td>
                    <td className="p-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(idx)}
                        disabled={items.length === 1}
                        className="text-gray-500 hover:text-red-400 disabled:opacity-40 transition"
                      >
                        <Trash className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* IPFS mock upload & actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
          {/* File upload */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-gray-400 uppercase">IPFS Document Upload</label>
            <div className="border border-dashed border-white/10 rounded-xl p-4 flex flex-col items-center justify-center bg-black/10 relative hover:border-white/20 transition">
              <input 
                type="file" 
                multiple 
                onChange={handleFileUpload} 
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <UploadCloud className="w-6 h-6 text-gray-500 mb-2" />
              <span className="text-xs font-semibold text-gray-300">Click to upload files</span>
              <span className="text-[10px] text-gray-500 mt-1">Medical Reports, Bills, Invoices</span>
            </div>
            
            {/* List attached files */}
            {documents.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {documents.map((doc, idx) => (
                  <div key={idx} className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/5 border border-white/5 text-gray-400 text-xs">
                    <FileText className="w-3.5 h-3.5 text-blue-400" />
                    <span>{doc}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Form Actions */}
          <div className="flex flex-col justify-end gap-3">
            <div className="flex justify-between items-center py-2 border-t border-b border-white/5">
              <span className="text-sm text-gray-400 font-semibold">Total Amount Billed</span>
              <span className="text-xl font-bold font-mono text-white">${totalAmount.toFixed(2)}</span>
            </div>

            <div className="flex gap-3 mt-2">
              <button
                type="button"
                onClick={onCancel}
                className="flex-1 px-4 py-2 rounded-lg text-sm font-semibold border border-white/10 text-gray-300 bg-transparent hover:bg-white/5 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitClaimMutation.isPending}
                className="flex-1 px-4 py-2 rounded-lg text-sm font-semibold bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white transition shadow-lg shadow-blue-500/10"
              >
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
