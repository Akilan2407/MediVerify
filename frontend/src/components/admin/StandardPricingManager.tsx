import React, { useState } from 'react';
import { Edit2, Check, X, ShieldAlert, DollarSign } from 'lucide-react';
import { PricingItem } from '../../types';
import { useUpdatePricing } from '../../hooks/useClaims';
import { toast } from 'react-toastify';

interface StandardPricingManagerProps {
  pricing: PricingItem[];
}

export const StandardPricingManager: React.FC<StandardPricingManagerProps> = ({ pricing }) => {
  const updatePricingMutation = useUpdatePricing();
  
  // Track editing row
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editPrice, setEditPrice] = useState<string>('');

  const handleEdit = (item: PricingItem) => {
    setEditingId(item.id);
    setEditPrice(item.standard_price.toString());
  };

  const handleSave = async (id: number) => {
    const priceNum = parseFloat(editPrice);
    if (isNaN(priceNum) || priceNum < 0) {
      toast.error('Please enter a valid non-negative price.');
      return;
    }

    try {
      await updatePricingMutation.mutateAsync({ id, standardPrice: priceNum });
      toast.success('Standard reference pricing updated');
      setEditingId(null);
    } catch {
      toast.error('Failed to update pricing reference');
    }
  };

  const handleCancel = () => {
    setEditingId(null);
  };

  return (
    <div className="bg-gray-900/40 border border-white/5 rounded-2xl p-5 backdrop-blur-md space-y-4">
      <div className="flex justify-between items-center pb-2 border-b border-white/5">
        <h4 className="text-sm font-bold text-gray-200">Standard Code Reference Pricing Manager</h4>
        <span className="text-[10px] text-gray-500 font-mono">Billed codes: {pricing.length}</span>
      </div>

      <div className="border border-white/5 rounded-xl overflow-hidden bg-black/10">
        <div className="overflow-y-auto max-h-[360px]">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-white/5 text-gray-400 font-semibold uppercase tracking-wider text-[10px] border-b border-white/5 sticky top-0">
                <th className="p-3">Category</th>
                <th className="p-3">Coding Item Name</th>
                <th className="p-3 text-right w-44">Standard Limit Price ($)</th>
                <th className="p-3 text-center w-24">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono">
              {pricing.map((item) => {
                const isEditing = editingId === item.id;
                return (
                  <tr key={item.id} className="hover:bg-white/[0.01] transition-colors">
                    <td className="p-3 font-sans font-medium text-gray-400">{item.bill_category}</td>
                    <td className="p-3 font-sans text-gray-200">{item.bill_item_name}</td>
                    <td className="p-3 text-right">
                      {isEditing ? (
                        <div className="flex items-center gap-1.5 justify-end">
                          <DollarSign className="w-3.5 h-3.5 text-gray-500" />
                          <input
                            type="text"
                            value={editPrice}
                            onChange={(e) => setEditPrice(e.target.value)}
                            className="bg-black border border-white/15 text-white text-right px-2 py-1 rounded text-xs w-24 font-bold focus:outline-none focus:border-blue-500 font-mono"
                          />
                        </div>
                      ) : (
                        <span className="text-gray-200 font-bold">${item.standard_price.toFixed(2)}</span>
                      )}
                    </td>
                    <td className="p-3 text-center">
                      {isEditing ? (
                        <div className="flex gap-2 justify-center items-center">
                          <button
                            onClick={handleCancel}
                            className="p-1 bg-white/5 hover:bg-white/10 text-gray-400 rounded-md border border-white/5 transition"
                            title="Cancel Edit"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleSave(item.id)}
                            className="p-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 rounded-md border border-emerald-500/25 transition"
                            title="Save Limit Price"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => handleEdit(item)}
                          className="px-2 py-1.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/25 rounded-lg text-[10px] font-semibold flex items-center gap-1.5 mx-auto transition"
                        >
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
