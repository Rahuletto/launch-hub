import { useState, useEffect } from 'react';
import { useNavigate } from '../context/RouterContext';
import { useApp, useCategories, useTags, useSubreddit } from '../context/AppContext';
import { SubredditSettings, ProductData, DEFAULT_RULES } from '../../../shared/types/api';
import { HiCheck, HiRefresh, HiExclamation, HiChevronDown, HiChevronUp } from 'react-icons/hi';
import { Icon } from '../components/Icons';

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
  const { data } = useApp();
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
  const [reportsCollapsed, setReportsCollapsed] = useState<Record<string, boolean>>({});
  const [requestsCollapsed, setRequestsCollapsed] = useState<Record<string, boolean>>({});

  const [showRequestChangesModal, setShowRequestChangesModal] = useState(false);
  const [selectedProductForChanges, setSelectedProductForChanges] = useState<ProductData | null>(
    null
  );
  const [changeRequestNotes, setChangeRequestNotes] = useState('');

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

  const handleDeleteProduct = async (productId: string) => {
    if (!confirm('Are you sure you want to delete this product?')) return;

    try {
      const res = await fetch(`/api/products/${productId}`, { method: 'DELETE' });
      if (res.ok) {
        setAllProducts((prev) => prev.filter((p) => p.id !== productId));
        setSuccess('Product deleted');
        setTimeout(() => setSuccess(null), 3000);
      } else {
        throw new Error('Failed to delete');
      }
    } catch (err) {
      setError('Failed to delete product');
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
      setSuccess('Settings saved successfully');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRules = () => {
    void handleSaveSettings({ rules: editedRules });
  };

  const handleAddItem = (type: 'rules' | 'categories' | 'tags') => {
    if (!newItem.trim()) return;

    if (type === 'rules') {
      setEditedRules([...editedRules, newItem.trim()]);
    } else if (type === 'categories') {
      setEditedCategories([...editedCategories, newItem.trim()]);
    } else {
      setEditedTags([...editedTags, newItem.trim()]);
    }
    setNewItem('');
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
      setSuccess('Admin added successfully');
      setTimeout(() => setSuccess(null), 3000);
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
      setSuccess('Admin removed');
      setTimeout(() => setSuccess(null), 3000);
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
      setSuccess(
        status === 'removed'
          ? 'Product removed'
          : status === 'action_required'
            ? 'Changes requested'
            : 'Product approved'
      );
      setTimeout(() => setSuccess(null), 3000);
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
      setSuccess('Report dismissed');
      setTimeout(() => setSuccess(null), 3000);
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
    .sort((a, b) => new Date(a.launchDate).getTime() - new Date(b.launchDate).getTime());

  const launchedProducts = allProducts
    .filter((p) => p.status === 'launched')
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
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Submission Rules</h2>
            </div>

            <div className="flex flex-col gap-2">
              {editedRules.map((rule, index) => (
                <div key={index} className="flex items-center gap-3 p-3 bg-bg-secondary rounded-lg">
                  <span className="text-sm text-accent font-medium">{index + 1}.</span>
                  <span className="flex-1 text-sm">{rule}</span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        if (index === 0) return;
                        const newRules = [...editedRules];
                        [newRules[index - 1], newRules[index]] = [
                          newRules[index],
                          newRules[index - 1],
                        ];
                        setEditedRules(newRules);
                      }}
                      disabled={index === 0}
                      className="p-1 hover:bg-bg-hover rounded cursor-pointer text-text-muted hover:text-text-secondary disabled:opacity-30 disabled:cursor-not-allowed"
                      title="Move up"
                    >
                      <HiChevronUp className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        if (index === editedRules.length - 1) return;
                        const newRules = [...editedRules];
                        [newRules[index], newRules[index + 1]] = [
                          newRules[index + 1],
                          newRules[index],
                        ];
                        setEditedRules(newRules);
                      }}
                      disabled={index === editedRules.length - 1}
                      className="p-1 hover:bg-bg-hover rounded cursor-pointer text-text-muted hover:text-text-secondary disabled:opacity-30 disabled:cursor-not-allowed"
                      title="Move down"
                    >
                      <HiChevronDown className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleRemoveItem('rules', index)}
                      className="p-1 hover:bg-error/10 rounded cursor-pointer text-text-muted hover:text-error"
                      title="Delete rule"
                    >
                      <Icon name="clear" variant="fill" className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={newItem}
                onChange={(e) => setNewItem(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddItem('rules')}
                className="flex-1 px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent bg-bg-primary"
                placeholder="Add a new rule..."
              />
              <button
                onClick={() => handleAddItem('rules')}
                className="px-4 py-2 bg-accent text-white rounded-lg cursor-pointer hover:bg-accent-hover"
              >
                <Icon name="add" variant="fill" className="w-5 h-5" />
              </button>
            </div>

            <button
              onClick={handleSaveRules}
              disabled={saving}
              className="self-end px-6 py-2 bg-accent text-white rounded-full cursor-pointer hover:bg-accent-hover font-medium disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Rules'}
            </button>
          </div>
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
          <div className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold">Manage Admins</h2>
            <p className="text-sm text-text-secondary">
              Admins can manage product listings but don't need to be Reddit moderators.
            </p>

            <div className="flex gap-2">
              <input
                type="text"
                value={newAdminUsername}
                onChange={(e) => setNewAdminUsername(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddAdmin()}
                className="flex-1 px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent bg-bg-primary"
                placeholder="Reddit username..."
              />
              <button
                onClick={handleAddAdmin}
                disabled={addingAdmin || !newAdminUsername.trim()}
                className="px-4 py-2 bg-accent text-white rounded-lg cursor-pointer hover:bg-accent-hover disabled:opacity-50"
              >
                {addingAdmin ? '...' : <Icon name="add" variant="fill" className="w-5 h-5" />}
              </button>
            </div>

            {settings?.admins && settings.admins.length > 0 ? (
              <div className="flex flex-col gap-2">
                {settings.admins.map((admin) => (
                  <div
                    key={admin}
                    className="flex items-center justify-between p-3 bg-bg-secondary rounded-lg"
                  >
                    <span className="text-sm font-medium">u/{admin}</span>
                    <button
                      onClick={() => handleRemoveAdmin(admin)}
                      className="p-2 hover:bg-error/10 rounded-lg cursor-pointer text-text-muted hover:text-error"
                    >
                      <Icon name="delete" variant="fill" className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-text-tertiary text-center py-4">No admins added yet</p>
            )}
          </div>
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
                            onClick={() => navigate(`/product/${product.id}`)}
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
                                    <p className="text-text-secondary">{report.notes}</p>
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
                              onClick={() => navigate(`/submit/${product.id}`)}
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
                              onClick={() => navigate(`/submit/${product.id}`)}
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
              <button
                onClick={fetchModProducts}
                disabled={loadingProducts}
                className="p-2 hover:bg-bg-hover rounded-lg cursor-pointer"
              >
                <HiRefresh className={`w-5 h-5 ${loadingProducts ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {loadingProducts ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin w-6 h-6 border-2 border-accent border-t-transparent rounded-full" />
              </div>
            ) : scheduledProducts.length === 0 ? (
              <p className="text-sm text-text-tertiary text-center py-8">No scheduled products</p>
            ) : (
              <div className="flex flex-col gap-4">
                {scheduledProducts.map((product) => (
                  <div key={product.id} className="border border-border-secondary rounded-xl p-4">
                    <div className="flex items-start gap-4">
                      <img
                        src={product.logo}
                        alt={product.title}
                        className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <button
                          onClick={() => navigate(`/product/${product.id}`)}
                          className="font-semibold hover:text-accent hover:underline text-left cursor-pointer"
                        >
                          {product.title}
                        </button>
                        <p className="text-sm text-text-secondary truncate">
                          {product.description}
                        </p>
                        <p className="text-xs text-text-tertiary mt-1">
                          Scheduled for: {new Date(product.launchDate).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => navigate(`/submit/${product.id}`)}
                          className="p-2 hover:bg-bg-hover rounded-lg cursor-pointer text-text-secondary hover:text-accent"
                        >
                          <Icon name="edit" variant="outline" className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(product.id)}
                          className="p-2 hover:bg-error/10 rounded-lg cursor-pointer text-text-secondary hover:text-error"
                        >
                          <Icon name="delete" variant="fill" className="w-5 h-5" />
                        </button>
                      </div>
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
                {launchedProducts.map((product) => (
                  <div key={product.id} className="border border-border-secondary rounded-xl p-4">
                    <div className="flex items-start gap-4">
                      <img
                        src={product.logo}
                        alt={product.title}
                        className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <button
                          onClick={() => navigate(`/product/${product.id}`)}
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
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => navigate(`/submit/${product.id}`)}
                          className="p-2 hover:bg-bg-hover rounded-lg cursor-pointer text-text-secondary hover:text-accent"
                        >
                          <Icon name="edit" variant="outline" className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(product.id)}
                          className="p-2 hover:bg-error/10 rounded-lg cursor-pointer text-text-secondary hover:text-error"
                        >
                          <Icon name="delete" variant="fill" className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

type CategoriesTabProps = {
  setSuccess: (msg: string | null) => void;
  setError: (msg: string | null) => void;
  onViewListings: (category: string) => void;
};

const CategoriesTab = ({ setSuccess, setError, onViewListings }: CategoriesTabProps) => {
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

  useEffect(() => {
    setEnabledCategories(effectiveCategories);
    setAvailableCategories(allCategories);
  }, [effectiveCategories, allCategories]);

  // Fetch products to count categories
  useEffect(() => {
    if (!subredditName) return;
    const fetchProducts = async () => {
      try {
        const res = await fetch(`/api/products?subreddit=${encodeURIComponent(subredditName)}`);
        if (res.ok) {
          const data = await res.json();
          setProducts(data);
        }
      } catch (err) {
        console.error('Failed to fetch products for category counts:', err);
      }
    };
    void fetchProducts();
  }, [subredditName]);

  // Count products per category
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

  const handleDelete = async (category: string) => {
    setOpenMenu(null);
    setLoading(category);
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
      setSuccess(`"${category}" deleted`);
      setTimeout(() => setSuccess(null), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete category');
    } finally {
      setLoading(null);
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

      {/* Category List */}
      <div className="flex flex-col border border-border-secondary rounded-xl overflow-hidden">
        {availableCategories.length === 0 ? (
          <div className="p-4 text-center text-text-tertiary text-sm">
            No categories yet. Add one below.
          </div>
        ) : (
          availableCategories.map((cat, index) => (
            <div
              key={cat}
              className={`flex items-center justify-between p-3 ${
                index !== availableCategories.length - 1 ? 'border-b border-border-secondary' : ''
              } ${isEnabled(cat) ? 'bg-bg-primary' : 'bg-bg-tertiary/50'}`}
            >
              {/* Left: Name */}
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

              {/* Middle: Count */}
              <button
                onClick={() => onViewListings(cat)}
                className="px-4 text-sm text-text-secondary hover:text-accent hover:underline cursor-pointer"
              >
                {getCategoryCount(cat)} {getCategoryCount(cat) === 1 ? 'Launch' : 'Launches'}
              </button>

              {/* Right: Actions Menu */}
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
                      onClick={() => handleDelete(cat)}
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

      {/* Merge Modal */}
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

      {/* Add new category */}
      <div className="flex gap-2">
        <input
          type="text"
          value={newCategory}
          onChange={(e) => setNewCategory(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAddCategory()}
          className="flex-1 px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent bg-bg-primary"
          placeholder="Add new category..."
        />
        <button
          onClick={handleAddCategory}
          disabled={loading === 'new' || !newCategory.trim()}
          className="px-4 py-2 bg-accent text-white rounded-lg cursor-pointer hover:bg-accent-hover disabled:opacity-50"
        >
          <Icon name="add" variant="fill" className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

type TagsTabProps = {
  setSuccess: (msg: string | null) => void;
  setError: (msg: string | null) => void;
  onViewListings: (tag: string) => void;
};

const TagsTab = ({ setSuccess, setError, onViewListings }: TagsTabProps) => {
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

  useEffect(() => {
    setEnabledTags(effectiveTags);
    setAvailableTags(allTags);
  }, [effectiveTags, allTags]);

  // Fetch products to count tags
  useEffect(() => {
    if (!subredditName) return;
    const fetchProducts = async () => {
      try {
        const res = await fetch(`/api/products?subreddit=${encodeURIComponent(subredditName)}`);
        if (res.ok) {
          const data = await res.json();
          setProducts(data);
        }
      } catch (err) {
        console.error('Failed to fetch products for tag counts:', err);
      }
    };
    void fetchProducts();
  }, [subredditName]);

  // Count products per tag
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

  const handleDelete = async (tag: string) => {
    setOpenMenu(null);
    setLoading(tag);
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
      setSuccess(`"${tag}" deleted`);
      setTimeout(() => setSuccess(null), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete tag');
    } finally {
      setLoading(null);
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

      {/* Tag List */}
      <div className="flex flex-col border border-border-secondary rounded-xl overflow-hidden">
        {availableTags.length === 0 ? (
          <div className="p-4 text-center text-text-tertiary text-sm">
            No tags yet. Add one below.
          </div>
        ) : (
          availableTags.map((tag, index) => (
            <div
              key={tag}
              className={`flex items-center justify-between p-3 ${
                index !== availableTags.length - 1 ? 'border-b border-border-secondary' : ''
              } ${isEnabled(tag) ? 'bg-bg-primary' : 'bg-bg-tertiary/50'}`}
            >
              {/* Left: Name */}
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

              {/* Middle: Count */}
              <button
                onClick={() => onViewListings(tag)}
                className="px-4 text-sm text-text-secondary hover:text-accent hover:underline cursor-pointer"
              >
                {getTagCount(tag)} {getTagCount(tag) === 1 ? 'Launch' : 'Launches'}
              </button>

              {/* Right: Actions Menu */}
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
                      onClick={() => handleDelete(tag)}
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

      {/* Merge Modal */}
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

      {/* Add new tag */}
      <div className="flex gap-2">
        <input
          type="text"
          value={newTag}
          onChange={(e) => setNewTag(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAddTag()}
          className="flex-1 px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent bg-bg-primary"
          placeholder="Add new tag..."
        />
        <button
          onClick={handleAddTag}
          disabled={loading === 'new' || !newTag.trim()}
          className="px-4 py-2 bg-accent text-white rounded-lg cursor-pointer hover:bg-accent-hover disabled:opacity-50"
        >
          <Icon name="add" variant="fill" className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
