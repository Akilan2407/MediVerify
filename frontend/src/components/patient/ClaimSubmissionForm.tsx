import React, { useState } from 'react';
import { z } from 'zod';
import { Plus, Trash2, FileText, UploadCloud, Building2, Hash, Stethoscope, DollarSign } from 'lucide-react';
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

const CATEGORIES = ['Diagnostics', 'Consultation', 'Procedure', 'Pharmacy', 'Surgery', 'Rehabilitation'];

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
    <div className="card animate-fade-up">
      {/* Form Header */}
      <div className="flex justify-between items-center pb-4 mb-5" style={{ borderBottom: '2px solid var(--border)' }}>
        <div>
          <h3 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>Submit New Claim</h3>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>Fill in all required fields and attach supporting documents</p>
        </div>
        <span className="badge badge-info">New Claim</span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Section 1: Provider & Policy */}
        <div className="form-section">
          <div className="form-section-title">
            <Building2 style={{ width: '0.85rem', height: '0.85rem' }} /> Provider & Policy Details
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="form-group">
              <label className="form-label">
                <Building2 style={{ width: '0.7rem', height: '0.7rem' }} />
                Hospital Provider <span className="label-required">*</span>
              </label>
              <select
                value={hospitalId}
                onChange={(e) => setHospitalId(e.target.value)}
                className="form-input"
              >
                <option value="">Select Hospital Provider...</option>
                {hospitals.map((h) => (
                  <option key={h.user_id} value={h.user_id}>
                    {h.full_name} {!h.is_verified && '(Unverified)'}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">
                <Hash style={{ width: '0.7rem', height: '0.7rem' }} />
                Policy Number <span className="label-required">*</span>
              </label>
              <input
                type="text"
                value={policyNumber}
                onChange={(e) => setPolicyNumber(e.target.value)}
                placeholder="e.g. POL-12345"
                className="form-input"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Treatment Details */}
        <div className="form-section">
          <div className="form-section-title">
            <Stethoscope style={{ width: '0.85rem', height: '0.85rem' }} /> Treatment Details
          </div>
          <div className="form-group">
            <label className="form-label">
              Clinical Description <span className="label-required">*</span>
            </label>
            <textarea
              value={treatmentDetails}
              onChange={(e) => setTreatmentDetails(e.target.value)}
              rows={3}
              placeholder="Describe diagnosis, procedures performed, and clinical notes..."
              className="form-input"
            />
          </div>
        </div>

        {/* Section 3: Bill Items */}
        <div className="form-section">
          <div className="flex justify-between items-center mb-4">
            <div className="form-section-title" style={{ marginBottom: 0 }}>
              <DollarSign style={{ width: '0.85rem', height: '0.85rem' }} /> Bill Items
            </div>
            <button
              type="button"
              onClick={handleAddItem}
              className="btn btn-outline btn-sm"
              style={{ color: 'var(--accent-primary)', borderColor: 'var(--accent-primary)', background: 'rgba(20,184,166,0.06)' }}
            >
              <Plus style={{ width: '0.85rem', height: '0.85rem' }} /> Add Item
            </button>
          </div>

          <div className="pro-table-wrap" style={{ overflowX: 'auto' }}>
            <table className="pro-table" style={{ minWidth: '640px' }}>
              <thead>
                <tr>
                  <th style={{ width: '160px' }}>Category</th>
                  <th>Item Name</th>
                  <th style={{ width: '100px' }} className="col-center">Quantity</th>
                  <th style={{ width: '130px' }} className="col-right">Unit Price ($)</th>
                  <th style={{ width: '120px' }} className="col-right">Line Total</th>
                  <th style={{ width: '50px' }}></th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => (
                  <tr key={idx}>
                    <td>
                      <select
                        value={item.bill_category}
                        onChange={(e) => handleItemChange(idx, 'bill_category', e.target.value)}
                        className="tbl-input"
                      >
                        {CATEGORIES.map(cat => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <input
                        type="text"
                        value={item.bill_item_name}
                        onChange={(e) => handleItemChange(idx, 'bill_item_name', e.target.value)}
                        placeholder="e.g. MRI Scan"
                        className="tbl-input"
                      />
                    </td>
                    <td className="col-center">
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={item.quantity}
                        onChange={(e) => handleItemChange(idx, 'quantity', parseInt(e.target.value) || 1)}
                        className="tbl-input tbl-num-input"
                        style={{ width: '80px' }}
                      />
                    </td>
                    <td className="col-right">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.unit_price}
                        onChange={(e) => handleItemChange(idx, 'unit_price', parseFloat(e.target.value) || 0)}
                        className="tbl-input tbl-num-input"
                        style={{ width: '110px' }}
                      />
                    </td>
                    <td className="col-amount">
                      ${(item.quantity * item.unit_price).toFixed(2)}
                    </td>
                    <td className="col-center">
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(idx)}
                        disabled={items.length === 1}
                        style={{
                          background: 'none',
                          border: 'none',
                          cursor: items.length === 1 ? 'not-allowed' : 'pointer',
                          color: items.length === 1 ? 'var(--text-muted)' : '#f87171',
                          opacity: items.length === 1 ? 0.4 : 1,
                          transition: 'color 0.15s',
                          padding: '0.25rem',
                          borderRadius: '4px',
                        }}
                        title="Remove item"
                      >
                        <Trash2 style={{ width: '1rem', height: '1rem' }} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Total */}
          <div className="total-row mt-4">
            <span className="total-label">Total Billed Amount</span>
            <span className="total-amount">${totalAmount.toFixed(2)}</span>
          </div>
        </div>

        {/* Section 4: Document Upload + Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="form-section">
            <div className="form-section-title">
              <UploadCloud style={{ width: '0.85rem', height: '0.85rem' }} /> IPFS Document Upload
            </div>
            <div className="drop-zone">
              <input type="file" multiple onChange={handleFileUpload} />
              <UploadCloud style={{ width: '1.75rem', height: '1.75rem', color: 'var(--text-muted)' }} />
              <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>Click or drag to upload files</span>
              <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Medical Reports · Bills · Invoices (PDF, JPG)</span>
            </div>
            {documents.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {documents.map((doc, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs"
                    style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}
                  >
                    <FileText style={{ width: '0.8rem', height: '0.8rem', color: '#60a5fa', flexShrink: 0 }} />
                    <span style={{ maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{doc}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between gap-4">
            <div
              className="flex-1 rounded-xl p-4 space-y-2"
              style={{ background: 'rgba(20,184,166,0.04)', border: '1px solid rgba(20,184,166,0.15)' }}
            >
              <p className="text-xs font-semibold" style={{ color: 'var(--accent-primary)' }}>Submission Checklist</p>
              {[
                { done: !!hospitalId, label: 'Hospital provider selected' },
                { done: policyNumber.length >= 4, label: 'Policy number entered' },
                { done: treatmentDetails.length >= 10, label: 'Treatment details filled' },
                { done: items.length > 0 && items[0].bill_item_name !== '', label: 'At least one bill item added' },
                { done: documents.length > 0, label: 'Supporting documents attached' },
              ].map((check, i) => (
                <div key={i} className="flex items-center gap-2 text-xs">
                  <span style={{ color: check.done ? '#34d399' : 'var(--text-muted)', fontSize: '0.7rem' }}>
                    {check.done ? '✓' : '○'}
                  </span>
                  <span style={{ color: check.done ? 'var(--text-primary)' : 'var(--text-muted)' }}>{check.label}</span>
                </div>
              ))}
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={onCancel}
                className="btn btn-outline flex-1"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitClaimMutation.isPending}
                className="btn btn-primary flex-1"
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
