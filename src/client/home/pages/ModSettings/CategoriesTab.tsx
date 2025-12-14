import { useState, useEffect } from 'react';
import { HiCheck, HiRefresh } from 'react-icons/hi';
import { useApp, useCategories, useSubreddit } from '../../context/AppContext';
import { ProductData } from '../../../../shared/types/api';
import { Icon } from '../../components/Icons';
import { CategoriesTabProps } from './types';
import { ConfirmDialog } from '../../components/ConfirmDialog';

export const CategoriesTab = ({ setSuccess, setError, onViewListings }: CategoriesTabProps) => {
  const { refetchSettings } = useApp();
  const subredditName = useSubreddit();
  const { effective: effectiveCategories, all: allCategories } = useCategories();
  const [enabledCategories, setEnabledCategories] = useState<string[]>(effectiveCategories);
  const [availableCategories, setAvailableCategories] = useState<string[]>(allCategories);
  const [newCategory, setNewCategory] = useState('');
  const [loading, setLoading] = useState<string | null>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [mergeTarget, setMergeTarget] = useState<string | null>(null);
  const [mergeInto, setMergeInto] = useState('');
  const [products, setProducts] = useState<ProductData[]>([]);
  const [deleteConfirmCategory, setDeleteConfirmCategory] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setEnabledCategories(effectiveCategories);
    setAvailableCategories(allCategories);
  }, [effectiveCategories, allCategories]);

  useEffect(() => {
    if (!subredditName) return;
    const fetchProducts = async () => {
      try {
        // Use mod API to include ALL products (launched + scheduled)
        const res = await fetch('/api/mod/products');
        if (res.ok) {
          const data = await res.json();
          // Filter to only count launched and scheduled products
          const relevantProducts = data.filter(
            (p: ProductData) => p.status === 'launched' || p.status === 'scheduled'
          );
          setProducts(relevantProducts);
        }
      } catch (err) {
        console.error('Failed to fetch products for category counts:', err);
      }
    };
    void fetchProducts();
  }, [subredditName]);

  const getCategoryCount = (category: string) => {
    return products.filter((p) => p.genre === category).length;
  };

  const handleToggleCategory = async (category: string, enabled: boolean) => {
    setLoading(category);
    try {
      const res = await fetch('/api/post-settings/toggle-category', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, enabled }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || `Failed to ${enabled ? 'enable' : 'disable'} category`);
      }

      if (enabled) {
        setEnabledCategories((prev) => [...prev, category]);
      } else {
        setEnabledCategories((prev) => prev.filter((c) => c !== category));
      }
      await refetchSettings();
      setSuccess(`"${category}" ${enabled ? 'enabled' : 'disabled'} for this post`);
      setTimeout(() => setSuccess(null), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update category');
    } finally {
      setLoading(null);
    }
  };

  const handleAddCategory = async () => {
    const trimmed = newCategory.trim();
    if (!trimmed) return;

    if (availableCategories.includes(trimmed)) {
      setError('Category already exists');
      return;
    }

    setLoading('new');
    try {
      const res = await fetch('/api/post-settings/add-category', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: trimmed }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to add category');
      }

      setAvailableCategories((prev) => [...prev, trimmed]);
      setEnabledCategories((prev) => [...prev, trimmed]);
      setNewCategory('');
      await refetchSettings();
      setSuccess(`"${trimmed}" added and enabled`);
      setTimeout(() => setSuccess(null), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add category');
    } finally {
      setLoading(null);
    }
  };

  const handleDeleteClick = (category: string) => {
    setOpenMenu(null);
    setDeleteConfirmCategory(category);
  };

  const handleDelete = async () => {
    if (!deleteConfirmCategory) return;
    const category = deleteConfirmCategory;
    setDeleting(true);
    try {
      const res = await fetch('/api/settings/delete-category', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to delete category');
      }

      setAvailableCategories((prev) => prev.filter((c) => c !== category));
      setEnabledCategories((prev) => prev.filter((c) => c !== category));
      await refetchSettings();
      setSuccess(`"${category}" deleted. Products moved to "Other" category.`);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete category');
    } finally {
      setDeleting(false);
      setDeleteConfirmCategory(null);
    }
  };

  const handleStartEdit = (category: string) => {
    setOpenMenu(null);
    setEditingCategory(category);
    setEditValue(category);
  };

  const handleSaveEdit = async () => {
    if (!editingCategory || !editValue.trim()) return;
    if (editValue.trim() === editingCategory) {
      setEditingCategory(null);
      setEditValue('');
      return;
    }

    setLoading(editingCategory);
    try {
      const res = await fetch('/api/settings/rename-category', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oldName: editingCategory, newName: editValue.trim() }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to rename category');
      }

      setAvailableCategories((prev) =>
        prev.map((c) => (c === editingCategory ? editValue.trim() : c))
      );
      setEnabledCategories((prev) =>
        prev.map((c) => (c === editingCategory ? editValue.trim() : c))
      );
      await refetchSettings();
      setSuccess(`Category renamed to "${editValue.trim()}"`);
      setTimeout(() => setSuccess(null), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rename category');
    } finally {
      setLoading(null);
      setEditingCategory(null);
      setEditValue('');
    }
  };

  const handleStartMerge = (category: string) => {
    setOpenMenu(null);
    setMergeTarget(category);
    setMergeInto('');
  };

  const handleConfirmMerge = async () => {
    if (!mergeTarget || !mergeInto) return;

    setLoading(mergeTarget);
    try {
      const res = await fetch('/api/settings/merge-category', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: mergeTarget, target: mergeInto }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to merge category');
      }

      setAvailableCategories((prev) => prev.filter((c) => c !== mergeTarget));
      setEnabledCategories((prev) => prev.filter((c) => c !== mergeTarget));
      await refetchSettings();
      setSuccess(`"${mergeTarget}" merged into "${mergeInto}"`);
      setTimeout(() => setSuccess(null), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to merge category');
    } finally {
      setLoading(null);
      setMergeTarget(null);
      setMergeInto('');
    }
  };

  const isEnabled = (category: string) => enabledCategories.includes(category);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-lg font-semibold">Categories</h2>
        <p className="text-sm text-text-tertiary">Manage categories for product listings.</p>
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={newCategory}
          onChange={(e) => setNewCategory(e.target.value.slice(0, 25))}
          onKeyDown={(e) => e.key === 'Enter' && handleAddCategory()}
          className="flex-1 px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent bg-bg-primary"
          placeholder="Add new category..."
          maxLength={25}
        />
        <button
          onClick={handleAddCategory}
          disabled={loading === 'new' || !newCategory.trim()}
          className="px-4 py-2 bg-accent text-white rounded-lg cursor-pointer hover:bg-accent-hover disabled:opacity-50"
        >
          <Icon name="add" variant="fill" className="w-5 h-5" />
        </button>
      </div>

      <div className="flex flex-col border border-border-secondary rounded-xl overflow-hidden">
        {availableCategories.length === 0 ? (
          <div className="p-4 text-center text-text-tertiary text-sm">
            No categories yet. Add one above.
          </div>
        ) : (
          availableCategories.map((cat, index) => (
            <div
              key={cat}
              className={`flex items-center justify-between p-3 ${
                index !== availableCategories.length - 1 ? 'border-b border-border-secondary' : ''
              } ${isEnabled(cat) ? 'bg-bg-primary' : 'bg-bg-tertiary/50'}`}
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <button
                  onClick={() => handleToggleCategory(cat, !isEnabled(cat))}
                  disabled={loading === cat}
                  className={`w-5 h-5 rounded border-2 flex items-center justify-center cursor-pointer transition-colors ${
                    isEnabled(cat)
                      ? 'bg-accent border-accent text-white'
                      : 'border-border-primary hover:border-accent'
                  } disabled:opacity-50`}
                >
                  {isEnabled(cat) && <HiCheck className="w-3 h-3" />}
                </button>
                {editingCategory === cat ? (
                  <div className="flex items-center gap-2 flex-1">
                    <input
                      type="text"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit()}
                      className="flex-1 px-2 py-1 text-sm border border-accent rounded focus:outline-none"
                      autoFocus
                    />
                    <button
                      onClick={handleSaveEdit}
                      className="text-xs px-2 py-1 bg-accent text-white rounded cursor-pointer"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => setEditingCategory(null)}
                      className="text-xs px-2 py-1 bg-bg-tertiary rounded cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <span
                    className={`font-medium truncate ${isEnabled(cat) ? 'text-text-primary' : 'text-text-tertiary'}`}
                  >
                    {cat}
                  </span>
                )}
              </div>

              <button
                onClick={() => onViewListings(cat)}
                className="px-4 text-sm text-text-secondary hover:text-accent hover:underline cursor-pointer"
              >
                {getCategoryCount(cat)} {getCategoryCount(cat) === 1 ? 'Launch' : 'Launches'}
              </button>

              <div className="relative">
                <button
                  onClick={() => setOpenMenu(openMenu === cat ? null : cat)}
                  className="p-1.5 hover:bg-bg-hover rounded-lg cursor-pointer text-text-secondary"
                >
                  <Icon name="more" className="w-5 h-5" />
                </button>

                {openMenu === cat && (
                  <div className="absolute right-0 top-8 z-10 w-40 bg-bg-elevated border border-border-secondary rounded-lg shadow-lg overflow-hidden">
                    <button
                      onClick={() => handleStartEdit(cat)}
                      className="w-full px-3 py-2 text-sm text-left hover:bg-bg-hover flex items-center gap-2 cursor-pointer"
                    >
                      <Icon name="edit" variant="outline" className="w-4 h-4" />
                      Edit Name
                    </button>
                    <button
                      onClick={() => handleStartMerge(cat)}
                      className="w-full px-3 py-2 text-sm text-left hover:bg-bg-hover flex items-center gap-2 cursor-pointer"
                    >
                      <HiRefresh className="w-4 h-4" />
                      Merge Into...
                    </button>
                    <button
                      onClick={() => handleDeleteClick(cat)}
                      className="w-full px-3 py-2 text-sm text-left hover:bg-error/10 text-error flex items-center gap-2 cursor-pointer"
                    >
                      <Icon name="delete" variant="outline" className="w-4 h-4" />
                      Delete
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {mergeTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-bg-elevated rounded-xl shadow-2xl w-full max-w-sm p-4">
            <h3 className="text-lg font-semibold mb-4">Merge "{mergeTarget}"</h3>
            <p className="text-sm text-text-secondary mb-4">
              Select a category to merge "{mergeTarget}" into. All products will be reassigned.
            </p>
            <select
              value={mergeInto}
              onChange={(e) => setMergeInto(e.target.value)}
              className="w-full px-3 py-2 border border-border-primary rounded-lg mb-4 bg-bg-primary"
            >
              <option value="">Select category...</option>
              {availableCategories
                .filter((c) => c !== mergeTarget)
                .map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
            </select>
            <div className="flex gap-2">
              <button
                onClick={() => setMergeTarget(null)}
                className="flex-1 px-4 py-2 bg-bg-tertiary rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmMerge}
                disabled={!mergeInto}
                className="flex-1 px-4 py-2 bg-accent text-white rounded-lg cursor-pointer disabled:opacity-50"
              >
                Merge
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={deleteConfirmCategory !== null}
        onClose={() => setDeleteConfirmCategory(null)}
        onConfirm={handleDelete}
        title="Delete Category"
        message={
          <div className="flex flex-col gap-3">
            <p>
              Are you sure you want to delete <strong>"{deleteConfirmCategory}"</strong>?
            </p>
            <p className="text-text-tertiary text-xs">
              Products using this category will be moved to "Other" with "{deleteConfirmCategory}"
              as their custom category.
            </p>
            <div className="bg-warning/10 border border-warning/30 rounded-lg p-3 text-warning text-xs">
              <strong>Tip:</strong> Consider using "Merge Into..." instead to reassign products to
              an existing category.
            </div>
          </div>
        }
        confirmText="Delete Category"
        variant="warning"
        loading={deleting}
      />
    </div>
  );
};
