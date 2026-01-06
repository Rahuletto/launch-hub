import { useState, useEffect, useMemo } from 'react';
import { HiPlus, HiChevronDown, HiRefresh } from 'react-icons/hi';
import { BiGitMerge } from 'react-icons/bi';
import { useApp, useCategories } from '../../context/AppContext';
import { useAllProducts, useProducts } from '../../context/ProductContext';
import { useShowToast } from '../../utils/toast';
import { Icon } from '../../components/Icons';
import { CategoriesTabProps } from './types';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { isGeneralCategory } from '../../utils/categoryUtils';

export const CategoriesTab = ({ setError, onViewListings, onSettingsChange }: CategoriesTabProps) => {
  const { refetchSettings } = useApp();
  const showToast = useShowToast();
  const { all: allCategories } = useCategories();
  const { allProducts, launchedProducts } = useAllProducts();
  const { refresh } = useProducts();

  const [availableCategories, setAvailableCategories] = useState<string[]>(allCategories);
  const [newCategory, setNewCategory] = useState('');
  const [loading, setLoading] = useState<string | null>(null);
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [mergeTarget, setMergeTarget] = useState<string | null>(null);
  const [mergeInto, setMergeInto] = useState('');
  const [deleteConfirmCategory, setDeleteConfirmCategory] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [editingSuggestion, setEditingSuggestion] = useState<string | null>(null);
  const [editSuggestionValue, setEditSuggestionValue] = useState('');
  const [mergeSuggestion, setMergeSuggestion] = useState<string | null>(null);
  const [mergeSuggestionInto, setMergeSuggestionInto] = useState('');
  const [merging, setMerging] = useState(false);
  const [isReloading, setIsReloading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setInitialLoading(false), 500);
    return () => clearTimeout(timer);
  }, []);

  const handleReload = async () => {
    setIsReloading(true);
    try {
      await refetchSettings();
      await refresh();
      onSettingsChange();
      showToast('Categories Refreshed', 'success');
    } catch (err) {
      setError('Failed to refresh categories');
    } finally {
      setIsReloading(false);
    }
  };

  useEffect(() => {
    // Just use the official categories as-is (no forced General injection)
    setAvailableCategories(allCategories);
  }, [allCategories]);

  const otherSubcategories = useMemo(() => {
    const officialSet = new Set(availableCategories.map((c) => c.toLowerCase()));
    const suggestions = new Map<string, number>();

    for (const product of allProducts) {
      if (product.genre && !officialSet.has(product.genre.toLowerCase())) {
        suggestions.set(product.genre, (suggestions.get(product.genre) || 0) + 1);
      }
    }

    // Convert to array and sort - General always at the top if present
    const result = Array.from(suggestions.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => {
        // General always first
        if (isGeneralCategory(a.name)) return -1;
        if (isGeneralCategory(b.name)) return 1;
        // Then sort by count descending
        return b.count - a.count;
      });

    return result;
  }, [allProducts, availableCategories]);

  
  const getCategoryCount = (category: string) => {
    return launchedProducts.filter((p) => p.genre === category).length;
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
      setNewCategory('');
      await refetchSettings();
      onSettingsChange();
      showToast('Category Added', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add category');
    } finally {
      setLoading(null);
    }
  };

  const handleDeleteClick = (category: string) => {
    setDeleteConfirmCategory(category);
  };

  const handleDelete = async () => {
    if (!deleteConfirmCategory) return;
    const category = deleteConfirmCategory;
    
    // Prevent deleting "General"
    if (category.toLowerCase() === 'general') {
      setError('"General" cannot be deleted as it is the default category');
      setDeleteConfirmCategory(null);
      return;
    }
    
    setDeleting(true);
    try {
      // Reassign products to "General" before deleting the category
      const res = await fetch('/api/settings/delete-category', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, reassignTo: 'General' }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to delete category');
      }

      setAvailableCategories((prev) => prev.filter((c) => c !== category));
      await refetchSettings();
      await refresh();
      onSettingsChange();
      showToast('Category Deleted', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete category');
    } finally {
      setDeleting(false);
      setDeleteConfirmCategory(null);
    }
  };

  const handleStartEdit = (category: string) => {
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

      // Wait for both settings and products to update BEFORE updating local state
      // This prevents the race condition where old name briefly appears in suggestions
      await Promise.all([refetchSettings(), refresh()]);
      onSettingsChange();
      
      // Now update local state (this will cause otherSubcategories to recalculate)
      setAvailableCategories((prev) =>
        prev.map((c) => (c === editingCategory ? editValue.trim() : c))
      );
      showToast('Changes Saved', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rename category');
    } finally {
      setLoading(null);
      setEditingCategory(null);
      setEditValue('');
    }
  };

  const handleStartMerge = (category: string) => {
    setMergeTarget(category);
    setMergeInto('');
  };

  const handleConfirmMerge = async () => {
    if (!mergeTarget || !mergeInto) return;

    setMerging(true);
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
      await refetchSettings();
      await refresh();
      onSettingsChange();
      showToast('Category Merged', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to merge category');
    } finally {
      setMerging(false);
      setMergeTarget(null);
      setMergeInto('');
    }
  };

  const handleAddSubcategoryAsOfficial = async (subcategory: string) => {
    setLoading(subcategory);
    try {
      const res = await fetch('/api/post-settings/add-category', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: subcategory }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to add category');
      }

      setAvailableCategories((prev) => [...prev, subcategory]);
      await refetchSettings();
      onSettingsChange();
      showToast('Category Added as Official', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add category');
    } finally {
      setLoading(null);
    }
  };

  const handleSaveSubcategoryEdit = async () => {
    if (!editingSuggestion || !editSuggestionValue.trim()) return;
    if (editSuggestionValue.trim() === editingSuggestion) {
      setEditingSuggestion(null);
      setEditSuggestionValue('');
      return;
    }

    try {
      const lowerSuggestion = editingSuggestion.toLowerCase();
      const productsToUpdate = allProducts.filter((p) => p.genre?.toLowerCase() === lowerSuggestion);
      for (const product of productsToUpdate) {
        await fetch(`/api/products/${product.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ genre: editSuggestionValue.trim() }),
        });
      }

      await refresh();
      showToast('Subcategory Renamed', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rename subcategory');
    } finally {
      setLoading(null);
      setEditingSuggestion(null);
      setEditSuggestionValue('');
    }
  };

  const handleDeleteSubcategory = async (subcategory: string) => {
    setLoading(subcategory);
    try {
      const productsToUpdate = allProducts.filter((p) => p.genre === subcategory);
      for (const product of productsToUpdate) {
        await fetch(`/api/products/${product.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ genre: 'General' }),
        });
      }

      await refresh();
      showToast('Subcategory Removed', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete subcategory');
    } finally {
      setLoading(null);
    }
  };

  const handleConfirmSubcategoryMerge = async () => {
    if (!mergeSuggestion || !mergeSuggestionInto) return;

    try {
      const lowerSuggestion = mergeSuggestion.toLowerCase();
      const productsToUpdate = allProducts.filter((p) => p.genre?.toLowerCase() === lowerSuggestion);
      for (const product of productsToUpdate) {
        await fetch(`/api/products/${product.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ genre: mergeSuggestionInto }),
        });
      }

      await refresh();
      showToast('Subcategory Merged', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to merge subcategory');
    } finally {
      setLoading(null);
      setMergeSuggestion(null);
      setMergeSuggestionInto('');
    }
  };

  if (initialLoading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin w-6 h-6 border-2 border-accent border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Categories</h2>
        <button
          onClick={handleReload}
          disabled={isReloading}
          className="p-2 hover:bg-bg-hover rounded-lg cursor-pointer"
          title="Refresh categories"
        >
          <HiRefresh className={`w-5 h-5 ${isReloading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={newCategory}
          onChange={(e) => setNewCategory(e.target.value.slice(0, 20))}
          onKeyDown={(e) => e.key === 'Enter' && handleAddCategory()}
          className="flex-1 px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent bg-bg-primary"
          placeholder="Add new category..."
          maxLength={20}
        />
        <button
          onClick={handleAddCategory}
          disabled={loading === 'new' || !newCategory.trim()}
          className="px-4 py-2 bg-accent text-white rounded-lg cursor-pointer hover:bg-accent-hover disabled:opacity-50"
        >
          <Icon name="add" variant="fill" className="w-5 h-5" />
        </button>
      </div>

      <div className="flex flex-col">
        {availableCategories.length === 0 && otherSubcategories.length === 0 ? (
          <div className="p-4 text-center text-text-tertiary text-sm">
            No categories yet. Add one above.
          </div>
        ) : (
          <>
            {availableCategories.map((cat, index) => (
              <div
                key={cat}
                className={`flex items-center justify-between py-2 px-3 ${index !== availableCategories.length - 1 ? 'border-b border-border-secondary' : ''
                  }`}
              >
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <Icon
                    name="view-grid"
                    variant="outline"
                    className="w-4 h-4 text-text-tertiary flex-shrink-0"
                  />
                  {editingCategory === cat ? (
                    <div className="flex items-center gap-2 flex-1">
                      <input
                        type="text"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && !loading && handleSaveEdit()}
                        className="flex-1 px-2 py-1 text-sm border border-accent rounded focus:outline-none disabled:opacity-50"
                        autoFocus
                        disabled={loading === cat}
                      />
                      <button
                        onClick={handleSaveEdit}
                        disabled={loading === cat}
                        className="text-xs px-2 py-1 bg-accent text-white rounded cursor-pointer disabled:opacity-70 flex items-center gap-1"
                      >
                        {loading === cat ? (
                          <>
                            <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                            Saving
                          </>
                        ) : (
                          'Save'
                        )}
                      </button>
                      <button
                        onClick={() => setEditingCategory(null)}
                        disabled={loading === cat}
                        className="text-xs px-2 py-1 bg-bg-tertiary rounded cursor-pointer disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <span className="text-sm truncate text-text-primary">{cat}</span>
                  )}
                </div>

                <button
                  onClick={() => onViewListings(cat)}
                  className="px-3 text-sm text-text-secondary hover:text-accent hover:underline cursor-pointer whitespace-nowrap"
                >
                  {getCategoryCount(cat)} {getCategoryCount(cat) === 1 ? 'Listing' : 'Listings'}
                </button>

                <div className="flex items-center gap-0.5">
                  {cat.toLowerCase() !== 'general' && (
                    <>
                      <button
                        onClick={() => handleStartEdit(cat)}
                        className="p-1.5 hover:bg-bg-hover rounded cursor-pointer text-text-muted hover:text-accent"
                        title="Edit"
                      >
                        <Icon name="edit" variant="outline" className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleStartMerge(cat)}
                        disabled={merging && mergeTarget === cat}
                        className="p-1.5 hover:bg-bg-hover rounded cursor-pointer text-text-muted hover:text-warning disabled:opacity-50"
                        title="Merge"
                      >
                        {merging && mergeTarget === cat ? (
                          <div className="w-4 h-4 border-2 border-warning/30 border-t-warning rounded-full animate-spin" />
                        ) : (
                          <BiGitMerge className="w-4 h-4" />
                        )}
                      </button>
                      <button
                        onClick={() => handleDeleteClick(cat)}
                        disabled={deleting && deleteConfirmCategory === cat}
                        className="p-1.5 hover:bg-error/10 rounded cursor-pointer text-text-muted hover:text-error disabled:opacity-50"
                        title="Delete"
                      >
                        {deleting && deleteConfirmCategory === cat ? (
                          <div className="w-4 h-4 border-2 border-error/30 border-t-error rounded-full animate-spin" />
                        ) : (
                          <Icon name="delete" variant="outline" className="w-4 h-4" />
                        )}
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}

            {/* Show spinner during loading, merging, or deleting, suggestions only when idle */}
            {loading || merging || deleting ? (
              <div className="mt-6 flex items-center justify-center py-8">
                <svg className="animate-spin h-5 w-5 text-accent" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
              </div>
            ) : otherSubcategories.length > 0 && (
              <div className="mt-6">
                <div className="mb-3">
                  <h3 className="text-base font-semibold">Suggestion</h3>
                  <p className="text-sm text-text-tertiary">
                    Below are the custom category names users entered under 'Others.' You can add
                    them as new categories or merge them into an existing category.
                  </p>
                </div>

                <div className="flex flex-col">
                  {otherSubcategories.map((subcategory, index) => (
                    <div
                      key={subcategory.name}
                      className={`flex items-center justify-between py-2 px-3 ${index !== otherSubcategories.length - 1
                        ? 'border-b border-border-secondary'
                        : ''
                        } bg-bg-primary`}
                    >
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <Icon
                          name="view-grid"
                          variant="outline"
                          className="w-4 h-4 text-text-tertiary flex-shrink-0"
                        />
                        {editingSuggestion === subcategory.name ? (
                          <div className="flex items-center gap-2 flex-1">
                            <input
                              type="text"
                              value={editSuggestionValue}
                              onChange={(e) => setEditSuggestionValue(e.target.value)}
                              onKeyDown={(e) => e.key === 'Enter' && handleSaveSubcategoryEdit()}
                              className="flex-1 px-2 py-1 text-sm border border-accent rounded focus:outline-none"
                              autoFocus
                            />
                            <button
                              onClick={handleSaveSubcategoryEdit}
                              className="text-xs px-2 py-1 bg-accent text-white rounded cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              onClick={() => setEditingSuggestion(null)}
                              className="text-xs px-2 py-1 bg-bg-tertiary rounded cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <span className="text-sm truncate text-text-primary flex items-center gap-2">
                            Others - {subcategory.name}
                            {isGeneralCategory(subcategory.name) && (
                              <span className="text-xs bg-accent/10 text-accent px-1.5 py-0.5 rounded">
                                Default
                              </span>
                            )}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-0.5">
                        {/* Hide all action buttons for General - it must stay in Others as fallback */}
                        {!isGeneralCategory(subcategory.name) && (
                          <>
                            <button
                              onClick={() => handleAddSubcategoryAsOfficial(subcategory.name)}
                              disabled={loading === subcategory.name}
                              className="p-1.5 hover:bg-accent/10 rounded cursor-pointer text-text-muted hover:text-accent disabled:opacity-50"
                              title="Add as Official Category"
                            >
                              <HiPlus className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                setMergeSuggestion(subcategory.name);
                                setMergeSuggestionInto('');
                              }}
                              className="p-1.5 hover:bg-bg-hover rounded cursor-pointer text-text-muted hover:text-warning"
                              title="Merge into Official"
                            >
                              <BiGitMerge className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteSubcategory(subcategory.name)}
                              disabled={loading === subcategory.name}
                              className="p-1.5 hover:bg-error/10 rounded cursor-pointer text-text-muted hover:text-error disabled:opacity-50"
                              title="Delete"
                            >
                              <Icon name="delete" variant="outline" className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {mergeTarget && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-bg-elevated rounded-xl shadow-2xl w-full max-w-md p-4">
            <h3 className="text-lg font-semibold mb-4">Merge "{mergeTarget}"</h3>
            <p className="text-sm text-text-secondary mb-4">
              Select a category to merge "{mergeTarget}" into. All launches will be reassigned.
            </p>
            <div className="relative mb-4">
              <select
                value={mergeInto}
                onChange={(e) => setMergeInto(e.target.value)}
                disabled={merging}
                className="w-full px-3 py-2 border border-border-primary rounded-lg bg-bg-primary appearance-none pr-8 cursor-pointer disabled:opacity-50"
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
              <HiChevronDown className="w-4 h-4 text-text-muted absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setMergeTarget(null)}
                disabled={merging}
                className="flex-1 px-4 py-2 bg-bg-tertiary rounded-lg cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmMerge}
                disabled={!mergeInto || merging}
                className="flex-1 px-4 py-2 bg-accent text-white rounded-lg cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {merging ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Merging...
                  </>
                ) : (
                  'Merge'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {mergeSuggestion && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-bg-elevated rounded-xl shadow-2xl w-full max-w-md p-4">
            <h3 className="text-lg font-semibold mb-4">Merge "{mergeSuggestion}"</h3>
            <p className="text-sm text-text-secondary mb-4">
              Select an official category to merge this subcategory into.
            </p>
            <div className="relative mb-4">
              <select
                value={mergeSuggestionInto}
                onChange={(e) => setMergeSuggestionInto(e.target.value)}
                disabled={merging}
                className="w-full px-3 py-2 border border-border-primary rounded-lg bg-bg-primary appearance-none pr-8 cursor-pointer disabled:opacity-50"
              >
                <option value="">Select category...</option>
                {availableCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <HiChevronDown className="w-4 h-4 text-text-muted absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setMergeSuggestion(null)}
                disabled={merging}
                className="flex-1 px-4 py-2 bg-bg-tertiary rounded-lg cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmSubcategoryMerge}
                disabled={!mergeSuggestionInto || merging}
                className="flex-1 px-4 py-2 bg-accent text-white rounded-lg cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {merging ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Merging...
                  </>
                ) : (
                  'Merge'
                )}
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
              Launches using this category will be moved to "Others - General".
            </p>
            <div className="bg-warning/10 border border-warning/30 rounded-lg p-3 text-warning text-xs">
              <strong>Tip:</strong> Consider using "Merge Into..." instead to reassign launches to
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
