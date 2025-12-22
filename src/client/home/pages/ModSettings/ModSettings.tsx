import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from '../../context/RouterContext';
import { navigateTo } from '@devvit/web/client';
import { useOpenProductModal, useOpenSubmitModal } from '../../context/ModalContext';
import { useShowToast } from '../../utils/toast';
import { useApp, useLaunchPeriod } from '../../context/AppContext';
import { SubredditSettings, ProductData, DEFAULT_RULES } from '../../../../shared/types/api';
import {
  HiRefresh,
  HiChevronDown,
  HiChevronLeft,
  HiChevronRight,
  HiUser,
  HiSortDescending,
} from 'react-icons/hi';
import { FiExternalLink, FiCalendar } from 'react-icons/fi';
import { BsHash } from 'react-icons/bs';
import { Icon } from '../../components/Icons';
import { CategoriesTab } from './CategoriesTab';
import { TagsTab } from './TagsTab';
import { RulesTab } from './RulesTab';
import { AdminsTab } from './AdminsTab';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { IoMailOutline } from 'react-icons/io5';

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

  const [showRequestChangesModal, setShowRequestChangesModal] = useState(false);
  const [selectedProductForChanges, setSelectedProductForChanges] = useState<ProductData | null>(
    null
  );
  const [changeRequestNotes, setChangeRequestNotes] = useState('');
  const [deleteConfirmProduct, setDeleteConfirmProduct] = useState<ProductData | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [listingDisplayCount, setListingDisplayCount] = useState(10);

  // Message owner modal state
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [selectedProductForMessage, setSelectedProductForMessage] = useState<ProductData | null>(
    null
  );
  const [messageSubject, setMessageSubject] = useState('');
  const [messageBody, setMessageBody] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);

  // Tab overflow menu
  const [showTabDropdown, setShowTabDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const tabsContainerRef = useRef<HTMLDivElement>(null);
  const [visibleTabCount, setVisibleTabCount] = useState(7); // Start with all visible

  // Calculate how many tabs fit
  useEffect(() => {
    const calculateVisibleTabs = () => {
      if (!tabsContainerRef.current) return;
      const containerWidth = tabsContainerRef.current.offsetWidth;
      // Reserve ~60px for the "more" button
      const moreButtonWidth = 60;
      const availableWidth = containerWidth - moreButtonWidth;
      // Estimate ~90px per tab on average
      const estimatedTabWidth = 90;
      const maxTabs = Math.max(1, Math.floor(availableWidth / estimatedTabWidth));
      setVisibleTabCount(maxTabs);
    };

    calculateVisibleTabs();
    window.addEventListener('resize', calculateVisibleTabs);
    return () => window.removeEventListener('resize', calculateVisibleTabs);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowTabDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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

  const openMessageModal = (product: ProductData) => {
    setSelectedProductForMessage(product);
    setMessageSubject(`Message regarding "${product.title}"`);
    setMessageBody('');
    setShowMessageModal(true);
  };

  const handleSendMessage = async () => {
    if (!selectedProductForMessage || !messageBody.trim()) return;

    setSendingMessage(true);
    try {
      const res = await fetch(`/api/mod/products/${selectedProductForMessage.id}/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject: messageSubject,
          message: messageBody,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to send message');
      }

      showToast('Message sent successfully', 'success');
      setShowMessageModal(false);
      setSelectedProductForMessage(null);
      setMessageSubject('');
      setMessageBody('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send message');
    } finally {
      setSendingMessage(false);
    }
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
    { id: 'manage-listings', label: 'Listings' },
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

  // Only show launched products - scheduled products are in Launch Queue tab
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

  const displayedLaunchedProducts = launchedProducts.slice(0, listingDisplayCount);
  const hasMoreListings = listingDisplayCount < launchedProducts.length;

  return (
    <div className="flex flex-col min-h-screen py-3">
      <div className="max-w-4xl mx-auto w-full px-6">
        <h1 className="text-lg font-bold mb-2">Moderation Settings</h1>

        {error && <div className="mb-4 p-3 bg-error/10 text-error rounded-lg text-sm">{error}</div>}
        {success && (
          <div className="mb-4 p-3 bg-success/10 text-success rounded-lg text-sm">{success}</div>
        )}
      </div>

      {/* Tabs with overflow menu */}
      <div className="relative border-b border-border-secondary mb-3">
        <div className="max-w-4xl mx-auto px-6" ref={tabsContainerRef}>
          <div className="flex items-center gap-4">
            {/* Visible tabs */}
            {tabs
              .filter((tab) => !tab.modOnly || isMod)
              .slice(0, visibleTabCount)
              .map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-2 text-sm font-medium cursor-pointer transition-colors whitespace-nowrap border-b-[3px] -mb-px ${
                    activeTab === tab.id
                      ? 'border-text-primary text-text-primary'
                      : 'border-transparent text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {tab.label}
                </button>
              ))}

            {/* Overflow menu */}
            {tabs.filter((tab) => !tab.modOnly || isMod).length > visibleTabCount && (
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setShowTabDropdown(!showTabDropdown)}
                  className={`flex items-center gap-1 py-2 text-sm font-medium cursor-pointer transition-colors border-b-[3px] -mb-px ${
                    tabs
                      .filter((tab) => !tab.modOnly || isMod)
                      .slice(visibleTabCount)
                      .some((t) => t.id === activeTab)
                      ? 'border-text-primary text-text-primary'
                      : 'border-transparent text-text-secondary hover:text-text-primary'
                  }`}
                >
                  More
                  <HiChevronDown
                    className={`w-4 h-4 transition-transform ${showTabDropdown ? 'rotate-180' : ''}`}
                  />
                </button>

                {showTabDropdown && (
                  <div className="absolute top-full right-0 mt-1 bg-bg-elevated border border-border-secondary rounded-lg shadow-lg z-50 overflow-hidden min-w-[140px]">
                    {tabs
                      .filter((tab) => !tab.modOnly || isMod)
                      .slice(visibleTabCount)
                      .map((tab) => (
                        <button
                          key={tab.id}
                          onClick={() => {
                            setActiveTab(tab.id);
                            setShowTabDropdown(false);
                          }}
                          className={`w-full text-left px-4 py-2.5 text-sm cursor-pointer transition-colors ${
                            activeTab === tab.id
                              ? 'bg-accent/10 text-accent font-medium'
                              : 'text-text-secondary hover:bg-bg-hover hover:text-text-primary'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto w-full px-6">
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
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-semibold">Reported Items</h2>
                <p className="text-sm text-text-tertiary">
                  Manage items flagged by users. You can review reports, reach out to the owner,
                  remove items, or ignore reports.
                </p>
              </div>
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
            ) : sortedReviewProducts.filter((p) => (p.reports?.length ?? 0) > 0).length === 0 ? (
              <p className="text-sm text-text-tertiary text-center py-8">No reported items</p>
            ) : (
              <div className="flex flex-col gap-6">
                {sortedReviewProducts
                  .filter((product) => (product.reports?.length ?? 0) > 0)
                  .map((product) => {
                    const reportsList = product.reports ?? [];

                    return (
                      <div
                        key={product.id}
                        className="border border-border-secondary rounded-xl overflow-hidden"
                      >
                        {/* Product Header */}
                        <div className="p-4 bg-bg-primary">
                          <div className="flex items-start gap-3">
                            <img
                              src={product.logo}
                              alt={product.title}
                              className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => openProductModal(product.id)}
                                  className="font-semibold hover:text-accent text-left cursor-pointer"
                                >
                                  {product.title}
                                </button>
                                {product.link && (
                                  <a
                                    href={product.link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="text-text-tertiary hover:text-accent"
                                  >
                                    <FiExternalLink className="w-4 h-4" />
                                  </a>
                                )}
                              </div>
                              <p className="text-sm text-text-secondary truncate">
                                {product.description}
                              </p>
                              <div className="flex flex-wrap items-center gap-2 mt-2">
                                {product.genre && (
                                  <span className="flex items-center gap-1 text-xs text-text-tertiary">
                                    <Icon
                                      name="view-grid"
                                      variant="outline"
                                      className="w-3 h-3 flex-shrink-0"
                                    />
                                    <span className="truncate max-w-[120px]">{product.genre}</span>
                                  </span>
                                )}
                                {product.tags?.slice(0, 2).map((tag) => (
                                  <span key={tag} className="text-xs text-text-tertiary">
                                    #{tag}
                                  </span>
                                ))}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 flex-shrink-0">
                              <button
                                onClick={() => openMessageModal(product)}
                                className="p-2 hover:bg-bg-hover rounded-lg cursor-pointer text-text-muted hover:text-accent"
                                title="Message owner"
                              >
                                <IoMailOutline className="w-5 h-5" />
                              </button>
                              <button
                                onClick={() => openSubmitModal(product.id)}
                                className="p-2 hover:bg-bg-hover rounded-lg cursor-pointer text-text-muted hover:text-accent"
                                title="Edit"
                              >
                                <Icon name="edit" variant="outline" className="w-5 h-5" />
                              </button>
                              <button
                                onClick={() =>
                                  handleUpdateProductStatus(
                                    product.id,
                                    'removed',
                                    'Removed by moderator'
                                  )
                                }
                                className="p-2 hover:bg-error/10 rounded-lg cursor-pointer text-text-muted hover:text-error"
                                title="Remove Item"
                              >
                                <Icon name="delete" variant="outline" className="w-5 h-5" />
                              </button>
                            </div>
                          </div>
                          {/* Stats Row */}
                          <div className="flex items-center gap-4 mt-3 text-xs text-text-tertiary">
                            <span className="flex items-center gap-1">
                              <Icon name="upvote" variant="outline" className="w-3.5 h-3.5" />
                              {product.upvotes}
                            </span>
                            <span className="flex items-center gap-1">
                              <FiCalendar className="w-3.5 h-3.5" />
                              {new Date(product.launchDate).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })}
                            </span>
                            <button
                              onClick={() => navigate(`/account/${product.authorName}`)}
                              className="flex items-center gap-1 hover:text-accent hover:underline cursor-pointer"
                            >
                              <HiUser className="w-3.5 h-3.5" />
                              u/{product.authorName}
                            </button>
                            <span className="flex items-center gap-1 text-error bg-error/10 px-2 py-0.5 rounded">
                              <Icon name="report" variant="outline" className="w-3.5 h-3.5" />
                              {reportsList.length} {reportsList.length === 1 ? 'Report' : 'Reports'}
                            </span>
                          </div>
                        </div>

                        {/* Reports List - Always Expanded */}
                        <div className="border-t border-border-secondary">
                          {reportsList.map((report, index) => (
                            <div
                              key={report.id}
                              className={`p-4 ${index !== reportsList.length - 1 ? 'border-b border-border-secondary' : ''}`}
                            >
                              {/* Report Header */}
                              <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
                                <span className="flex items-center gap-2 text-sm font-medium text-error">
                                  <Icon name="report" variant="fill" className="w-4 h-4" />
                                  {report.reason}
                                </span>
                                <div className="flex items-center gap-3 text-sm">
                                  <button
                                    onClick={() => openMessageModal(product)}
                                    className="flex items-center gap-1 text-text-secondary hover:text-accent hover:underline cursor-pointer"
                                  >
                                    <IoMailOutline className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() =>
                                      handleUpdateProductStatus(
                                        product.id,
                                        'removed',
                                        `Removed due to: ${report.reason}`
                                      )
                                    }
                                    className="flex items-center gap-1 text-text-secondary hover:text-error hover:underline cursor-pointer"
                                  >
                                    <Icon name="delete" variant="outline" className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteReport(product.id, report.id)}
                                    className="flex items-center gap-1 text-text-secondary hover:text-accent hover:underline cursor-pointer"
                                  >
                                    <Icon name="clear" variant="fill" className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                              {/* Report Notes */}
                              {report.notes && (
                                <p className="text-sm text-text-secondary mb-2">{report.notes}</p>
                              )}
                              {/* Reporter Info */}
                              <p className="text-xs text-text-muted">
                                Reported by{' '}
                                <button
                                  onClick={() => navigate(`/account/${report.reporterName}`)}
                                  className="text-text-tertiary hover:text-accent hover:underline cursor-pointer"
                                >
                                  u/{report.reporterName}
                                </button>{' '}
                                •{' '}
                                {(() => {
                                  const diff = Date.now() - new Date(report.createdAt).getTime();
                                  const hours = Math.floor(diff / (1000 * 60 * 60));
                                  const days = Math.floor(hours / 24);
                                  if (days > 0) return `${days}d ago`;
                                  if (hours > 0) return `${hours}h ago`;
                                  return 'Just now';
                                })()}
                              </p>
                            </div>
                          ))}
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

        {/* Message Owner Modal */}
        {showMessageModal && selectedProductForMessage && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-bg-elevated rounded-xl shadow-2xl w-full max-w-md">
              <div className="flex items-center justify-between p-4 border-b border-border-secondary">
                <h3 className="text-lg font-semibold">Message Owner</h3>
                <button
                  onClick={() => {
                    setShowMessageModal(false);
                    setSelectedProductForMessage(null);
                    setMessageSubject('');
                    setMessageBody('');
                  }}
                  className="p-1 hover:bg-bg-hover rounded-lg cursor-pointer"
                >
                  <Icon name="clear" variant="fill" className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 flex flex-col gap-4">
                <p className="text-sm text-text-secondary">
                  Send a private message to{' '}
                  <strong>u/{selectedProductForMessage.authorName}</strong> regarding{' '}
                  <strong>{selectedProductForMessage.title}</strong>.
                </p>

                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={messageSubject}
                    onChange={(e) => setMessageSubject(e.target.value)}
                    className="w-full px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent bg-bg-primary text-sm"
                    placeholder="Subject line..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-text-secondary mb-1">
                    Message
                  </label>
                  <textarea
                    value={messageBody}
                    onChange={(e) => setMessageBody(e.target.value)}
                    className="w-full px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent h-32 resize-none bg-bg-primary text-sm"
                    placeholder="Your message to the product owner..."
                  />
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setShowMessageModal(false);
                      setSelectedProductForMessage(null);
                      setMessageSubject('');
                      setMessageBody('');
                    }}
                    className="flex-1 px-4 py-2 bg-bg-tertiary text-text-primary rounded-lg hover:bg-bg-hover cursor-pointer font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSendMessage}
                    disabled={!messageBody.trim() || sendingMessage}
                    className="flex-1 px-4 py-2 bg-accent text-white rounded-full hover:bg-accent-hover cursor-pointer font-medium disabled:opacity-50"
                  >
                    {sendingMessage ? 'Sending...' : 'Send Message'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'launch-queue' && (
          <div className="flex flex-col gap-4">
            {/* Header Row */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Launch Queue</h2>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <div className="flex-1 sm:flex-none relative">
                  <Icon
                    name="search"
                    variant="outline"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted"
                  />
                  <input
                    type="text"
                    placeholder="Search"
                    className="w-full sm:w-32 pl-9 pr-3 py-1.5 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent bg-bg-primary text-sm"
                  />
                </div>
                <select
                  value={queueSort}
                  onChange={(e) => setQueueSort(e.target.value as 'recently_added' | 'launch_date')}
                  className="px-3 py-1.5 text-sm border border-border-primary rounded-lg focus:outline-none cursor-pointer bg-bg-primary"
                >
                  <option value="launch_date">Launch date</option>
                  <option value="recently_added">Recently Added</option>
                </select>
                <button
                  onClick={fetchModProducts}
                  disabled={loadingProducts}
                  className="p-1.5 hover:bg-bg-hover rounded-lg cursor-pointer"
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
              <p className="text-sm text-text-tertiary text-center py-8">No scheduled launches</p>
            ) : (
              <div className="flex flex-col gap-4">
                {Object.entries(groupedScheduledProducts).map(([dateKey, products]) => (
                  <div key={dateKey} className="flex flex-col gap-3">
                    {/* Date/Week Header */}
                    <div className="flex items-center gap-3">
                      <h3 className="font-medium text-text-primary whitespace-nowrap">{dateKey}</h3>
                      <div className="flex-1 h-px bg-border-secondary" />
                      <span className="text-sm text-accent font-medium whitespace-nowrap">
                        {products.length} {products.length === 1 ? 'launch' : 'launches'}
                      </span>
                    </div>
                    {/* Products */}
                    <div className="flex flex-col gap-3">
                      {products.map((product) => (
                        <div
                          key={product.id}
                          className="border border-border-secondary rounded-xl p-3"
                        >
                          <div className="flex flex-col">
                            {/* Top Section */}
                            <div className="flex items-start gap-4">
                              <img
                                src={product.logo}
                                alt={product.title}
                                className="w-20 h-20 rounded-lg object-cover flex-shrink-0 bg-bg-tertiary"
                              />
                              <div className="flex-1 min-w-0">
                                {/* Title & Actions Row */}
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <button
                                      onClick={() => openProductModal(product.id)}
                                      className="font-bold text-base text-text-primary hover:text-accent cursor-pointer truncate leading-tight"
                                    >
                                      {product.title}
                                    </button>
                                    {product.link && (
                                      <a
                                        href={product.link}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={(e) => e.stopPropagation()}
                                        className="text-text-tertiary hover:text-accent flex-shrink-0"
                                      >
                                        <FiExternalLink className="w-4 h-4" />
                                      </a>
                                    )}
                                  </div>

                                  {/* Actions Top Right */}
                                  <div className="flex items-center gap-1 flex-shrink-0 -mr-1 -mt-1">
                                    <button
                                      onClick={() => openMessageModal(product)}
                                      className="p-1.5 hover:bg-bg-hover rounded-lg cursor-pointer text-text-tertiary hover:text-accent transition-colors"
                                      title="Message owner"
                                    >
                                      <IoMailOutline className="w-4 h-4" />
                                    </button>
                                    <button
                                      onClick={() => openSubmitModal(product.id)}
                                      className="p-1.5 hover:bg-bg-hover rounded-lg cursor-pointer text-text-tertiary hover:text-accent transition-colors"
                                      title="Edit"
                                    >
                                      <Icon name="edit" variant="outline" className="w-4 h-4" />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteProduct(product)}
                                      className="p-1.5 hover:bg-error/10 rounded-lg cursor-pointer text-text-tertiary hover:text-error transition-colors"
                                      title="Delete"
                                    >
                                      <Icon name="delete" variant="outline" className="w-4 h-4" />
                                    </button>
                                  </div>
                                </div>

                                <p className="text-sm text-text-secondary truncate mt-0.5">
                                  {product.description}
                                </p>

                                {/* Category + Tags */}
                                <div className="flex flex-wrap items-center gap-2 mt-1.5">
                                  {product.genre && (
                                    <span className="flex items-center gap-1 text-xs text-text-tertiary">
                                      <Icon
                                        name="view-grid"
                                        variant="outline"
                                        className="w-3 h-3 flex-shrink-0"
                                      />
                                      <span className="truncate max-w-[120px]">
                                        {product.genre}
                                      </span>
                                    </span>
                                  )}
                                  {product.tags?.slice(0, 3).map((tag) => (
                                    <span key={tag} className="text-xs text-text-tertiary">
                                      #{tag}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </div>

                            {/* Stats Row */}
                            <div className="flex items-center justify-between mt-3 text-xs text-text-tertiary">
                              <div className="flex items-center gap-4">
                                <span className="flex items-center gap-1.5">
                                  <FiCalendar className="w-4 h-4" />
                                  <span>
                                    {new Date(product.launchDate).toLocaleDateString('en-US', {
                                      month: 'long',
                                      day: 'numeric',
                                      year: 'numeric',
                                    })}
                                  </span>
                                </span>
                                <button
                                  onClick={() =>
                                    navigateTo(`https://reddit.com/u/${product.authorName}`)
                                  }
                                  className="flex items-center gap-1.5 hover:text-accent hover:underline cursor-pointer"
                                >
                                  <HiUser className="w-4 h-4" />
                                  <span>u/{product.authorName}</span>
                                </button>
                              </div>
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
            {/* Header Row - Desktop: Title + Search + Sort + Refresh */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Manage Listings</h2>
              <div className="flex items-center gap-2">
                <div className="relative flex-1 sm:flex-none">
                  <Icon
                    name="search"
                    variant="outline"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted"
                  />
                  <input
                    type="text"
                    placeholder="Search"
                    value={listingFilter}
                    onChange={(e) => setListingFilter(e.target.value)}
                    className="w-full sm:w-48 pl-9 pr-3 py-1.5 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent bg-bg-primary text-sm"
                  />
                </div>
                <button
                  onClick={fetchModProducts}
                  disabled={loadingProducts}
                  className="p-1.5 hover:bg-bg-hover rounded-lg cursor-pointer flex-shrink-0"
                >
                  <HiRefresh className={`w-5 h-5 ${loadingProducts ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {/* Filters Row - Full Width, No Wrap */}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <select
                  value={listingCategoryFilter}
                  onChange={(e) => setListingCategoryFilter(e.target.value)}
                  className="w-full appearance-none pl-8 pr-8 py-2 border border-border-primary rounded-lg focus:outline-none cursor-pointer bg-bg-primary text-sm"
                >
                  <option value="all">All Categories</option>
                  {settings?.categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <Icon
                  name="view-grid"
                  variant="outline"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none"
                />
                <HiChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
              </div>
              <div className="relative flex-1">
                <select
                  value={listingTagFilter}
                  onChange={(e) => setListingTagFilter(e.target.value)}
                  className="w-full appearance-none pl-8 pr-8 py-2 border border-border-primary rounded-lg focus:outline-none cursor-pointer bg-bg-primary text-sm"
                >
                  <option value="all">All Tags</option>
                  {settings?.tags.map((tag) => (
                    <option key={tag} value={tag}>
                      {tag}
                    </option>
                  ))}
                </select>
                <BsHash className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
                <HiChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
              </div>
              <div className="relative flex-1">
                <select
                  value={listingSort}
                  onChange={(e) => setListingSort(e.target.value as 'newest' | 'upvotes')}
                  className="w-full appearance-none pl-8 pr-8 py-2 border border-border-primary rounded-lg focus:outline-none cursor-pointer bg-bg-primary text-sm"
                >
                  <option value="newest">Recent</option>
                  <option value="upvotes">Upvotes</option>
                </select>
                <HiSortDescending className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
                <HiChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
              </div>
            </div>

            {loadingProducts ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin w-6 h-6 border-2 border-accent border-t-transparent rounded-full" />
              </div>
            ) : launchedProducts.length === 0 ? (
              <p className="text-sm text-text-tertiary text-center py-8">No launches found</p>
            ) : (
              <div className="flex flex-col gap-3">
                {displayedLaunchedProducts.map((product) => (
                  <div key={product.id} className="border border-border-secondary rounded-xl p-3">
                    <div className="flex flex-col">
                      {/* Top Section */}
                      <div className="flex items-start gap-4">
                        <img
                          src={product.logo}
                          alt={product.title}
                          className="w-20 h-20 rounded-lg object-cover flex-shrink-0 bg-bg-tertiary"
                        />
                        <div className="flex-1 min-w-0">
                          {/* Title & Actions Row */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <button
                                onClick={() => openProductModal(product.id)}
                                className="font-bold text-base text-text-primary hover:text-accent cursor-pointer truncate leading-tight"
                              >
                                {product.title}
                              </button>
                              {product.link && (
                                <a
                                  href={product.link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  className="text-text-tertiary hover:text-accent flex-shrink-0"
                                >
                                  <FiExternalLink className="w-4 h-4" />
                                </a>
                              )}
                            </div>

                            {/* Actions Top Right */}
                            <div className="flex items-center gap-1 flex-shrink-0 -mr-1 -mt-1">
                              <button
                                onClick={() => openMessageModal(product)}
                                className="p-1.5 hover:bg-bg-hover rounded-lg cursor-pointer text-text-tertiary hover:text-accent transition-colors"
                                title="Message owner"
                              >
                                <IoMailOutline className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => openSubmitModal(product.id)}
                                className="p-1.5 hover:bg-bg-hover rounded-lg cursor-pointer text-text-tertiary hover:text-accent transition-colors"
                                title="Edit"
                              >
                                <Icon name="edit" variant="outline" className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteProduct(product)}
                                className="p-1.5 hover:bg-error/10 rounded-lg cursor-pointer text-text-tertiary hover:text-error transition-colors"
                                title="Delete"
                              >
                                <Icon name="delete" variant="outline" className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <p className="text-sm text-text-secondary truncate mt-0.5">
                            {product.description}
                          </p>

                          {/* Category + Tags */}
                          <div className="flex flex-wrap items-center gap-2 mt-1.5">
                            {product.genre && (
                              <span className="flex items-center gap-1 text-xs text-text-tertiary">
                                <Icon
                                  name="view-grid"
                                  variant="outline"
                                  className="w-3 h-3 flex-shrink-0"
                                />
                                <span className="truncate max-w-[120px]">{product.genre}</span>
                              </span>
                            )}
                            {product.tags?.slice(0, 3).map((tag) => (
                              <span key={tag} className="text-xs text-text-tertiary">
                                #{tag}
                              </span>
                            ))}
                            {(product.tags?.length ?? 0) > 3 && (
                              <span className="text-xs text-text-muted">
                                +{(product.tags?.length ?? 0) - 3}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Stats Row */}
                      <div className="flex items-center justify-between mt-3 text-xs text-text-tertiary">
                        <div className="flex items-center gap-4">
                          <span className="flex items-center gap-1.5 hover:text-accent transition-colors cursor-default">
                            <Icon name="upvote" variant="outline" className="w-4 h-4" />
                            <span className="font-medium text-text-primary text-sm">
                              {product.upvotes}
                            </span>
                          </span>
                          <span className="flex items-center gap-1.5">
                            <FiCalendar className="w-4 h-4" />
                            <span>
                              {new Date(product.launchDate).toLocaleDateString('en-US', {
                                month: 'long',
                                day: 'numeric',
                                year: 'numeric',
                              })}
                            </span>
                          </span>
                          <button
                            onClick={() => navigateTo(`https://reddit.com/u/${product.authorName}`)}
                            className="flex items-center gap-1.5 hover:text-accent hover:underline cursor-pointer"
                          >
                            <HiUser className="w-4 h-4" />
                            <span>u/{product.authorName}</span>
                          </button>
                        </div>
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
        title="Delete Item"
        message={
          <>
            Are you sure you want to delete <strong>{deleteConfirmProduct?.title}</strong>? This
            action cannot be undone.
          </>
        }
        confirmText="Delete Item"
        variant="danger"
        loading={deleting}
      />
    </div>
  );
};
