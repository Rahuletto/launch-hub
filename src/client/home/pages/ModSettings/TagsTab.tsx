import { useState, useEffect, useMemo } from 'react';
import { HiPlus, HiRefresh, HiChevronDown } from 'react-icons/hi';
import { BiGitMerge } from 'react-icons/bi';
import { BsHash } from 'react-icons/bs';
import { useApp, useTags } from '../../context/AppContext';
import { useAllProducts, useProducts } from '../../context/ProductContext';
import { useShowToast } from '../../utils/toast';
import { Icon } from '../../components/Icons';
import { TagsTabProps } from './types';
import { ConfirmDialog } from '../../components/ConfirmDialog';

export const TagsTab = ({ setError, onViewListings, onSettingsChange }: TagsTabProps) => {
  const { refetchSettings } = useApp();
  const showToast = useShowToast();
  const { all: allTags } = useTags();

  const { allProducts, launchedProducts } = useAllProducts();
  const { refresh } = useProducts();

  const [newTag, setNewTag] = useState('');
  const [loading, setLoading] = useState<string | null>(null);
  const [editingTag, setEditingTag] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [mergeTarget, setMergeTarget] = useState<string | null>(null);
  const [mergeInto, setMergeInto] = useState('');
  const [deleteConfirmTag, setDeleteConfirmTag] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [editingSuggestion, setEditingSuggestion] = useState<string | null>(null);
  const [editSuggestionValue, setEditSuggestionValue] = useState('');
  const [mergeSuggestion, setMergeSuggestion] = useState<string | null>(null);
  const [mergeSuggestionInto, setMergeSuggestionInto] = useState('');
  const [merging, setMerging] = useState(false);
  const [isReloading, setIsReloading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [isOperationInProgress, setIsOperationInProgress] = useState(false);

  // Derived loading state for full-tab overlay
  const isAnyLoading = initialLoading || isReloading || isOperationInProgress;

  useEffect(() => {
    const timer = setTimeout(() => setInitialLoading(false), 500);
    return () => clearTimeout(timer);
  }, []);

  const handleReload = async () => {
    setIsReloading(true);
    try {
      await Promise.all([refetchSettings(), refresh()]);
      await onSettingsChange();
      showToast('Tags Refreshed', 'success');
    } catch {
      setError('Failed to refresh tags');
    } finally {
      setIsReloading(false);
    }
  };

  // Deduplicate tags to prevent duplicates after merge
  const uniqueTags = useMemo(() => {
    const seen = new Set<string>();
    return allTags.filter((t) => {
      const lower = t.toLowerCase();
      if (seen.has(lower)) return false;
      seen.add(lower);
      return true;
    });
  }, [allTags]);

  const otherSubtags = useMemo(() => {
    const officialSet = new Set(uniqueTags.map((t) => t.toLowerCase()));
    const suggestions = new Map<string, number>();

    for (const product of allProducts) {
      for (const tag of product.tags || []) {
        if (!officialSet.has(tag.toLowerCase())) {
          suggestions.set(tag, (suggestions.get(tag) || 0) + 1);
        }
      }
    }

    return Array.from(suggestions.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [allProducts, uniqueTags]);

  const getTagCount = (tag: string) => {
    return launchedProducts.filter((p) => p.tags?.includes(tag)).length;
  };

  const handleAddTag = async () => {
    const trimmed = newTag.trim();
    if (!trimmed) return;

    if (allTags.includes(trimmed)) {
      setError('Tag already exists');
      return;
    }

    setLoading('new');
    setIsOperationInProgress(true);
    try {
      const res = await fetch('/api/post-settings/add-tag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tag: trimmed }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to add tag');
      }

      await Promise.all([refetchSettings(), refresh()]);
      await onSettingsChange();
      setNewTag('');
      showToast('Tag Added', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add tag');
    } finally {
      setLoading(null);
      setIsOperationInProgress(false);
    }
  };

  const handleDeleteClick = (tag: string) => {
    setDeleteConfirmTag(tag);
  };

  const handleDelete = async () => {
    if (!deleteConfirmTag) return;
    const tag = deleteConfirmTag;

    setDeleting(true);
    setIsOperationInProgress(true);
    try {
      // 1. Thoroughly clean products first to remove this tag
      const productsToUpdate = allProducts.filter((p) => p.tags?.includes(tag));
      for (const product of productsToUpdate) {
        const updatedTags = (product.tags || []).filter((t) => t !== tag);
        await fetch(`/api/products/${product.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tags: updatedTags }),
        });
      }

      // 2. Delete official record
      const res = await fetch('/api/settings/delete-tag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tag }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to delete tag');
      }

      await Promise.all([refetchSettings(), refresh()]);
      await onSettingsChange();

      showToast('Tag Deleted Completely', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete tag');
    } finally {
      setDeleting(false);
      setIsOperationInProgress(false);
      setDeleteConfirmTag(null);
    }
  };

  const handleStartEdit = (tag: string) => {
    setEditingTag(tag);
    setEditValue(tag);
  };

  const handleSaveEdit = async () => {
    if (!editingTag || !editValue.trim()) return;
    if (editValue.trim() === editingTag) {
      setEditingTag(null);
      setEditValue('');
      return;
    }

    setLoading(editingTag);
    try {
      const res = await fetch('/api/settings/rename-tag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ oldName: editingTag, newName: editValue.trim() }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to rename tag');
      }

      setIsOperationInProgress(true);
      try {
        await Promise.all([refetchSettings(), refresh()]);
        await onSettingsChange();
        showToast('Changes Saved', 'success');
      } finally {
        setIsOperationInProgress(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rename tag');
    } finally {
      setLoading(null);
      setEditingTag(null);
      setEditValue('');
    }
  };

  const handleStartMerge = (tag: string) => {
    setMergeTarget(tag);
    setMergeInto('');
  };

  const handleConfirmMerge = async () => {
    if (!mergeTarget || !mergeInto) return;

    setMerging(true);
    try {
      const res = await fetch('/api/settings/merge-tag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: mergeTarget, target: mergeInto }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to merge tag');
      }

      setIsOperationInProgress(true);
      try {
        await Promise.all([refetchSettings(), refresh()]);
        await onSettingsChange();
        showToast('Tag Merged', 'success');
      } finally {
        setIsOperationInProgress(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to merge tag');
    } finally {
      setMerging(false);
      setMergeTarget(null);
      setMergeInto('');
    }
  };

  const handleAddSubtagAsOfficial = async (subtag: string) => {
    setLoading(subtag);
    try {
      const res = await fetch('/api/post-settings/add-tag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tag: subtag }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to add tag');
      }

      setIsOperationInProgress(true);
      try {
        await Promise.all([refetchSettings(), refresh()]);
        await onSettingsChange();
        showToast('Tag Added as Official', 'success');
      } finally {
        setIsOperationInProgress(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add official tag');
    } finally {
      setLoading(null);
    }
  };

  const handleSaveSubtagEdit = async () => {
    if (!editingSuggestion || !editSuggestionValue.trim()) return;
    if (editSuggestionValue.trim() === editingSuggestion) {
      setEditingSuggestion(null);
      setEditSuggestionValue('');
      return;
    }

    setIsOperationInProgress(true);
    try {
      const lowerSuggestion = editingSuggestion.toLowerCase();
      const productsToUpdate = allProducts.filter((p) =>
        p.tags?.some((t) => t.toLowerCase() === lowerSuggestion)
      );
      for (const product of productsToUpdate) {
        const updatedTags = (product.tags || []).map((t) =>
          t.toLowerCase() === lowerSuggestion ? editSuggestionValue.trim() : t
        );
        await fetch(`/api/products/${product.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tags: updatedTags }),
        });
      }

      await Promise.all([refresh(), onSettingsChange()]);
      showToast('Subtag Renamed', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rename subtag');
    } finally {
      setIsOperationInProgress(false);
      setLoading(null);
      setEditingSuggestion(null);
      setEditSuggestionValue('');
    }
  };

  const handleDeleteSubtag = async (subtag: string) => {
    setIsOperationInProgress(true);
    try {
      const productsToUpdate = allProducts.filter((p) => p.tags?.includes(subtag));
      for (const product of productsToUpdate) {
        const updatedTags = (product.tags || []).filter((t) => t !== subtag);
        await fetch(`/api/products/${product.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tags: updatedTags }),
        });
      }

      await Promise.all([refresh(), onSettingsChange()]);
      showToast('Subtag Removed', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete subtag');
    } finally {
      setIsOperationInProgress(false);
      setLoading(null);
    }
  };

  const handleConfirmSubtagMerge = async () => {
    if (!mergeSuggestion || !mergeSuggestionInto) return;

    setMerging(true);
    setIsOperationInProgress(true);
    try {
      const lowerSuggestion = mergeSuggestion.toLowerCase();
      const productsToUpdate = allProducts.filter((p) =>
        p.tags?.some((t) => t.toLowerCase() === lowerSuggestion)
      );
      for (const product of productsToUpdate) {
        const lowerTarget = mergeSuggestionInto.toLowerCase();
        const updatedTags = (product.tags || [])
          .filter((t) => t.toLowerCase() !== lowerSuggestion)
          .concat(
            product.tags?.some((t) => t.toLowerCase() === lowerTarget) ? [] : [mergeSuggestionInto]
          );
        await fetch(`/api/products/${product.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tags: updatedTags }),
        });
      }

      await Promise.all([refresh(), onSettingsChange()]);
      showToast('Subtag Merged', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to merge subtag');
    } finally {
      setMerging(false);
      setIsOperationInProgress(false);
      setLoading(null);
      setMergeSuggestion(null);
      setMergeSuggestionInto('');
    }
  };

  return (
    <div className="flex flex-col gap-4 relative">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Tags</h2>
        <button
          onClick={handleReload}
          disabled={isReloading}
          className="p-2 hover:bg-bg-hover rounded-lg cursor-pointer"
          title="Refresh tags"
        >
          <HiRefresh className={`w-5 h-5 ${isReloading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={newTag}
          onChange={(e) => setNewTag(e.target.value.slice(0, 20))}
          onKeyDown={(e) => e.key === 'Enter' && handleAddTag()}
          className="flex-1 px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent bg-bg-primary"
          placeholder="Add new tag..."
          maxLength={20}
        />
        <button
          onClick={handleAddTag}
          disabled={loading === 'new' || !newTag.trim()}
          className="px-4 py-2 bg-accent text-white rounded-lg cursor-pointer hover:bg-accent-hover disabled:opacity-50"
        >
          <Icon name="add" variant="fill" className="w-5 h-5" />
        </button>
      </div>

      <div className="flex flex-col">
        {isAnyLoading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin w-6 h-6 border-2 border-accent border-t-transparent rounded-full" />
          </div>
        ) : uniqueTags.length === 0 && otherSubtags.length === 0 ? (
          <div className="p-4 text-center text-text-tertiary text-sm">
            No tags yet. Add one above.
          </div>
        ) : (
          <>
            {uniqueTags.map((tag, index) => (
              <div
                key={tag}
                className={`flex items-center justify-between py-2 px-3 ${
                  index !== allTags.length - 1 ? 'border-b border-border-secondary' : ''
                }`}
              >
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <BsHash className="w-4 h-4 text-text-tertiary flex-shrink-0" />
                  {editingTag === tag ? (
                    <div className="flex items-center gap-2 flex-1">
                      <input
                        type="text"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && !loading && handleSaveEdit()}
                        className="flex-1 px-2 py-1 text-sm border border-accent rounded focus:outline-none disabled:opacity-50"
                        autoFocus
                        disabled={loading === tag}
                      />
                      <button
                        onClick={handleSaveEdit}
                        disabled={loading === tag}
                        className="text-xs px-2 py-1 bg-accent text-white rounded cursor-pointer disabled:opacity-70 flex items-center gap-1"
                      >
                        {loading === tag ? (
                          <>
                            <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24">
                              <circle
                                className="opacity-25"
                                cx="12"
                                cy="12"
                                r="10"
                                stroke="currentColor"
                                strokeWidth="4"
                                fill="none"
                              />
                              <path
                                className="opacity-75"
                                fill="currentColor"
                                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                              />
                            </svg>
                            Saving
                          </>
                        ) : (
                          'Save'
                        )}
                      </button>
                      <button
                        onClick={() => setEditingTag(null)}
                        disabled={loading === tag}
                        className="text-xs px-2 py-1 bg-bg-tertiary rounded cursor-pointer disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <span className="text-sm truncate text-text-primary">{tag}</span>
                  )}
                </div>

                <button
                  onClick={() => onViewListings(tag)}
                  className={`px-3 text-sm text-text-secondary hover:text-accent hover:underline cursor-pointer whitespace-nowrap ${editingTag === tag ? 'hidden sm:block' : ''}`}
                >
                  {getTagCount(tag)} {getTagCount(tag) === 1 ? 'Listing' : 'Listings'}
                </button>

                <div
                  className={`flex items-center gap-0.5 ${editingTag === tag ? 'hidden sm:flex' : ''}`}
                >
                  <button
                    onClick={() => handleStartEdit(tag)}
                    className="p-1.5 hover:bg-bg-hover rounded cursor-pointer text-text-muted hover:text-accent"
                    title="Edit"
                  >
                    <Icon name="edit" variant="outline" className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleStartMerge(tag)}
                    disabled={merging && mergeTarget === tag}
                    className="p-1.5 hover:bg-bg-hover rounded cursor-pointer text-text-muted hover:text-warning disabled:opacity-50"
                    title="Merge"
                  >
                    {merging && mergeTarget === tag ? (
                      <div className="w-4 h-4 border-2 border-warning/30 border-t-warning rounded-full animate-spin" />
                    ) : (
                      <BiGitMerge className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    onClick={() => handleDeleteClick(tag)}
                    disabled={deleting && deleteConfirmTag === tag}
                    className="p-1.5 hover:bg-error/10 rounded cursor-pointer text-text-muted hover:text-error disabled:opacity-50"
                    title="Delete"
                  >
                    {deleting && deleteConfirmTag === tag ? (
                      <div className="w-4 h-4 border-2 border-error/30 border-t-error rounded-full animate-spin" />
                    ) : (
                      <Icon name="delete" variant="outline" className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            ))}

            {otherSubtags.length > 0 && (
              <div className="mt-6">
                <div className="mb-3">
                  <h3 className="text-base font-semibold">Suggestion</h3>
                  <p className="text-sm text-text-tertiary">
                    Below are the custom tag names users entered under 'Others.' You can add them as
                    new tags or merge them into an existing tag.
                  </p>
                </div>

                <div className="flex flex-col">
                  {otherSubtags.map((subtag, index) => (
                    <div
                      key={subtag.name}
                      className={`flex items-center justify-between py-2 px-3 ${
                        index !== otherSubtags.length - 1 ? 'border-b border-border-secondary' : ''
                      } bg-bg-primary`}
                    >
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <BsHash className="w-4 h-4 text-text-tertiary flex-shrink-0" />
                        {editingSuggestion === subtag.name ? (
                          <div className="flex items-center gap-2 flex-1">
                            <input
                              type="text"
                              value={editSuggestionValue}
                              onChange={(e) => setEditSuggestionValue(e.target.value)}
                              onKeyDown={(e) => e.key === 'Enter' && handleSaveSubtagEdit()}
                              className="flex-1 px-2 py-1 text-sm border border-accent rounded focus:outline-none"
                              autoFocus
                            />
                            <button
                              onClick={handleSaveSubtagEdit}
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
                          <span className="text-sm truncate text-text-primary">
                            Others - #{subtag.name}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-0.5">
                        <button
                          onClick={() => handleAddSubtagAsOfficial(subtag.name)}
                          disabled={loading === subtag.name}
                          className="p-1.5 hover:bg-bg-hover rounded cursor-pointer text-text-muted hover:text-text-primary disabled:opacity-50"
                          title="Add as Official"
                        >
                          <HiPlus className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            setMergeSuggestion(subtag.name);
                            setMergeSuggestionInto('');
                          }}
                          className="p-1.5 hover:bg-bg-hover rounded cursor-pointer text-text-muted hover:text-text-primary"
                          title="Merge into Official"
                        >
                          <BiGitMerge className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteSubtag(subtag.name)}
                          disabled={loading === subtag.name}
                          className="p-1.5 hover:bg-bg-hover rounded cursor-pointer text-text-muted hover:text-text-primary disabled:opacity-50"
                          title="Delete permanently"
                        >
                          <Icon name="delete" variant="outline" className="w-4 h-4" />
                        </button>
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
              Select a tag to merge "{mergeTarget}" into. All launches will be reassigned.
            </p>
            <div className="relative mb-4">
              <select
                value={mergeInto}
                onChange={(e) => setMergeInto(e.target.value)}
                disabled={merging}
                className="w-full px-3 py-2 border border-border-primary rounded-lg bg-bg-primary appearance-none pr-8 cursor-pointer disabled:opacity-50"
              >
                <option value="">Select tag...</option>
                {allTags
                  .filter((t) => t !== mergeTarget)
                  .map((t) => (
                    <option key={t} value={t}>
                      {t}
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
              Select an official tag to merge this subtag into.
            </p>
            <div className="relative mb-4">
              <select
                value={mergeSuggestionInto}
                onChange={(e) => setMergeSuggestionInto(e.target.value)}
                disabled={merging}
                className="w-full px-3 py-2 border border-border-primary rounded-lg bg-bg-primary appearance-none pr-8 cursor-pointer disabled:opacity-50"
              >
                <option value="">Select tag...</option>
                {allTags.map((t) => (
                  <option key={t} value={t}>
                    {t}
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
                onClick={handleConfirmSubtagMerge}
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
        isOpen={deleteConfirmTag !== null}
        onClose={() => setDeleteConfirmTag(null)}
        onConfirm={handleDelete}
        title="Delete Tag"
        message={
          <div className="flex flex-col gap-3">
            <p>
              Are you sure you want to delete <strong>{deleteConfirmTag}</strong>?
            </p>
            <p className="text-text-tertiary text-xs">
              Launches using this tag will keep it as a custom tag under "Others".
            </p>
            <div className="bg-warning/10 border border-warning/30 rounded-lg p-3 text-warning text-xs">
              <strong>Tip:</strong> Consider using "Merge Into..." instead to reassign launches to
              an existing tag.
            </div>
          </div>
        }
        confirmText="Delete Tag"
        variant="warning"
        loading={deleting}
      />
    </div>
  );
};
