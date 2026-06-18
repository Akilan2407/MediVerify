import React, { useState } from 'react';
import { Edit2, Check, X, DollarSign, Tag } from 'lucide-react';
import { PricingItem } from '../../types';
import { useUpdatePricing } from '../../hooks/useClaims';
import { toast } from 'react-toastify';

interface StandardPricingManagerProps { pricing: PricingItem[]; }

export const StandardPricingManager: React.FC<StandardPricingManagerProps> = ({ pricing }) => {
  const updatePricingMutation = useUpdatePricing();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editPrice, setEditPrice] = useState<string>('');

  const handleEdit = (item: PricingItem) => { setEditingId(item.id); setEditPrice(item.standard_price.toString()); };
  const handleCancel = () => { setEditingId(null); };
  const handleSave = async (id: number) => {
    const priceNum = parseFloat(editPrice);
    if (isNaN(priceNum) || priceNum < 0) { toast.error('Invalid price.'); return; }
    try {
      await updatePricingMutation.mutateAsync({ id, standardPrice: priceNum });
      toast.success('Pricing updated');
      setEditingId(null);
    } catch {
      toast.error('Update failed');
    }
  };

  return (
    <div className="card space-y-4">
      {/* Header */}
      <div className="flex justify-between items-center pb-3" style={{ borderBottom: '2px solid var(--border)' }}>
        <div>
          <h4 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Reference Pricing Manager</h4>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>Set standard pricing limits for audit deviation checks</p>
        </div>
        <span className="badge badge-info">
          <Tag style={{ width: '0.65rem', height: '0.65rem' }} />
          {pricing.length} Codes
        </span>
      </div>

      {/* Table */}
      <div className="pro-table-wrap" style={{ maxHeight: '380px', overflowY: 'auto' }}>
        <table className="pro-table">
          <thead>
            <tr>
              <th>Category</th>
              <th>Billing Item</th>
              <th className="col-right">Limit Price ($)</th>
              <th className="col-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {pricing.map((item) => {
              const isEditing = editingId === item.id;
              return (
                <tr key={item.id}>
                  <td>
                    <span
                      className="badge"
                      style={{
                        background: 'rgba(20,184,166,0.08)',
                        color: 'var(--accent-primary)',
                        borderColor: 'rgba(20,184,166,0.2)',
                        fontSize: '0.65rem',
                      }}
                    >
                      {item.bill_category}
                    </span>
                  </td>
                  <td className="col-bold">{item.bill_item_name}</td>
                  <td className="col-right">
                    {isEditing ? (
                      <div className="flex items-center gap-1.5 justify-end">
                        <DollarSign style={{ width: '0.8rem', height: '0.8rem', color: 'var(--text-muted)', flexShrink: 0 }} />
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={editPrice}
                          onChange={(e) => setEditPrice(e.target.value)}
                          className="tbl-input tbl-num-input"
                          style={{ width: '100px' }}
                          autoFocus
                        />
                      </div>
                    ) : (
                      <span className="col-amount">${item.standard_price.toFixed(2)}</span>
                    )}
                  </td>
                  <td className="col-center">
                    {isEditing ? (
                      <div className="flex gap-2 justify-center items-center">
                        <button
                          onClick={handleCancel}
                          className="p-1.5 rounded-md border transition cursor-pointer"
                          style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
                          title="Cancel"
                        >
                          <X style={{ width: '0.85rem', height: '0.85rem' }} />
                        </button>
                        <button
                          onClick={() => handleSave(item.id)}
                          className="p-1.5 rounded-md border transition cursor-pointer"
                          style={{ background: 'rgba(16,185,129,0.1)', borderColor: 'rgba(16,185,129,0.25)', color: '#34d399' }}
                          title="Save"
                        >
                          <Check style={{ width: '0.85rem', height: '0.85rem' }} />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleEdit(item)}
                        className="btn btn-sm"
                        style={{
                          background: 'rgba(59,130,246,0.08)',
                          color: '#60a5fa',
                          border: '1px solid rgba(59,130,246,0.22)',
                          padding: '0.28rem 0.65rem',
                          gap: '0.3rem',
                          cursor: 'pointer',
                        }}
                      >
                        <Edit2 style={{ width: '0.7rem', height: '0.7rem' }} /> Edit
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
export default StandardPricingManager;
