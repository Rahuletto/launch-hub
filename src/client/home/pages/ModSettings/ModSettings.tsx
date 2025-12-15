import { useState, useEffect } from 'react';
import { useNavigate } from '../../context/RouterContext';
import { useOpenProductModal, useOpenSubmitModal } from '../../context/ModalContext';
import { useShowToast } from '../../context/ToastContext';
import { useApp, useLaunchPeriod } from '../../context/AppContext';
import { SubredditSettings, ProductData, DEFAULT_RULES } from '../../../../shared/types/api';
import { HiCheck, HiRefresh, HiExclamation, HiChevronDown, HiChevronUp } from 'react-icons/hi';
import { Icon } from '../../components/Icons';
import { CategoriesTab } from './CategoriesTab';
import { TagsTab } from './TagsTab';
import { RulesTab } from './RulesTab';
import { AdminsTab } from './AdminsTab';
import { ConfirmDialog } from '../../components/ConfirmDialog';

type TabType =
  | 'rules'
  | 'categories'
  | 'tags'
  | 'admins'
  | 'reviews'
  | 'launch-queue'
  | 'manage-listings';

export const ModSettings = () => {
  const navigate = useNavigate();
  const openProductModal = useOpenProductModal();
  const openSubmitModal = useOpenSubmitModal();
  const showToast = useShowToast();
  const { data } = useApp();
  const launchPeriod = useLaunchPeriod();
  const [settings, setSettings] = useState<SubredditSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('rules');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [editedRules, setEditedRules] = useState<string[]>([]);
  const [editedCategories, setEditedCategories] = useState<string[]>([]);
  const [editedTags, setEditedTags] = useState<string[]>([]);
  const [newItem, setNewItem] = useState('');

  const [newAdminUsername, setNewAdminUsername] = useState('');
  const [addingAdmin, setAddingAdmin] = useState(false);

  const [reviewProducts, setReviewProducts] = useState<ProductData[]>([]);
  const [allProducts, setAllProducts] = useState<ProductData[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [listingFilter, setListingFilter] = useState('');
  const [listingCategoryFilter, setListingCategoryFilter] = useState<string>('all');
  const [listingTagFilter, setListingTagFilter] = useState<string>('all');
  const [listingSort, setListingSort] = useState<'newest' | 'upvotes'>('newest');
  const [queueSort, setQueueSort] = useState<'recently_added' | 'launch_date'>('launch_date');
  const [reportsCollapsed, setReportsCollapsed] = useState<Record<string, boolean>>({});
  const [requestsCollapsed, setRequestsCollapsed] = useState<Record<string, boolean>>({});

  const [showRequestChangesModal, setShowRequestChangesModal] = useState(false);
  const [selectedProductForChanges, setSelectedProductForChanges] = useState<ProductData | null>(
    null
  );
  const [changeRequestNotes, setChangeRequestNotes] = useState('');
  const [deleteConfirmProduct, setDeleteConfirmProduct] = useState<ProductData | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [queueDisplayCount, setQueueDisplayCount] = useState(10);
  const [listingDisplayCount, setListingDisplayCount] = useState(10);

  const isMod = data?.isMod ?? false;
  const isAdmin = data?.isAdmin ?? false;
  const canManage = isMod || isAdmin;

  useEffect(() => {
    if (!canManage) {
      navigate('/');
      return;
    }

    const fetchSettings = async () => {
      try {
        const res = await fetch('/api/settings');
        if (res.ok) {
          const data = await res.json();
          setSettings(data);
          setEditedRules(data.rules ?? DEFAULT_RULES);
          setEditedCategories(data.categories);
          setEditedTags(data.tags);
        }
      } catch (err) {
        console.error('Error fetching settings:', err);
      } finally {
        setLoading(false);
      }
    };

    void fetchSettings();
  }, [canManage, navigate]);

  useEffect(() => {
    if (activeTab === 'reviews' && canManage) {
      void fetchReviews();
    } else if ((activeTab === 'launch-queue' || activeTab === 'manage-listings') && canManage) {
      void fetchModProducts();
    }
  }, [activeTab, canManage]);

  const fetchReviews = async () => {
    setLoadingReviews(true);
    try {
      const res = await fetch('/api/mod/reviews');
      if (res.ok) {
        const data = await res.json();
        setReviewProducts(data);
      }
    } catch (err) {
      console.error('Error fetching reviews:', err);
    } finally {
      setLoadingReviews(false);
    }
  };

  const fetchModProducts = async () => {
    setLoadingProducts(true);
    try {
      const res = await fetch('/api/mod/products');
      if (res.ok) {
        const data = await res.json();
        setAllProducts(data);
      }
    } catch (err) {
      console.error('Error fetching mod products:', err);
    } finally {
      setLoadingProducts(false);
    }
  };

  const handleDeleteProduct = async (product: ProductData) => {
    setDeleteConfirmProduct(product);
  };

  const confirmDeleteProduct = async () => {
    if (!deleteConfirmProduct) return;
    setDeleting(true);

    try {
      const res = await fetch(`/api/products/${deleteConfirmProduct.id}`, { method: 'DELETE' });
      if (res.ok) {
        setAllProducts((prev) => prev.filter((p) => p.id !== deleteConfirmProduct.id));
        showToast('Item Deleted', 'success');
      } else {
        throw new Error('Failed to delete');
      }
    } catch (err) {
      setError('Failed to delete product');
    } finally {
      setDeleting(false);
      setDeleteConfirmProduct(null);
    }
  };

  const handleSaveSettings = async (updates: Partial<SubredditSettings>) => {
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to save settings');
      }

      const updated = await res.json();
      setSettings(updated);
      showToast('Changes Saved', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRules = () => {
    void handleSaveSettings({ rules: editedRules });
  };

  const handleRemoveItem = (type: 'rules' | 'categories' | 'tags', index: number) => {
    if (type === 'rules') {
      setEditedRules(editedRules.filter((_, i) => i !== index));
    } else if (type === 'categories') {
      setEditedCategories(editedCategories.filter((_, i) => i !== index));
    } else {
      setEditedTags(editedTags.filter((_, i) => i !== index));
    }
  };

  const handleAddAdmin = async () => {
    if (!newAdminUsername.trim() || !isMod) return;

    setAddingAdmin(true);
    setError(null);

    try {
      // Trim u/ prefix if present
      let cleanUsername = newAdminUsername.trim();
      if (cleanUsername.toLowerCase().startsWith('u/')) {
        cleanUsername = cleanUsername.slice(2);
      }

      const res = await fetch('/api/admins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminUsername: cleanUsername }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to add admin');
      }

      const updated = await res.json();
      setSettings(updated);
      setNewAdminUsername('');
      showToast('Admin Added', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add admin');
    } finally {
      setAddingAdmin(false);
    }
  };

  const handleRemoveAdmin = async (username: string) => {
    if (!isMod) return;

    try {
      const res = await fetch(`/api/admins/${username}`, {
        method: 'DELETE',
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to remove admin');
      }

      const updated = await res.json();
      setSettings(updated);
      showToast('Admin Removed', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove admin');
    }
  };

  const handleUpdateProductStatus = async (
    productId: string,
    status: 'launched' | 'removed' | 'action_required',
    reviewNotes?: string
  ) => {
    try {
      if (status === 'launched') {
        await fetch(`/api/mod/products/${productId}/dismiss-reports`, { method: 'POST' });
      }

      const res = await fetch(`/api/mod/products/${productId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, reviewNotes }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to update status');
      }

      void fetchReviews();
      showToast(
        status === 'removed'
          ? 'Item Deleted'
          : status === 'action_required'
            ? 'Changes Requested'
            : 'Product Approved',
        'success'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status');
    }
  };

  const handleDeleteReport = async (productId: string, reportId: string) => {
    try {
      const res = await fetch(`/api/mod/products/${productId}/reports/${reportId}`, {
        method: 'DELETE',
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to delete report');
      }

      void fetchReviews();
      showToast('Report Ignored', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete report');
    }
  };

  const openRequestChangesModal = (product: ProductData, prefillNote?: string) => {
    setSelectedProductForChanges(product);
    setChangeRequestNotes(prefillNote || '');
    setShowRequestChangesModal(true);
  };

  const handleSubmitChangeRequest = async () => {
    if (!selectedProductForChanges) return;
    await handleUpdateProductStatus(
      selectedProductForChanges.id,
      'action_required',
      changeRequestNotes
    );
    setShowRequestChangesModal(false);
    setSelectedProductForChanges(null);
    setChangeRequestNotes('');
  };

  const toggleReportsCollapsed = (productId: string) => {
    setReportsCollapsed((prev) => {
      const current = prev[productId] ?? true;
      return { ...prev, [productId]: !current };
    });
  };

  const toggleRequestsCollapsed = (productId: string) => {
    setRequestsCollapsed((prev) => {
      const current = prev[productId] ?? true;
      return { ...prev, [productId]: !current };
    });
  };

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center min-h-screen gap-4">
        <div className="animate-spin w-8 h-8 border-4 border-accent border-t-transparent rounded-full" />
        <p className="text-text-secondary">Loading settings...</p>
      </div>
    );
  }

  if (!canManage) {
    return (
      <div className="flex flex-col justify-center items-center min-h-screen gap-4">
        <p className="text-text-secondary">You don't have permission to access this page.</p>
        <button
          onClick={() => navigate('/')}
          className="px-4 py-2 bg-accent text-white rounded-lg cursor-pointer hover:bg-accent-hover"
        >
          Go Home
        </button>
      </div>
    );
  }

  const tabs: { id: TabType; label: string; modOnly?: boolean }[] = [
    { id: 'rules', label: 'Rules' },
    { id: 'categories', label: 'Categories' },
    { id: 'tags', label: 'Tags' },
    { id: 'admins', label: 'Admins', modOnly: true },
    { id: 'reviews', label: 'Reviews' },
    { id: 'launch-queue', label: 'Launch Queue' },
    { id: 'manage-listings', label: 'Manage Listings' },
  ];

  const sortedReviewProducts = [...reviewProducts].sort((a, b) => {
    const priority = (product: ProductData) => {
      if (product.status === 'action_required') return 2;
      if (product.status === 'under_review') return 0;
      return 1;
    };

    const diff = priority(a) - priority(b);
    if (diff !== 0) return diff;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const scheduledProducts = allProducts
    .filter((p) => p.status === 'scheduled')
    .sort((a, b) => {
      if (queueSort === 'recently_added') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      return new Date(a.launchDate).getTime() - new Date(b.launchDate).getTime();
    });

  // Helper function to get week number
  const getWeekNumber = (date: Date): number => {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  };

  // Group scheduled products by day or week
  const groupedScheduledProducts = scheduledProducts.reduce(
    (groups, product) => {
      const date = new Date(product.launchDate);
      let key: string;

      if (launchPeriod === 'weekly') {
        const weekNum = getWeekNumber(date);
        const year = date.getFullYear();
        key = `Week ${weekNum}, ${year}`;
      } else {
        key = date.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });
      }

      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key]!.push(product);
      return groups;
    },
    {} as Record<string, ProductData[]>
  );

  // Include both launched and scheduled products for manage-listings
  const launchedProducts = allProducts
    .filter((p) => p.status === 'launched' || p.status === 'scheduled')
    .filter((p) => p.title.toLowerCase().includes(listingFilter.toLowerCase()))
    .filter(
      (p) =>
        listingCategoryFilter === 'all' ||
        p.genre?.toLowerCase() === listingCategoryFilter.toLowerCase()
    )
    .filter(
      (p) =>
        listingTagFilter === 'all' ||
        p.tags?.some((t) => t.toLowerCase() === listingTagFilter.toLowerCase())
    )
    .sort((a, b) => {
      if (listingSort === 'upvotes') return b.upvotes - a.upvotes;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const displayedLaunchedProducts = launchedProducts.slice(0, listingDisplayCount);
  const hasMoreListings = listingDisplayCount < launchedProducts.length;

  // Flatten scheduled products for pagination
  const allScheduledProductsFlat = Object.values(groupedScheduledProducts).flat();
  const displayedScheduledCount = queueDisplayCount;
  const hasMoreQueue = displayedScheduledCount < allScheduledProductsFlat.length;

  return (
    <div className="flex flex-col min-h-screen px-6 py-8">
      <div className="max-w-4xl mx-auto w-full">
        <h1 className="text-2xl font-bold mb-2">Moderation Settings</h1>
        <p className="text-text-secondary mb-6">
          {isMod ? 'Moderator' : 'Admin'} access for r/{data?.subredditName}
        </p>

        {error && <div className="mb-4 p-3 bg-error/10 text-error rounded-lg text-sm">{error}</div>}
        {success && (
          <div className="mb-4 p-3 bg-success/10 text-success rounded-lg text-sm">{success}</div>
        )}

        <div className="flex items-center border-b border-border-secondary mb-6 overflow-x-auto scrollbar-hide">
          {tabs
            .filter((tab) => !tab.modOnly || isMod)
            .map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-3 text-sm font-medium cursor-pointer transition-colors whitespace-nowrap border-b-2 ${
                  activeTab === tab.id
                    ? 'border-text-primary text-text-primary'
                    : 'border-transparent text-text-secondary hover:text-text-primary'
                }`}
              >
                {tab.label}
              </button>
            ))}
        </div>

        {activeTab === 'rules' && (
          <RulesTab
            rules={editedRules}
            setRules={setEditedRules}
            newItem={newItem}
            setNewItem={setNewItem}
            saving={saving}
            onSave={handleSaveRules}
            onRemove={(index) => handleRemoveItem('rules', index)}
          />
        )}

        {activeTab === 'categories' && (
          <CategoriesTab
            setSuccess={setSuccess}
            setError={setError}
            onViewListings={(category) => {
              setListingCategoryFilter(category);
              setListingTagFilter('all');
              setActiveTab('manage-listings');
              void fetchModProducts();
            }}
          />
        )}

        {activeTab === 'tags' && (
          <TagsTab
            setSuccess={setSuccess}
            setError={setError}
            onViewListings={(tag) => {
              setListingTagFilter(tag);
              setListingCategoryFilter('all');
              setActiveTab('manage-listings');
              void fetchModProducts();
            }}
          />
        )}

        {activeTab === 'admins' && isMod && (
          <AdminsTab
            admins={settings?.admins ?? []}
            newUsername={newAdminUsername}
            setNewUsername={setNewAdminUsername}
            adding={addingAdmin}
            onAdd={handleAddAdmin}
            onRemove={handleRemoveAdmin}
          />
        )}

        {activeTab === 'reviews' && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Reported Products</h2>
              <button
                onClick={fetchReviews}
                disabled={loadingReviews}
                className="p-2 hover:bg-bg-hover rounded-lg cursor-pointer"
              >
                <HiRefresh className={`w-5 h-5 ${loadingReviews ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {loadingReviews ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin w-6 h-6 border-2 border-accent border-t-transparent rounded-full" />
              </div>
            ) : sortedReviewProducts.length === 0 ? (
              <p className="text-sm text-text-tertiary text-center py-8">No products to review</p>
            ) : (
              <div className="flex flex-col gap-4">
                {sortedReviewProducts.map((product) => {
                  const isReportsCollapsed = reportsCollapsed[product.id] ?? true;
                  const isRequestCollapsed = requestsCollapsed[product.id] ?? true;
                  const reportsCount = product.reports?.length ?? 0;
                  const reportsList = product.reports ?? [];

                  return (
                    <div key={product.id} className="border border-border-secondary rounded-xl p-4">
                      <div className="flex items-start gap-4">
                        <img
                          src={product.logo}
                          alt={product.title}
                          className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <button
                            onClick={() => openProductModal(product.id)}
                            className="font-semibold hover:text-accent hover:underline text-left cursor-pointer"
                          >
                            {product.title}
                          </button>
                          <p className="text-sm text-text-secondary truncate">
                            {product.description}
                          </p>
                          <div className="flex items-center gap-3 mt-1 text-xs text-text-tertiary">
                            <span>by u/{product.authorName}</span>
                            <span className="flex items-center gap-1">
                              <Icon name="upvote" variant="outline" className="w-3.5 h-3.5" />{' '}
                              {product.upvotes}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-2 mt-2 text-xs">
                            {product.status === 'under_review' && (
                              <span className="px-2 py-0.5 bg-warning/20 text-warning rounded-full font-medium">
                                Under review
                              </span>
                            )}
                            {product.status === 'action_required' && (
                              <span className="px-2 py-0.5 bg-error/20 text-error rounded-full font-medium">
                                Changes requested
                              </span>
                            )}
                            {reportsCount > 0 && (
                              <span className="px-2 py-0.5 bg-bg-tertiary text-text-secondary rounded-full font-medium flex items-center gap-1">
                                <Icon name="report" variant="outline" className="w-3.5 h-3.5" />{' '}
                                {reportsCount} report
                                {reportsCount > 1 ? 's' : ''}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {product.status === 'action_required' && product.reviewNotes && (
                        <div className="mt-4 pt-4 border-t border-border-secondary">
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-medium flex items-center gap-2 text-error">
                              <HiExclamation className="w-4 h-4" /> Requested changes
                            </p>
                            <button
                              onClick={() => toggleRequestsCollapsed(product.id)}
                              className="flex items-center gap-1 text-xs text-text-tertiary hover:text-text-secondary cursor-pointer"
                            >
                              {isRequestCollapsed ? (
                                <>
                                  <HiChevronDown className="w-3.5 h-3.5" /> Show
                                </>
                              ) : (
                                <>
                                  <HiChevronUp className="w-3.5 h-3.5" /> Hide
                                </>
                              )}
                              <span>details</span>
                            </button>
                          </div>
                          {!isRequestCollapsed && (
                            <div className="mt-2 p-3 bg-error/10 text-error rounded-lg text-sm whitespace-pre-wrap">
                              {product.reviewNotes}
                            </div>
                          )}
                        </div>
                      )}

                      {reportsCount > 0 && (
                        <div className="mt-4 pt-4 border-t border-border-secondary">
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-medium flex items-center gap-1">
                              <Icon name="report" variant="outline" className="w-4 h-4" />{' '}
                              {reportsCount} Report
                              {reportsCount > 1 ? 's' : ''}
                            </p>
                            <button
                              onClick={() => toggleReportsCollapsed(product.id)}
                              className="flex items-center gap-1 text-xs text-text-tertiary hover:text-text-secondary cursor-pointer"
                            >
                              {isReportsCollapsed ? (
                                <>
                                  <HiChevronDown className="w-3.5 h-3.5" /> Show
                                </>
                              ) : (
                                <>
                                  <HiChevronUp className="w-3.5 h-3.5" /> Hide
                                </>
                              )}
                              <span>reports</span>
                            </button>
                          </div>
                          {!isReportsCollapsed && (
                            <div className="flex flex-col gap-2 max-h-40 overflow-y-auto">
                              {reportsList.map((report) => (
                                <div
                                  key={report.id}
                                  className="text-xs p-2 bg-bg-secondary rounded-lg"
                                >
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="font-medium text-error">{report.reason}</span>
                                    <span className="text-text-muted">
                                      {new Date(report.createdAt).toLocaleDateString()}
                                    </span>
                                  </div>
                                  {report.notes && (
                                    <p className="text-text-secondary">
                                      {report.notes.length > 300
                                        ? `${report.notes.slice(0, 300)}...`
                                        : report.notes}
                                    </p>
                                  )}
                                  <p className="text-text-muted mt-1">by u/{report.reporterName}</p>
                                  <div className="flex justify-end gap-2 mt-2 border-t border-border-secondary pt-2">
                                    <button
                                      onClick={() => handleDeleteReport(product.id, report.id)}
                                      className="p-1 hover:bg-error/10 text-text-muted hover:text-error rounded cursor-pointer"
                                      title="Dismiss Report"
                                    >
                                      <Icon name="clear" variant="fill" className="w-4 h-4" />
                                    </button>
                                    <button
                                      onClick={() =>
                                        openRequestChangesModal(
                                          product,
                                          `Reported for: ${report.reason} - ${report.notes}`
                                        )
                                      }
                                      className="p-1 hover:bg-warning/10 text-text-muted hover:text-warning rounded cursor-pointer"
                                      title="Request Changes based on this report"
                                    >
                                      <HiCheck className="w-4 h-4" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex gap-2 mt-4">
                        {product.status === 'under_review' ? (
                          <>
                            <button
                              onClick={() => handleUpdateProductStatus(product.id, 'launched')}
                              className="flex items-center gap-1 px-4 py-2 bg-success/20 text-success rounded-lg hover:bg-success/30 cursor-pointer text-sm font-medium"
                            >
                              <HiCheck className="w-4 h-4" /> Approve
                            </button>

                            <button
                              onClick={() => openRequestChangesModal(product)}
                              className="flex items-center gap-1 px-4 py-2 bg-warning/20 text-warning rounded-lg hover:bg-warning/30 cursor-pointer text-sm font-medium"
                            >
                              <HiExclamation className="w-4 h-4" /> Request Changes
                            </button>

                            <button
                              onClick={() => openSubmitModal(product.id)}
                              className="flex items-center gap-1 px-4 py-2 bg-info/20 text-info rounded-lg hover:bg-info/30 cursor-pointer text-sm font-medium"
                            >
                              <Icon name="edit" variant="outline" className="w-4 h-4" /> Edit
                            </button>

                            <button
                              onClick={() =>
                                handleUpdateProductStatus(
                                  product.id,
                                  'removed',
                                  'Removed by moderator'
                                )
                              }
                              className="flex items-center gap-1 px-4 py-2 bg-error/20 text-error rounded-lg hover:bg-error/30 cursor-pointer text-sm font-medium"
                            >
                              <Icon name="delete" variant="fill" className="w-4 h-4" /> Remove
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => openRequestChangesModal(product)}
                              className="flex items-center gap-1 px-4 py-2 bg-warning/20 text-warning rounded-lg hover:bg-warning/30 cursor-pointer text-sm font-medium"
                            >
                              <HiExclamation className="w-4 h-4" /> Request Changes
                            </button>

                            <button
                              onClick={() => openSubmitModal(product.id)}
                              className="flex items-center gap-1 px-4 py-2 bg-info/20 text-info rounded-lg hover:bg-info/30 cursor-pointer text-sm font-medium"
                            >
                              <Icon name="edit" variant="outline" className="w-4 h-4" /> Edit
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Request Changes Modal */}
        {showRequestChangesModal && selectedProductForChanges && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-bg-elevated rounded-xl shadow-2xl w-full max-w-md">
              <div className="flex items-center justify-between p-4 border-b border-border-secondary">
                <h3 className="text-lg font-semibold">Request Changes</h3>
                <button
                  onClick={() => {
                    setShowRequestChangesModal(false);
                    setSelectedProductForChanges(null);
                    setChangeRequestNotes('');
                  }}
                  className="p-1 hover:bg-bg-hover rounded-lg cursor-pointer"
                >
                  <Icon name="clear" variant="fill" className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4">
                <p className="text-text-secondary mb-4">
                  Explain what changes are required for{' '}
                  <strong>{selectedProductForChanges.title}</strong>. The product will be hidden
                  until updated.
                </p>

                <textarea
                  value={changeRequestNotes}
                  onChange={(e) => setChangeRequestNotes(e.target.value)}
                  className="w-full px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent h-32 resize-none bg-bg-primary"
                  placeholder="Reason for requesting changes..."
                />

                <div className="flex gap-3 mt-4">
                  <button
                    onClick={() => {
                      setShowRequestChangesModal(false);
                      setSelectedProductForChanges(null);
                      setChangeRequestNotes('');
                    }}
                    className="flex-1 px-4 py-2 bg-bg-tertiary text-text-primary rounded-lg hover:bg-bg-hover cursor-pointer font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSubmitChangeRequest}
                    disabled={!changeRequestNotes.trim()}
                    className="flex-1 px-4 py-2 bg-accent text-white rounded-full hover:bg-accent-hover cursor-pointer font-medium disabled:opacity-50"
                  >
                    Request Changes
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'launch-queue' && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Launch Queue</h2>
              <div className="flex items-center gap-2">
                <select
                  value={queueSort}
                  onChange={(e) => setQueueSort(e.target.value as 'recently_added' | 'launch_date')}
                  className="px-3 py-1.5 text-sm border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent cursor-pointer bg-bg-primary"
                >
                  <option value="launch_date">By Launch Date</option>
                  <option value="recently_added">Recently Added</option>
                </select>
                <button
                  onClick={fetchModProducts}
                  disabled={loadingProducts}
                  className="p-2 hover:bg-bg-hover rounded-lg cursor-pointer"
                >
                  <HiRefresh className={`w-5 h-5 ${loadingProducts ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {loadingProducts ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin w-6 h-6 border-2 border-accent border-t-transparent rounded-full" />
              </div>
            ) : scheduledProducts.length === 0 ? (
              <p className="text-sm text-text-tertiary text-center py-8">No scheduled products</p>
            ) : (
              <div className="flex flex-col gap-6">
                {Object.entries(groupedScheduledProducts).map(([dateKey, products]) => (
                  <div key={dateKey} className="flex flex-col gap-3">
                    <div className="flex items-center justify-between bg-bg-secondary rounded-lg px-4 py-2">
                      <h3 className="font-semibold text-text-primary">{dateKey}</h3>
                      <span className="text-sm text-accent font-medium">
                        {products.length} {products.length === 1 ? 'launch' : 'launches'}
                      </span>
                    </div>
                    <div className="flex flex-col gap-3 pl-4 border-l-2 border-border-secondary">
                      {products.map((product) => (
                        <div
                          key={product.id}
                          className="border border-border-secondary rounded-xl p-4"
                        >
                          <div className="flex items-start gap-4">
                            <img
                              src={product.logo}
                              alt={product.title}
                              className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <button
                                onClick={() => openProductModal(product.id)}
                                className="font-semibold hover:text-accent hover:underline text-left cursor-pointer"
                              >
                                {product.title}
                              </button>
                              <p className="text-sm text-text-secondary truncate">
                                {product.description}
                              </p>
                              <div className="flex flex-wrap items-center gap-2 mt-2">
                                {product.genre && (
                                  <span className="px-2 py-0.5 bg-accent/10 text-accent rounded-full text-xs font-medium">
                                    {product.genre}
                                  </span>
                                )}
                                {product.tags?.slice(0, 2).map((tag) => (
                                  <span
                                    key={tag}
                                    className="px-2 py-0.5 bg-bg-tertiary text-text-secondary rounded-full text-xs"
                                  >
                                    {tag}
                                  </span>
                                ))}
                                {(product.tags?.length ?? 0) > 2 && (
                                  <span className="text-xs text-text-muted">
                                    +{(product.tags?.length ?? 0) - 2} more
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-3 mt-2 text-xs text-text-tertiary">
                                <button
                                  onClick={() => navigate(`/account/${product.authorName}`)}
                                  className="hover:text-accent hover:underline cursor-pointer"
                                >
                                  u/{product.authorName}
                                </button>
                                <span>•</span>
                                <span>
                                  {launchPeriod === 'weekly'
                                    ? `Week ${getWeekNumber(new Date(product.launchDate))}`
                                    : new Date(product.launchDate).toLocaleDateString()}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => openSubmitModal(product.id)}
                                className="p-2 hover:bg-bg-hover rounded-lg cursor-pointer text-text-secondary hover:text-accent"
                              >
                                <Icon name="edit" variant="outline" className="w-5 h-5" />
                              </button>
                              <button
                                onClick={() => handleDeleteProduct(product)}
                                className="p-2 hover:bg-error/10 rounded-lg cursor-pointer text-text-secondary hover:text-error"
                              >
                                <Icon name="delete" variant="fill" className="w-5 h-5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'manage-listings' && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Manage Listings</h2>
              <button
                onClick={fetchModProducts}
                disabled={loadingProducts}
                className="p-2 hover:bg-bg-hover rounded-lg cursor-pointer"
              >
                <HiRefresh className={`w-5 h-5 ${loadingProducts ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex gap-3">
                <input
                  type="text"
                  placeholder="Filter by title..."
                  value={listingFilter}
                  onChange={(e) => setListingFilter(e.target.value)}
                  className="flex-1 px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent bg-bg-primary"
                />
                <select
                  value={listingSort}
                  onChange={(e) => setListingSort(e.target.value as 'newest' | 'upvotes')}
                  className="px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent cursor-pointer bg-bg-primary"
                >
                  <option value="newest">Newest</option>
                  <option value="upvotes">Most Upvotes</option>
                </select>
              </div>
              <div className="flex gap-3">
                <select
                  value={listingCategoryFilter}
                  onChange={(e) => setListingCategoryFilter(e.target.value)}
                  className="flex-1 px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent cursor-pointer bg-bg-primary"
                >
                  <option value="all">All categories</option>
                  {settings?.categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <select
                  value={listingTagFilter}
                  onChange={(e) => setListingTagFilter(e.target.value)}
                  className="flex-1 px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent cursor-pointer bg-bg-primary"
                >
                  <option value="all">All tags</option>
                  {settings?.tags.map((tag) => (
                    <option key={tag} value={tag}>
                      {tag}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {loadingProducts ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin w-6 h-6 border-2 border-accent border-t-transparent rounded-full" />
              </div>
            ) : launchedProducts.length === 0 ? (
              <p className="text-sm text-text-tertiary text-center py-8">No products found</p>
            ) : (
              <div className="flex flex-col gap-4">
                {displayedLaunchedProducts.map((product) => (
                  <div key={product.id} className="border border-border-secondary rounded-xl p-4">
                    <div className="flex items-start gap-4">
                      <img
                        src={product.logo}
                        alt={product.title}
                        className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <button
                          onClick={() => openProductModal(product.id)}
                          className="font-semibold hover:text-accent hover:underline text-left cursor-pointer"
                        >
                          {product.title}
                        </button>
                        <p className="text-sm text-text-secondary truncate">
                          {product.description}
                        </p>
                        <div className="flex items-center gap-3 mt-1 text-xs text-text-tertiary">
                          <span
                            className={`px-2 py-0.5 rounded-full font-medium ${
                              product.status === 'launched'
                                ? 'bg-success/10 text-success'
                                : 'bg-warning/10 text-warning'
                            }`}
                          >
                            {product.status === 'launched' ? 'Launched' : 'Scheduled'}
                          </span>
                          <span>by u/{product.authorName}</span>
                          <span className="flex items-center gap-1">
                            <Icon name="upvote" variant="outline" className="w-3.5 h-3.5" />{' '}
                            {product.upvotes}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openSubmitModal(product.id)}
                          className="p-2 hover:bg-bg-hover rounded-lg cursor-pointer text-text-secondary hover:text-accent"
                        >
                          <Icon name="edit" variant="outline" className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(product)}
                          className="p-2 hover:bg-error/10 rounded-lg cursor-pointer text-text-secondary hover:text-error"
                        >
                          <Icon name="delete" variant="fill" className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                {hasMoreListings && (
                  <button
                    onClick={() => setListingDisplayCount((prev) => prev + 10)}
                    className="mt-2 px-6 py-3 bg-bg-tertiary hover:bg-bg-hover text-text-primary font-medium rounded-lg cursor-pointer transition-colors mx-auto"
                  >
                    Load More ({launchedProducts.length - listingDisplayCount} remaining)
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={deleteConfirmProduct !== null}
        onClose={() => setDeleteConfirmProduct(null)}
        onConfirm={confirmDeleteProduct}
        title="Delete Product"
        message={
          <>
            Are you sure you want to delete <strong>{deleteConfirmProduct?.title}</strong>? This
            action cannot be undone.
          </>
        }
        confirmText="Delete Product"
        variant="danger"
        loading={deleting}
      />
    </div>
  );
};
