import { useState, useEffect } from 'react';
import { useNavigate } from '../context/RouterContext';
import { useApp, useCategories, useTags, useLaunchPeriod, usePostTitle } from '../context/AppContext';
import { SubredditSettings, ProductData, DEFAULT_RULES, LaunchPeriod } from '../../../shared/types/api';
import {
  HiPlus,
  HiX,
  HiTrash,
  HiCheck,
  HiRefresh,
  HiPencil,
  HiExclamation,
  HiChevronDown,
  HiChevronUp,
} from 'react-icons/hi';
import { BiUpvote } from 'react-icons/bi';
import { TbMessageReport } from 'react-icons/tb';

type TabType = 'post-settings' | 'rules' | 'categories' | 'tags' | 'admins' | 'reviews' | 'launch-queue' | 'manage-listings';

export const ModSettings = () => {
  const navigate = useNavigate();
  const { data } = useApp();
  const [settings, setSettings] = useState<SubredditSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('post-settings');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  
  const [editedRules, setEditedRules] = useState<string[]>([]);
  const [useCustomRules, setUseCustomRules] = useState(false);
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
  const [listingSort, setListingSort] = useState<'newest' | 'upvotes'>('newest');
  const [reportsCollapsed, setReportsCollapsed] = useState<Record<string, boolean>>({});
  const [requestsCollapsed, setRequestsCollapsed] = useState<Record<string, boolean>>({});

  
  const [showRequestChangesModal, setShowRequestChangesModal] = useState(false);
  const [selectedProductForChanges, setSelectedProductForChanges] = useState<ProductData | null>(null);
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
          setUseCustomRules(data.rules !== null);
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
      fetchReviews();
    } else if ((activeTab === 'launch-queue' || activeTab === 'manage-listings') && canManage) {
      fetchModProducts();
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
        setAllProducts(prev => prev.filter(p => p.id !== productId));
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
    handleSaveSettings({ rules: useCustomRules ? editedRules : null });
  };

  const handleSaveCategories = () => {
    handleSaveSettings({ categories: editedCategories });
  };

  const handleSaveTags = () => {
    handleSaveSettings({ tags: editedTags });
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
      const res = await fetch('/api/admins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminUsername: newAdminUsername.trim() }),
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

      fetchReviews();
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

      fetchReviews();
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
    await handleUpdateProductStatus(selectedProductForChanges.id, 'action_required', changeRequestNotes);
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
        <p className="text-gray-600">Loading settings...</p>
      </div>
    );
  }

  if (!canManage) {
    return (
      <div className="flex flex-col justify-center items-center min-h-screen gap-4">
        <p className="text-gray-600">You don't have permission to access this page.</p>
        <button
          onClick={() => navigate('/')}
          className="px-4 py-2 bg-accent text-white rounded-lg cursor-pointer"
        >
          Go Home
        </button>
      </div>
    );
  }

  const tabs: { id: TabType; label: string; modOnly?: boolean }[] = [
    { id: 'post-settings', label: 'Post Settings' },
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

  const scheduledProducts = allProducts.filter(p => p.status === 'scheduled')
    .sort((a, b) => new Date(a.launchDate).getTime() - new Date(b.launchDate).getTime());

  const launchedProducts = allProducts.filter(p => p.status === 'launched')
    .filter(p => p.title.toLowerCase().includes(listingFilter.toLowerCase()))
    .sort((a, b) => {
      if (listingSort === 'upvotes') return b.upvotes - a.upvotes;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  return (
    <div className="flex flex-col min-h-screen px-6 py-8">
      <div className="max-w-4xl mx-auto w-full">
        <h1 className="text-2xl font-bold mb-2">Moderation Settings</h1>
        <p className="text-gray-600 mb-6">
          {isMod ? 'Moderator' : 'Admin'} access for r/{data?.subredditName}
        </p>

        {error && (
          <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg text-sm">{error}</div>
        )}
        {success && (
          <div className="mb-4 p-3 bg-green-100 text-green-700 rounded-lg text-sm">{success}</div>
        )}

        <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-lg mb-6 overflow-x-auto">
          {tabs
            .filter((tab) => !tab.modOnly || isMod)
            .map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-white shadow text-gray-900'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
        </div>

        {activeTab === 'post-settings' && (
          <PostSettingsTab
            setSuccess={setSuccess}
            setError={setError}
          />
        )}

        {activeTab === 'rules' && (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Submission Rules</h2>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useCustomRules}
                  onChange={(e) => {
                    setUseCustomRules(e.target.checked);
                    if (!e.target.checked) {
                      setEditedRules(DEFAULT_RULES);
                    }
                  }}
                  className="w-4 h-4 accent-accent cursor-pointer"
                />
                <span className="text-sm text-gray-600">Use custom rules</span>
              </label>
            </div>

            {!useCustomRules && (
              <p className="text-sm text-gray-500">
                Using default rules. Enable custom rules to modify.
              </p>
            )}

            <div className="flex flex-col gap-2">
              {editedRules.map((rule, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg"
                >
                  <span className="text-sm text-accent font-medium">{index + 1}.</span>
                  <span className="flex-1 text-sm">{rule}</span>
                  {useCustomRules && (
                    <button
                      onClick={() => handleRemoveItem('rules', index)}
                      className="p-1 hover:bg-red-100 rounded cursor-pointer text-gray-400 hover:text-red-600"
                    >
                      <HiX className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {useCustomRules && (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newItem}
                  onChange={(e) => setNewItem(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddItem('rules')}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                  placeholder="Add a new rule..."
                />
                <button
                  onClick={() => handleAddItem('rules')}
                  className="px-4 py-2 bg-accent text-white rounded-lg cursor-pointer hover:bg-accent/90"
                >
                  <HiPlus className="w-5 h-5" />
                </button>
              </div>
            )}

            <button
              onClick={handleSaveRules}
              disabled={saving}
              className="self-end px-6 py-2 bg-accent text-white rounded-full cursor-pointer hover:bg-accent/90 font-medium disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Rules'}
            </button>
          </div>
        )}

        {activeTab === 'categories' && (
          <CategoriesTab
            setSuccess={setSuccess}
            setError={setError}
          />
        )}

        {activeTab === 'tags' && (
          <TagsTab
            setSuccess={setSuccess}
            setError={setError}
          />
        )}

        {activeTab === 'admins' && isMod && (
          <div className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold">Manage Admins</h2>
            <p className="text-sm text-gray-600">
              Admins can manage product listings but don't need to be Reddit moderators.
            </p>

            <div className="flex gap-2">
              <input
                type="text"
                value={newAdminUsername}
                onChange={(e) => setNewAdminUsername(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddAdmin()}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                placeholder="Reddit username..."
              />
              <button
                onClick={handleAddAdmin}
                disabled={addingAdmin || !newAdminUsername.trim()}
                className="px-4 py-2 bg-accent text-white rounded-lg cursor-pointer hover:bg-accent/90 disabled:opacity-50"
              >
                {addingAdmin ? '...' : <HiPlus className="w-5 h-5" />}
              </button>
            </div>

            {settings?.admins && settings.admins.length > 0 ? (
              <div className="flex flex-col gap-2">
                {settings.admins.map((admin) => (
                  <div
                    key={admin}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <span className="text-sm font-medium">u/{admin}</span>
                    <button
                      onClick={() => handleRemoveAdmin(admin)}
                      className="p-2 hover:bg-red-100 rounded-lg cursor-pointer text-gray-400 hover:text-red-600"
                    >
                      <HiTrash className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-500 text-center py-4">No admins added yet</p>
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
                className="p-2 hover:bg-gray-100 rounded-lg cursor-pointer"
              >
                <HiRefresh className={`w-5 h-5 ${loadingReviews ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {loadingReviews ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin w-6 h-6 border-2 border-accent border-t-transparent rounded-full" />
              </div>
            ) : sortedReviewProducts.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-8">No products to review</p>
            ) : (
              <div className="flex flex-col gap-4">
                {sortedReviewProducts.map((product) => {
                  const isReportsCollapsed = reportsCollapsed[product.id] ?? true;
                  const isRequestCollapsed = requestsCollapsed[product.id] ?? true;
                  const reportsCount = product.reports?.length ?? 0;
                  const reportsList = product.reports ?? [];

                  return (
                    <div
                      key={product.id}
                      className="border border-gray-200 rounded-xl p-4"
                    >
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
                          <p className="text-sm text-gray-600 truncate">{product.description}</p>
                          <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                            <span>by u/{product.authorName}</span>
                            <span className="flex items-center gap-1">
                              <BiUpvote className="w-3.5 h-3.5" /> {product.upvotes}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-2 mt-2 text-xs">
                            {product.status === 'under_review' && (
                              <span className="px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded-full font-medium">
                                Under review
                              </span>
                            )}
                            {product.status === 'action_required' && (
                              <span className="px-2 py-0.5 bg-red-100 text-red-700 rounded-full font-medium">
                                Changes requested
                              </span>
                            )}
                            {reportsCount > 0 && (
                              <span className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded-full font-medium flex items-center gap-1">
                                <TbMessageReport className="w-3.5 h-3.5" /> {reportsCount} report
                                {reportsCount > 1 ? 's' : ''}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {product.status === 'action_required' && product.reviewNotes && (
                        <div className="mt-4 pt-4 border-t border-gray-100">
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-medium flex items-center gap-2 text-red-700">
                              <HiExclamation className="w-4 h-4" /> Requested changes
                            </p>
                            <button
                              onClick={() => toggleRequestsCollapsed(product.id)}
                              className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700 cursor-pointer"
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
                            <div className="mt-2 p-3 bg-red-50 text-red-700 rounded-lg text-sm whitespace-pre-wrap">
                              {product.reviewNotes}
                            </div>
                          )}
                        </div>
                      )}

                      {reportsCount > 0 && (
                        <div className="mt-4 pt-4 border-t border-gray-100">
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-medium flex items-center gap-1">
                              <TbMessageReport className="w-4 h-4" /> {reportsCount} Report
                              {reportsCount > 1 ? 's' : ''}
                            </p>
                            <button
                              onClick={() => toggleReportsCollapsed(product.id)}
                              className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-700 cursor-pointer"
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
                                  className="text-xs p-2 bg-gray-50 rounded-lg"
                                >
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="font-medium text-red-600">{report.reason}</span>
                                    <span className="text-gray-400">
                                      {new Date(report.createdAt).toLocaleDateString()}
                                    </span>
                                  </div>
                                  {report.notes && (
                                    <p className="text-gray-600">{report.notes}</p>
                                  )}
                                  <p className="text-gray-400 mt-1">by u/{report.reporterName}</p>
                                  <div className="flex justify-end gap-2 mt-2 border-t border-gray-200 pt-2">
                                    <button
                                      onClick={() => handleDeleteReport(product.id, report.id)}
                                      className="p-1 hover:bg-red-100 text-gray-400 hover:text-red-600 rounded cursor-pointer"
                                      title="Dismiss Report"
                                    >
                                      <HiX className="w-4 h-4" />
                                    </button>
                                    <button
                                      onClick={() => openRequestChangesModal(product, `Reported for: ${report.reason} - ${report.notes}`)}
                                      className="p-1 hover:bg-amber-100 text-gray-400 hover:text-amber-600 rounded cursor-pointer"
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
                              className="flex items-center gap-1 px-4 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 cursor-pointer text-sm font-medium"
                            >
                              <HiCheck className="w-4 h-4" /> Approve
                            </button>

                            <button
                              onClick={() => openRequestChangesModal(product)}
                              className="flex items-center gap-1 px-4 py-2 bg-amber-100 text-amber-700 rounded-lg hover:bg-amber-200 cursor-pointer text-sm font-medium"
                            >
                              <HiExclamation className="w-4 h-4" /> Request Changes
                            </button>

                            <button
                              onClick={() => navigate(`/submit/${product.id}`)}
                              className="flex items-center gap-1 px-4 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 cursor-pointer text-sm font-medium"
                            >
                              <HiPencil className="w-4 h-4" /> Edit
                            </button>

                            <button
                              onClick={() =>
                                handleUpdateProductStatus(product.id, 'removed', 'Removed by moderator')
                              }
                              className="flex items-center gap-1 px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 cursor-pointer text-sm font-medium"
                            >
                              <HiTrash className="w-4 h-4" /> Remove
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => openRequestChangesModal(product)}
                              className="flex items-center gap-1 px-4 py-2 bg-amber-100 text-amber-700 rounded-lg hover:bg-amber-200 cursor-pointer text-sm font-medium"
                            >
                              <HiExclamation className="w-4 h-4" /> Request Changes
                            </button>

                            <button
                              onClick={() => navigate(`/submit/${product.id}`)}
                              className="flex items-center gap-1 px-4 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 cursor-pointer text-sm font-medium"
                            >
                              <HiPencil className="w-4 h-4" /> Edit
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
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
              <div className="flex items-center justify-between p-4 border-b border-gray-200">
                <h3 className="text-lg font-semibold">Request Changes</h3>
                <button
                  onClick={() => {
                    setShowRequestChangesModal(false);
                    setSelectedProductForChanges(null);
                    setChangeRequestNotes('');
                  }}
                  className="p-1 hover:bg-gray-100 rounded-lg cursor-pointer"
                >
                  <HiX className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4">
                <p className="text-gray-600 mb-4">
                  Explain what changes are required for <strong>{selectedProductForChanges.title}</strong>.
                  The product will be hidden until updated.
                </p>

                <textarea
                  value={changeRequestNotes}
                  onChange={(e) => setChangeRequestNotes(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent h-32 resize-none"
                  placeholder="Reason for requesting changes..."
                />

                <div className="flex gap-3 mt-4">
                  <button
                    onClick={() => {
                      setShowRequestChangesModal(false);
                      setSelectedProductForChanges(null);
                      setChangeRequestNotes('');
                    }}
                    className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 cursor-pointer font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSubmitChangeRequest}
                    disabled={!changeRequestNotes.trim()}
                    className="flex-1 px-4 py-2 bg-accent text-white rounded-full hover:bg-accent/90 cursor-pointer font-medium disabled:opacity-50"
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
                className="p-2 hover:bg-gray-100 rounded-lg cursor-pointer"
              >
                <HiRefresh className={`w-5 h-5 ${loadingProducts ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {loadingProducts ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin w-6 h-6 border-2 border-accent border-t-transparent rounded-full" />
              </div>
            ) : scheduledProducts.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-8">No scheduled products</p>
            ) : (
              <div className="flex flex-col gap-4">
                {scheduledProducts.map((product) => (
                  <div key={product.id} className="border border-gray-200 rounded-xl p-4">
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
                        <p className="text-sm text-gray-600 truncate">{product.description}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          Scheduled for: {new Date(product.launchDate).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => navigate(`/submit/${product.id}`)}
                          className="p-2 hover:bg-gray-100 rounded-lg cursor-pointer text-gray-600 hover:text-accent"
                        >
                          <HiPencil className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(product.id)}
                          className="p-2 hover:bg-red-50 rounded-lg cursor-pointer text-gray-600 hover:text-red-600"
                        >
                          <HiTrash className="w-5 h-5" />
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
                className="p-2 hover:bg-gray-100 rounded-lg cursor-pointer"
              >
                <HiRefresh className={`w-5 h-5 ${loadingProducts ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="flex gap-4">
              <input
                type="text"
                placeholder="Filter by title..."
                value={listingFilter}
                onChange={(e) => setListingFilter(e.target.value)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
              />
              <select
                value={listingSort}
                onChange={(e) => setListingSort(e.target.value as 'newest' | 'upvotes')}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent cursor-pointer"
              >
                <option value="newest">Newest</option>
                <option value="upvotes">Most Upvotes</option>
              </select>
            </div>

            {loadingProducts ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin w-6 h-6 border-2 border-accent border-t-transparent rounded-full" />
              </div>
            ) : launchedProducts.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-8">No products found</p>
            ) : (
              <div className="flex flex-col gap-4">
                {launchedProducts.map((product) => (
                  <div key={product.id} className="border border-gray-200 rounded-xl p-4">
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
                        <p className="text-sm text-gray-600 truncate">{product.description}</p>
                        <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                          <span>by u/{product.authorName}</span>
                          <span className="flex items-center gap-1">
                            <BiUpvote className="w-3.5 h-3.5" /> {product.upvotes}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => navigate(`/submit/${product.id}`)}
                          className="p-2 hover:bg-gray-100 rounded-lg cursor-pointer text-gray-600 hover:text-accent"
                        >
                          <HiPencil className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(product.id)}
                          className="p-2 hover:bg-red-50 rounded-lg cursor-pointer text-gray-600 hover:text-red-600"
                        >
                          <HiTrash className="w-5 h-5" />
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

type PostSettingsTabProps = {
  setSuccess: (msg: string | null) => void;
  setError: (msg: string | null) => void;
};

const PostSettingsTab = ({ setSuccess, setError }: PostSettingsTabProps) => {
  const { refetchSettings } = useApp();
  const currentLaunchPeriod = useLaunchPeriod();
  const currentTitle = usePostTitle();

  const [title, setTitle] = useState(currentTitle);
  const [launchPeriod, setLaunchPeriod] = useState<LaunchPeriod>(currentLaunchPeriod);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setTitle(currentTitle);
    setLaunchPeriod(currentLaunchPeriod);
  }, [currentTitle, currentLaunchPeriod]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/post-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, launchPeriod }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to save settings');
      }

      await refetchSettings();
      setSuccess('Post settings saved!');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-lg font-semibold">Post Settings</h2>
        <p className="text-sm text-gray-500">Configure settings specific to this post.</p>
      </div>

      <div className="flex flex-col gap-4">

        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium text-gray-700">Launch Schedule</label>
          <div className="flex gap-2">
            <button
              onClick={() => setLaunchPeriod('daily')}
              className={`px-4 py-2 rounded-lg border cursor-pointer transition-colors ${
                launchPeriod === 'daily'
                  ? 'bg-accent text-white border-accent'
                  : 'bg-white text-gray-700 border-gray-300 hover:border-accent'
              }`}
            >
              Daily Only
            </button>
            <button
              onClick={() => setLaunchPeriod('weekly')}
              className={`px-4 py-2 rounded-lg border cursor-pointer transition-colors ${
                launchPeriod === 'weekly'
                  ? 'bg-accent text-white border-accent'
                  : 'bg-white text-gray-700 border-gray-300 hover:border-accent'
              }`}
            >
              Weekly Only
            </button>
            <button
              onClick={() => setLaunchPeriod('daily_weekly')}
              className={`px-4 py-2 rounded-lg border cursor-pointer transition-colors ${
                launchPeriod === 'daily_weekly'
                  ? 'bg-accent text-white border-accent'
                  : 'bg-white text-gray-700 border-gray-300 hover:border-accent'
              }`}
            >
              Daily & Weekly
            </button>
          </div>
          <p className="text-xs text-gray-500">
            {launchPeriod === 'daily' && 'Products are launched daily. Only the daily view is available.'}
            {launchPeriod === 'weekly' && 'Products are launched weekly. Only the weekly view is available.'}
            {launchPeriod === 'daily_weekly' && 'Products can be viewed by day or week. Both views are available.'}
          </p>
        </div>
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="self-start px-6 py-2 bg-accent text-white rounded-full cursor-pointer hover:bg-accent/90 font-medium disabled:opacity-50"
      >
        {saving ? 'Saving...' : 'Save Post Settings'}
      </button>
    </div>
  );
};

type CategoriesTabProps = {
  setSuccess: (msg: string | null) => void;
  setError: (msg: string | null) => void;
};

const CategoriesTab = ({ setSuccess, setError }: CategoriesTabProps) => {
  const { refetchSettings } = useApp();
  const { effective: effectiveCategories, all: allCategories } = useCategories();
  const [enabledCategories, setEnabledCategories] = useState<string[]>(effectiveCategories);
  const [availableCategories, setAvailableCategories] = useState<string[]>(allCategories);
  const [newCategory, setNewCategory] = useState('');
  const [loading, setLoading] = useState<string | null>(null);

  useEffect(() => {
    setEnabledCategories(effectiveCategories);
    setAvailableCategories(allCategories);
  }, [effectiveCategories, allCategories]);

  const disabledCategories = availableCategories.filter(
    (cat) => !enabledCategories.includes(cat)
  );

  const handleDisableCategory = async (category: string) => {
    setLoading(category);
    try {
      const res = await fetch('/api/post-settings/toggle-category', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, enabled: false }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to disable category');
      }

      setEnabledCategories((prev) => prev.filter((c) => c !== category));
      await refetchSettings();
      setSuccess(`"${category}" disabled for this post`);
      setTimeout(() => setSuccess(null), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to disable category');
    } finally {
      setLoading(null);
    }
  };

  const handleEnableCategory = async (category: string) => {
    setLoading(category);
    try {
      const res = await fetch('/api/post-settings/toggle-category', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, enabled: true }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to enable category');
      }

      setEnabledCategories((prev) => [...prev, category]);
      await refetchSettings();
      setSuccess(`"${category}" enabled for this post`);
      setTimeout(() => setSuccess(null), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to enable category');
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

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-lg font-semibold">Categories</h2>
        <p className="text-sm text-gray-500">Manage which categories are visible on this post.</p>
      </div>

      <div className="flex flex-col gap-4">
        <div>
          <h3 className="text-sm font-medium text-gray-700 mb-2">Enabled</h3>
          <div className="flex flex-wrap gap-2">
            {enabledCategories.length === 0 ? (
              <p className="text-sm text-gray-400">No categories enabled</p>
            ) : (
              enabledCategories.map((cat) => (
                <div
                  key={cat}
                  className="flex items-center gap-2 px-3 py-1.5 bg-accent/10 text-accent rounded-full"
                >
                  <span className="text-sm font-medium">{cat}</span>
                  <button
                    onClick={() => handleDisableCategory(cat)}
                    disabled={loading === cat}
                    className="p-0.5 hover:bg-accent/20 rounded-full cursor-pointer disabled:opacity-50"
                  >
                    <HiX className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {disabledCategories.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">Suggestions</h3>
            <div className="flex flex-wrap gap-2">
              {disabledCategories.map((cat) => (
                <div
                  key={cat}
                  className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 text-gray-600 rounded-full"
                >
                  <span className="text-sm">{cat}</span>
                  <button
                    onClick={() => handleEnableCategory(cat)}
                    disabled={loading === cat}
                    className="p-0.5 hover:bg-green-200 rounded-full cursor-pointer text-gray-400 hover:text-green-600 disabled:opacity-50"
                  >
                    <HiPlus className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={newCategory}
          onChange={(e) => setNewCategory(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAddCategory()}
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
          placeholder="Add new category..."
        />
        <button
          onClick={handleAddCategory}
          disabled={loading === 'new' || !newCategory.trim()}
          className="px-4 py-2 bg-accent text-white rounded-lg cursor-pointer hover:bg-accent/90 disabled:opacity-50"
        >
          <HiPlus className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

type TagsTabProps = {
  setSuccess: (msg: string | null) => void;
  setError: (msg: string | null) => void;
};

const TagsTab = ({ setSuccess, setError }: TagsTabProps) => {
  const { refetchSettings } = useApp();
  const { effective: effectiveTags, all: allTags } = useTags();
  const [enabledTags, setEnabledTags] = useState<string[]>(effectiveTags);
  const [availableTags, setAvailableTags] = useState<string[]>(allTags);
  const [newTag, setNewTag] = useState('');
  const [loading, setLoading] = useState<string | null>(null);

  useEffect(() => {
    setEnabledTags(effectiveTags);
    setAvailableTags(allTags);
  }, [effectiveTags, allTags]);

  const disabledTags = availableTags.filter((tag) => !enabledTags.includes(tag));

  const handleDisableTag = async (tag: string) => {
    setLoading(tag);
    try {
      const res = await fetch('/api/post-settings/toggle-tag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tag, enabled: false }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to disable tag');
      }

      setEnabledTags((prev) => prev.filter((t) => t !== tag));
      await refetchSettings();
      setSuccess(`"${tag}" disabled for this post`);
      setTimeout(() => setSuccess(null), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to disable tag');
    } finally {
      setLoading(null);
    }
  };

  const handleEnableTag = async (tag: string) => {
    setLoading(tag);
    try {
      const res = await fetch('/api/post-settings/toggle-tag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tag, enabled: true }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to enable tag');
      }

      setEnabledTags((prev) => [...prev, tag]);
      await refetchSettings();
      setSuccess(`"${tag}" enabled for this post`);
      setTimeout(() => setSuccess(null), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to enable tag');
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

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-lg font-semibold">Tags</h2>
        <p className="text-sm text-gray-500">Manage which tags are visible on this post.</p>
      </div>

      <div className="flex flex-col gap-4">
        <div>
          <h3 className="text-sm font-medium text-gray-700 mb-2">Enabled</h3>
          <div className="flex flex-wrap gap-2">
            {enabledTags.length === 0 ? (
              <p className="text-sm text-gray-400">No tags enabled</p>
            ) : (
              enabledTags.map((tag) => (
                <div
                  key={tag}
                  className="flex items-center gap-2 px-3 py-1.5 bg-accent/10 text-accent rounded-full"
                >
                  <span className="text-sm font-medium">{tag}</span>
                  <button
                    onClick={() => handleDisableTag(tag)}
                    disabled={loading === tag}
                    className="p-0.5 hover:bg-accent/20 rounded-full cursor-pointer disabled:opacity-50"
                  >
                    <HiX className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {disabledTags.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">Suggestions</h3>
            <div className="flex flex-wrap gap-2">
              {disabledTags.map((tag) => (
                <div
                  key={tag}
                  className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 text-gray-600 rounded-full"
                >
                  <span className="text-sm">{tag}</span>
                  <button
                    onClick={() => handleEnableTag(tag)}
                    disabled={loading === tag}
                    className="p-0.5 hover:bg-green-200 rounded-full cursor-pointer text-gray-400 hover:text-green-600 disabled:opacity-50"
                  >
                    <HiPlus className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={newTag}
          onChange={(e) => setNewTag(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAddTag()}
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
          placeholder="Add new tag..."
        />
        <button
          onClick={handleAddTag}
          disabled={loading === 'new' || !newTag.trim()}
          className="px-4 py-2 bg-accent text-white rounded-lg cursor-pointer hover:bg-accent/90 disabled:opacity-50"
        >
          <HiPlus className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
