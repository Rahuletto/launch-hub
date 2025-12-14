import { useState, useEffect } from 'react';
import { HiCheck, HiRefresh } from 'react-icons/hi';
import { useApp, useTags, useSubreddit } from '../../context/AppContext';
import { ProductData } from '../../../../shared/types/api';
import { Icon } from '../../components/Icons';
import { TagsTabProps } from './types';
import { ConfirmDialog } from '../../components/ConfirmDialog';

export const TagsTab = ({ setSuccess, setError, onViewListings }: TagsTabProps) => {
  const { refetchSettings } = useApp();
  const subredditName = useSubreddit();
  const { effective: effectiveTags, all: allTags } = useTags();
  const [enabledTags, setEnabledTags] = useState<string[]>(effectiveTags);
  const [availableTags, setAvailableTags] = useState<string[]>(allTags);
  const [newTag, setNewTag] = useState('');
  const [loading, setLoading] = useState<string | null>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [editingTag, setEditingTag] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [mergeTarget, setMergeTarget] = useState<string | null>(null);
  const [mergeInto, setMergeInto] = useState('');
  const [products, setProducts] = useState<ProductData[]>([]);
  const [deleteConfirmTag, setDeleteConfirmTag] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setEnabledTags(effectiveTags);
    setAvailableTags(allTags);
  }, [effectiveTags, allTags]);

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
        console.error('Failed to fetch products for tag counts:', err);
      }
    };
    void fetchProducts();
  }, [subredditName]);

  const getTagCount = (tag: string) => {
    return products.filter((p) => p.tags?.includes(tag)).length;
  };

  const handleToggleTag = async (tag: string, enabled: boolean) => {
    setLoading(tag);
    try {
      const res = await fetch('/api/post-settings/toggle-tag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tag, enabled }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || `Failed to ${enabled ? 'enable' : 'disable'} tag`);
      }

      if (enabled) {
        setEnabledTags((prev) => [...prev, tag]);
      } else {
        setEnabledTags((prev) => prev.filter((t) => t !== tag));
      }
      await refetchSettings();
      setSuccess(`"${tag}" ${enabled ? 'enabled' : 'disabled'} for this post`);
      setTimeout(() => setSuccess(null), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update tag');
    } finally {
      setLoading(null);
    }
  };

  const handleAddTag = async () => {
    const trimmed = newTag.trim();
    if (!trimmed) return;

    if (availableTags.includes(trimmed)) {
      setError('Tag already exists');
      return;
    }

    setLoading('new');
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

      setAvailableTags((prev) => [...prev, trimmed]);
      setEnabledTags((prev) => [...prev, trimmed]);
      setNewTag('');
      await refetchSettings();
      setSuccess(`"${trimmed}" added and enabled`);
      setTimeout(() => setSuccess(null), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add tag');
    } finally {
      setLoading(null);
    }
  };

  const handleDeleteClick = (tag: string) => {
    setOpenMenu(null);
    setDeleteConfirmTag(tag);
  };

  const handleDelete = async () => {
    if (!deleteConfirmTag) return;
    const tag = deleteConfirmTag;
    setDeleting(true);
    try {
      const res = await fetch('/api/settings/delete-tag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tag }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to delete tag');
      }

      setAvailableTags((prev) => prev.filter((t) => t !== tag));
      setEnabledTags((prev) => prev.filter((t) => t !== tag));
      await refetchSettings();
      setSuccess(`"${tag}" deleted. Products will keep this as a custom tag.`);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete tag');
    } finally {
      setDeleting(false);
      setDeleteConfirmTag(null);
    }
  };

  const handleStartEdit = (tag: string) => {
    setOpenMenu(null);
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

      setAvailableTags((prev) => prev.map((t) => (t === editingTag ? editValue.trim() : t)));
      setEnabledTags((prev) => prev.map((t) => (t === editingTag ? editValue.trim() : t)));
      await refetchSettings();
      setSuccess(`Tag renamed to "${editValue.trim()}"`);
      setTimeout(() => setSuccess(null), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to rename tag');
    } finally {
      setLoading(null);
      setEditingTag(null);
      setEditValue('');
    }
  };

  const handleStartMerge = (tag: string) => {
    setOpenMenu(null);
    setMergeTarget(tag);
    setMergeInto('');
  };

  const handleConfirmMerge = async () => {
    if (!mergeTarget || !mergeInto) return;

    setLoading(mergeTarget);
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

      setAvailableTags((prev) => prev.filter((t) => t !== mergeTarget));
      setEnabledTags((prev) => prev.filter((t) => t !== mergeTarget));
      await refetchSettings();
      setSuccess(`"${mergeTarget}" merged into "${mergeInto}"`);
      setTimeout(() => setSuccess(null), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to merge tag');
    } finally {
      setLoading(null);
      setMergeTarget(null);
      setMergeInto('');
    }
  };

  const isEnabled = (tag: string) => enabledTags.includes(tag);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-lg font-semibold">Tags</h2>
        <p className="text-sm text-text-tertiary">Manage tags for product listings.</p>
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={newTag}
          onChange={(e) => setNewTag(e.target.value.slice(0, 25))}
          onKeyDown={(e) => e.key === 'Enter' && handleAddTag()}
          className="flex-1 px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent bg-bg-primary"
          placeholder="Add new tag..."
          maxLength={25}
        />
        <button
          onClick={handleAddTag}
          disabled={loading === 'new' || !newTag.trim()}
          className="px-4 py-2 bg-accent text-white rounded-lg cursor-pointer hover:bg-accent-hover disabled:opacity-50"
        >
          <Icon name="add" variant="fill" className="w-5 h-5" />
        </button>
      </div>

      <div className="flex flex-col border border-border-secondary rounded-xl overflow-hidden">
        {availableTags.length === 0 ? (
          <div className="p-4 text-center text-text-tertiary text-sm">
            No tags yet. Add one above.
          </div>
        ) : (
          availableTags.map((tag, index) => (
            <div
              key={tag}
              className={`flex items-center justify-between p-3 ${
                index !== availableTags.length - 1 ? 'border-b border-border-secondary' : ''
              } ${isEnabled(tag) ? 'bg-bg-primary' : 'bg-bg-tertiary/50'}`}
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <button
                  onClick={() => handleToggleTag(tag, !isEnabled(tag))}
                  disabled={loading === tag}
                  className={`w-5 h-5 rounded border-2 flex items-center justify-center cursor-pointer transition-colors ${
                    isEnabled(tag)
                      ? 'bg-accent border-accent text-white'
                      : 'border-border-primary hover:border-accent'
                  } disabled:opacity-50`}
                >
                  {isEnabled(tag) && <HiCheck className="w-3 h-3" />}
                </button>
                {editingTag === tag ? (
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
                      onClick={() => setEditingTag(null)}
                      className="text-xs px-2 py-1 bg-bg-tertiary rounded cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <span
                    className={`font-medium truncate ${isEnabled(tag) ? 'text-text-primary' : 'text-text-tertiary'}`}
                  >
                    {tag}
                  </span>
                )}
              </div>

              <button
                onClick={() => onViewListings(tag)}
                className="px-4 text-sm text-text-secondary hover:text-accent hover:underline cursor-pointer"
              >
                {getTagCount(tag)} {getTagCount(tag) === 1 ? 'Launch' : 'Launches'}
              </button>

              <div className="relative">
                <button
                  onClick={() => setOpenMenu(openMenu === tag ? null : tag)}
                  className="p-1.5 hover:bg-bg-hover rounded-lg cursor-pointer text-text-secondary"
                >
                  <Icon name="more" className="w-5 h-5" />
                </button>

                {openMenu === tag && (
                  <div className="absolute right-0 top-8 z-10 w-40 bg-bg-elevated border border-border-secondary rounded-lg shadow-lg overflow-hidden">
                    <button
                      onClick={() => handleStartEdit(tag)}
                      className="w-full px-3 py-2 text-sm text-left hover:bg-bg-hover flex items-center gap-2 cursor-pointer"
                    >
                      <Icon name="edit" variant="outline" className="w-4 h-4" />
                      Edit Name
                    </button>
                    <button
                      onClick={() => handleStartMerge(tag)}
                      className="w-full px-3 py-2 text-sm text-left hover:bg-bg-hover flex items-center gap-2 cursor-pointer"
                    >
                      <HiRefresh className="w-4 h-4" />
                      Merge Into...
                    </button>
                    <button
                      onClick={() => handleDeleteClick(tag)}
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
              Select a tag to merge "{mergeTarget}" into. All products will be reassigned.
            </p>
            <select
              value={mergeInto}
              onChange={(e) => setMergeInto(e.target.value)}
              className="w-full px-3 py-2 border border-border-primary rounded-lg mb-4 bg-bg-primary"
            >
              <option value="">Select tag...</option>
              {availableTags
                .filter((t) => t !== mergeTarget)
                .map((t) => (
                  <option key={t} value={t}>
                    {t}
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
        isOpen={deleteConfirmTag !== null}
        onClose={() => setDeleteConfirmTag(null)}
        onConfirm={handleDelete}
        title="Delete Tag"
        message={
          <div className="flex flex-col gap-3">
            <p>
              Are you sure you want to delete <strong>"{deleteConfirmTag}"</strong>?
            </p>
            <p className="text-text-tertiary text-xs">
              Products using this tag will keep it as a custom tag.
            </p>
            <div className="bg-warning/10 border border-warning/30 rounded-lg p-3 text-warning text-xs">
              <strong>Tip:</strong> Consider using "Merge Into..." instead to reassign products to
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
