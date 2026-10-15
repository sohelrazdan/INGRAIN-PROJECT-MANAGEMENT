import React, { useState } from 'react';
import { SalesCategoryRecord } from '../types.ts';
import { X, Plus, Trash2, Tag, Check } from 'lucide-react';

interface SalesCategoryManagerModalProps {
  isOpen: boolean;
  categories: SalesCategoryRecord[];
  onClose: () => void;
  onAddCategory: (name: string) => Promise<void>;
  onDeleteCategory: (id: string) => Promise<void>;
}

export const SalesCategoryManagerModal: React.FC<SalesCategoryManagerModalProps> = ({
  isOpen,
  categories,
  onClose,
  onAddCategory,
  onDeleteCategory,
}) => {
  const [newCategoryName, setNewCategoryName] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;

    // Check duplicate
    if (categories.some((c) => c.name.toLowerCase() === newCategoryName.trim().toLowerCase())) {
      setError('This category already exists.');
      return;
    }

    setIsAdding(true);
    setError('');
    try {
      await onAddCategory(newCategoryName.trim());
      setNewCategoryName('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to add category');
    } finally {
      setIsAdding(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDeleteCategory(id);
    } catch (err: unknown) {
      console.error(err);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-gray-200 overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="p-6 bg-[#34383B] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FF7900] flex items-center justify-center text-white shadow-sm">
              <Tag className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Sales Categories</h3>
              <p className="text-xs text-gray-300">Admin Configuration for Field 14</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form to Add New Category */}
        <form onSubmit={handleAdd} className="p-4 bg-gray-50 border-b border-gray-200 shrink-0">
          <label className="block text-xs font-semibold text-[#34383B] mb-1.5">
            Add New Sales Category
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => {
                setNewCategoryName(e.target.value);
                setError('');
              }}
              placeholder="e.g. Strategic Anchor / Tender"
              className="flex-1 px-3 py-2 text-xs sm:text-sm bg-white rounded-lg border border-gray-300 focus:border-[#FF7900] focus:ring-1 focus:ring-[#FF7900] focus:outline-none"
            />
            <button
              type="submit"
              disabled={isAdding || !newCategoryName.trim()}
              className="px-4 py-2 bg-[#FF7900] hover:bg-[#E06A00] disabled:bg-gray-300 text-white font-semibold text-xs rounded-lg transition-colors flex items-center gap-1 shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
          {error && <p className="text-[11px] text-red-600 mt-1">{error}</p>}
        </form>

        {/* Existing Categories List */}
        <div className="p-4 overflow-y-auto flex-1 space-y-2">
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
            Current Configured Categories ({categories.length})
          </div>

          {categories.length === 0 ? (
            <div className="text-center py-8 text-xs text-gray-400">
              No categories configured yet. Users can enter custom categories on the registration form until defined here.
            </div>
          ) : (
            categories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between p-2.5 rounded-lg border border-gray-200 bg-white hover:border-gray-300 transition-colors text-sm"
              >
                <span className="font-medium text-[#34383B]">{cat.name}</span>
                <button
                  type="button"
                  disabled={deletingId === cat.id}
                  onClick={() => handleDelete(cat.id)}
                  className="p-1 text-gray-400 hover:text-red-500 rounded transition-colors"
                  title="Delete category"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-50 border-t border-gray-200 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#34383B] text-white text-xs font-semibold hover:bg-black transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
