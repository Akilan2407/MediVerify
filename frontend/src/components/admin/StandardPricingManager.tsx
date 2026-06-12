import React, { useState } from 'react';
import { Edit2, Check, X, DollarSign } from 'lucide-react';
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
    try { await updatePricingMutation.mutateAsync({ id, standardPrice: priceNum }); toast.success('Pricing updated'); setEditingId(null); }
    catch { toast.error('Update failed'); }
  };

  return (
    <div className="card space-y-4">
      <div className="flex justify-between items-center pb-2" style={{ borderBottom: '1px solid var(--border)' }}>
        <h4 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>Reference Pricing Manager</h4>
        <span className="text-[10px] font-mono" style={{ color: 'var(--text-secondary)' }}>Codes: {pricing.length}</span>
      </div>

      <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--border)' }}>
        <div className="overflow-y-auto max-h-[360px]">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr style={{ background: 'var(--bg-elevated)', color: 'var(--text-secondary)', borderBottom: '1px solid var(--border)' }}>
                <th className="p-3 text-[10px] font-semibold uppercase sticky top-0" style={{ background: 'var(--bg-elevated)' }}>Category</th>
                <th className="p-3 text-[10px] font-semibold uppercase sticky top-0" style={{ background: 'var(--bg-elevated)' }}>Item</th>
                <th className="p-3 text-[10px] font-semibold uppercase text-right w-44 sticky top-0" style={{ background: 'var(--bg-elevated)' }}>Limit Price ($)</th>
                <th className="p-3 text-[10px] font-semibold uppercase text-center w-24 sticky top-0" style={{ background: 'var(--bg-elevated)' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pricing.map((item) => {
                const isEditing = editingId === item.id;
                return (
                  <tr key={item.id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td className="p-3" style={{ color: 'var(--text-secondary)' }}>{item.bill_category}</td>
                    <td className="p-3 font-semibold" style={{ color: 'var(--text-primary)' }}>{item.bill_item_name}</td>
                    <td className="p-3 text-right">
                      {isEditing ? (
                        <div className="flex items-center gap-1.5 justify-end">
                          <DollarSign className="w-3.5 h-3.5" style={{ color: 'var(--text-secondary)' }} />
                          <input type="text" value={editPrice} onChange={(e) => setEditPrice(e.target.value)}
                            className="input text-right font-bold font-mono" style={{ padding: '0.2rem 0.5rem', width: '6rem' }} />
                        </div>
                      ) : (
                        <span className="font-bold font-mono" style={{ color: 'var(--text-primary)' }}>${item.standard_price.toFixed(2)}</span>
                      )}
                    </td>
                    <td className="p-3 text-center">
                      {isEditing ? (
                        <div className="flex gap-2 justify-center items-center">
                          <button onClick={handleCancel} className="p-1 rounded-md border transition cursor-pointer" style={{ background: 'var(--bg-elevated)', borderColor: 'var(--border)', color: 'var(--text-secondary)' }} title="Cancel"><X className="w-3.5 h-3.5" /></button>
                          <button onClick={() => handleSave(item.id)} className="p-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 rounded-md border border-emerald-500/25 transition cursor-pointer" title="Save"><Check className="w-3.5 h-3.5" /></button>
                        </div>
                      ) : (
                        <button onClick={() => handleEdit(item)} className="px-2 py-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/25 rounded-lg text-[10px] font-semibold flex items-center gap-1.5 mx-auto transition cursor-pointer">
                          <Edit2 className="w-3 h-3" /> Edit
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
    </div>
  );
};
export default StandardPricingManager;
