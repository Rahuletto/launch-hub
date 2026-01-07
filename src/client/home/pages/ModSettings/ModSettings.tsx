import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate } from '../../context/RouterContext';
import { useOpenSubmitModal, useModal } from '../../context/ModalContext';
import { useShowToast } from '../../utils/toast';
import { useApp, useLaunchPeriod } from '../../context/AppContext';
import { useProducts } from '../../context/ProductContext';
import {
  toDateString,
  getTodayPSTString,
  localDateToUTCString,
  getTodayUTC,
  isFuture,
  filterLaunchedProducts,
} from '../../utils/pst';
import {
  SubredditSettings,
  ProductData,
  DEFAULT_RULES,
} from '../../../../shared/types/api';
import { isKnownCategory } from '../../utils/categoryUtils';
import { HiRefresh, HiChevronDown, HiSortDescending } from 'react-icons/hi';
import { FiCalendar } from 'react-icons/fi';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import { BsHash } from 'react-icons/bs';
import { Icon } from '../../components/Icons';
import { CategoriesTab } from './CategoriesTab';
import { TagsTab } from './TagsTab';
import { RulesTab } from './RulesTab';
import { AdminsTab } from './AdminsTab';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { IoMailOutline, IoClose } from 'react-icons/io5';
import {
  ModProductCard,
  ActionButton,
  ReportsBadge,
} from '../../components/ModProductCard';
import { LaunchDatePicker } from '../../components/LaunchDatePicker';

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
  const openSubmitModal = useOpenSubmitModal();
  const showToast = useShowToast();
  const { data, refetchSettings } = useApp();
  const launchPeriod = useLaunchPeriod();
  const { removeProduct: removeFromContext, updateProductData } = useProducts();

  const [settings, setSettings] = useState<SubredditSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('rules');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [currentPostInstaller, setCurrentPostInstaller] = useState<
    string | null
  >(null);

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
  const [listingCategoryFilter, setListingCategoryFilter] =
    useState<string>('all');
  const [listingTagFilter, setListingTagFilter] = useState<string>('all');
  const [listingSort, setListingSort] = useState<'newest' | 'upvotes' | 'az'>(
    'upvotes'
  );
  const [queueSort, setQueueSort] = useState<'recently_added' | 'launch_date'>(
    'launch_date'
  );
  const [queueFilter, setQueueFilter] = useState('');

  const [showRequestChangesModal, setShowRequestChangesModal] = useState(false);
  const [selectedProductForChanges, setSelectedProductForChanges] =
    useState<ProductData | null>(null);
  const [changeRequestNotes, setChangeRequestNotes] = useState('');
  const [deleteConfirmProduct, setDeleteConfirmProduct] =
    useState<ProductData | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [listingDisplayCount, setListingDisplayCount] = useState(24);

  
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [selectedProductForMessage, setSelectedProductForMessage] =
    useState<ProductData | null>(null);
  const [messageSubject, setMessageSubject] = useState('');
  const [messageBody, setMessageBody] = useState('');
  const [sendingMessage, setSendingMessage] = useState(false);

  
  const [reviewDeleteConfirmProduct, setReviewDeleteConfirmProduct] = useState<{
    product: ProductData;
    reason?: string;
  } | null>(null);
  const [deletingReviewItem, setDeletingReviewItem] = useState(false);

  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [selectedProductForReschedule, setSelectedProductForReschedule] =
    useState<ProductData | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState<Date | null>(null);
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);
  const isWeeklyMode = launchPeriod === 'weekly';

  const tabsContainerRef = useRef<HTMLDivElement>(null);

  const listingsLoadMoreRef = useRef<HTMLDivElement>(null);

  const handleLoadMoreListings = useCallback(() => {
    setListingDisplayCount((prev) => prev + 10);
  }, []);

  useEffect(() => {
    if (activeTab !== 'manage-listings') return;

    const launchedCount = allProducts.filter(
      (p) => p.launchDate && !isFuture(p.launchDate)
    ).length;
    const hasMoreListings = listingDisplayCount < launchedCount;
    if (!hasMoreListings) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          handleLoadMoreListings();
        }
      },
      { threshold: 0.1, rootMargin: '400px' }
    );

    const currentRef = listingsLoadMoreRef.current;
    if (currentRef) {
      observer.observe(currentRef);
    }

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef);
      }
    };
  }, [activeTab, allProducts, listingDisplayCount, handleLoadMoreListings]);

  const isMod = data?.isMod ?? false;
  const isAdmin = data?.isAdmin ?? false;
  const canManage = isMod || isAdmin;

  const tabs: { id: TabType; label: string; modOnly?: boolean }[] = [
    { id: 'rules', label: 'Rules' },
    { id: 'categories', label: 'Categories' },
    { id: 'tags', label: 'Tags' },
    { id: 'admins', label: 'Admins', modOnly: true },
    { id: 'reviews', label: 'Reviews' },
    { id: 'launch-queue', label: 'Launch Queue' },
    { id: 'manage-listings', label: 'Listings' },
  ];

  const sortedReviewProducts = useMemo(() => {
    return [...reviewProducts].sort((a, b) => {
      const priority = (product: ProductData) => {
        if (product.status === 'action_required') return 2;
        if (product.status === 'under_review') return 0;
        return 1;
      };

      const diff = priority(a) - priority(b);
      if (diff !== 0) return diff;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [reviewProducts]);

  const scheduledProducts = useMemo(() => {
    return allProducts
      .filter((p) => p.launchDate && isFuture(p.launchDate))
      .filter((p) => p.title.toLowerCase().includes(queueFilter.toLowerCase()))
      .sort((a, b) => {
        if (queueSort === 'recently_added') {
          const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return bTime - aTime;
        }
        const aLaunch = a.launchDate
          ? toDateString(a.launchDate)
          : '9999-99-99';
        const bLaunch = b.launchDate
          ? toDateString(b.launchDate)
          : '9999-99-99';
        return aLaunch.localeCompare(bLaunch);
      });
  }, [allProducts, queueFilter, queueSort]);

  const othersTagCount = useMemo(() => {
    const definedTags = settings?.tags || [];

    return filterLaunchedProducts(allProducts).filter((p) => {
      return p.tags?.some(
        (t) => !definedTags.some((dt) => dt.toLowerCase() === t.toLowerCase())
      );
    }).length;
  }, [allProducts, settings?.tags]);

  const launchedProducts = useMemo(() => {
    const nowStr = getTodayPSTString();

    return allProducts
      .filter((p) => {
        if (!p.launchDate) return false;
        const launchStr = toDateString(p.launchDate);
        return launchStr <= nowStr;
      })
      .filter((p) =>
        p.title.toLowerCase().includes(listingFilter.toLowerCase())
      )
      .filter((p) => {
        if (listingCategoryFilter === 'all') return true;
        if (listingCategoryFilter === 'Others') {
          return !isKnownCategory(p.genre, settings?.categories || []);
        }
        return p.genre?.toLowerCase() === listingCategoryFilter.toLowerCase();
      })
      .filter((p) => {
        if (listingTagFilter === 'all') return true;
        if (listingTagFilter === 'Others') {
          const definedTags = settings?.tags || [];
          return p.tags?.some(
            (t) =>
              !definedTags.some((dt) => dt.toLowerCase() === t.toLowerCase())
          );
        }
        return p.tags?.some(
          (t) => t.toLowerCase() === listingTagFilter.toLowerCase()
        );
      })
      .sort((a, b) => {
        if (listingSort === 'upvotes') return b.upvotes - a.upvotes;
        if (listingSort === 'az') return a.title.localeCompare(b.title);
        // Sort by launchDate for 'newest' to show recently launched products first
        const aLaunch = a.launchDate
          ? toDateString(a.launchDate)
          : '0000-00-00';
        const bLaunch = b.launchDate
          ? toDateString(b.launchDate)
          : '0000-00-00';
        return bLaunch.localeCompare(aLaunch);
      });
  }, [
    allProducts,
    listingFilter,
    listingCategoryFilter,
    listingTagFilter,
    listingSort,
    settings?.categories,
    settings?.tags,
  ]);

  const displayedLaunchedProducts = launchedProducts.slice(
    0,
    listingDisplayCount
  );
  const hasMoreListings = listingDisplayCount < launchedProducts.length;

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
          setCurrentPostInstaller(data.currentPostInstaller);
        }
      } catch (err) {
      } finally {
        setLoading(false);
      }
    };

    void fetchSettings();
  }, [canManage, navigate]);

  useEffect(() => {
    if (activeTab === 'reviews' && canManage) {
      void fetchReviews();
    } else if (
      (activeTab === 'launch-queue' || activeTab === 'manage-listings') &&
      canManage
    ) {
      void fetchModProducts();
    }
  }, [activeTab, canManage]);

  const { subscribeToProductUpdates, notifyProductUpdated } = useModal();
  useEffect(() => {
    const unsubscribe = subscribeToProductUpdates(() => {
      if (activeTab === 'reviews') {
        void fetchReviews();
      } else if (
        activeTab === 'launch-queue' ||
        activeTab === 'manage-listings'
      ) {
        void fetchModProducts();
      }
    });
    return unsubscribe;
  }, [subscribeToProductUpdates, activeTab]);

  const fetchReviews = async () => {
    setLoadingReviews(true);
    try {
      const res = await fetch('/api/mod/reviews');
      if (res.ok) {
        const data = await res.json();
        setReviewProducts(data);
      }
    } catch (err) {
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
    } finally {
      setLoadingProducts(false);
    }
  };

  // Callback to refresh local settings AND products when categories/tags change
  const handleSettingsChange = async () => {
    try {
      // Refresh global AppContext, local settings, and products
      await Promise.all([
        refetchSettings(),
        fetchModProducts(),
        (async () => {
          const res = await fetch('/api/settings');
          if (res.ok) {
            const data = await res.json();
            setSettings(data);
            setEditedCategories(data.categories || []);
            setEditedTags(data.tags || []);
          }
        })(),
      ]);
    } catch (err) {
      console.error('Failed to sync settings:', err);
    }
  };

  const handleDeleteProduct = async (product: ProductData) => {
    setDeleteConfirmProduct(product);
  };

  const confirmDeleteProduct = async () => {
    if (!deleteConfirmProduct) return;
    setDeleting(true);

    try {
      const res = await fetch(`/api/products/${deleteConfirmProduct.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setAllProducts((prev) =>
          prev.filter((p) => p.id !== deleteConfirmProduct.id)
        );
        removeFromContext(deleteConfirmProduct.id);
        notifyProductUpdated();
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

  const openRescheduleModal = (product: ProductData) => {
    setSelectedProductForReschedule(product);
    setShowRescheduleModal(true);
    setRescheduleDate(null);
    setRescheduleError(null);
  };

  const handleReschedule = async () => {
    if (!selectedProductForReschedule || !rescheduleDate) return;

    setIsRescheduling(true);
    setRescheduleError(null);

    try {
      const dateStr = localDateToUTCString(rescheduleDate);

      const res = await fetch(
        `/api/products/${selectedProductForReschedule.id}/reschedule`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ launchDate: dateStr }),
        }
      );

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to reschedule');
      }

      const updated = await res.json();
      setAllProducts((prev) =>
        prev.map((p) =>
          p.id === selectedProductForReschedule.id ? updated : p
        )
      );
      updateProductData(updated);
      setShowRescheduleModal(false);
      setSelectedProductForReschedule(null);
      setRescheduleDate(null);
      notifyProductUpdated();
      showToast('Launch Rescheduled', 'success');
    } catch (err) {
      setRescheduleError(
        err instanceof Error ? err.message : 'Failed to reschedule'
      );
    } finally {
      setIsRescheduling(false);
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

  const handleRemoveItem = (
    type: 'rules' | 'categories' | 'tags',
    index: number
  ) => {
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
        await fetch(`/api/mod/products/${productId}/dismiss-reports`, {
          method: 'POST',
        });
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

      if (status === 'removed') {
        setReviewProducts((prev) => prev.filter((p) => p.id !== productId));
        removeFromContext(productId);
      } else {
        void fetchReviews();
      }
      notifyProductUpdated();
      showToast(
        status === 'removed'
          ? 'Item Removed'
          : status === 'action_required'
            ? 'Changes Requested'
            : 'Product Approved',
        'success'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status');
    }
  };

  const handleReviewItemDelete = (product: ProductData, reason?: string) => {
    setReviewDeleteConfirmProduct(reason ? { product, reason } : { product });
  };

  const confirmReviewItemDelete = async () => {
    if (!reviewDeleteConfirmProduct) return;
    setDeletingReviewItem(true);

    const { product } = reviewDeleteConfirmProduct;

    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: 'DELETE',
      });

      if (!res.ok) {
        throw new Error('Failed to delete');
      }

      setReviewProducts((prev) => prev.filter((p) => p.id !== product.id));
      setAllProducts((prev) => prev.filter((p) => p.id !== product.id));
      removeFromContext(product.id);
      notifyProductUpdated();
      showToast('Item Deleted', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete product');
    } finally {
      setDeletingReviewItem(false);
      setReviewDeleteConfirmProduct(null);
    }
  };

  const handleDeleteReport = async (productId: string, reportId: string) => {
    try {
      const res = await fetch(
        `/api/mod/products/${productId}/reports/${reportId}`,
        {
          method: 'DELETE',
        }
      );

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to delete report');
      }

      setReviewProducts((prev) =>
        prev
          .map((p) =>
            p.id === productId
              ? {
                ...p,
                reports: (p.reports ?? []).filter((r) => r.id !== reportId),
              }
              : p
          )
          .filter((p) => (p.reports?.length ?? 0) > 0)
      );
      showToast('Report Deleted', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete report');
    }
  };

  const openMessageModal = (product: ProductData) => {
    setSelectedProductForMessage(product);
    setMessageSubject(
      `Message regarding "${product.title}" in r/${product.subredditName}`
    );
    setMessageBody('');
    setShowMessageModal(true);
  };

  const handleSendMessage = async () => {
    if (!selectedProductForMessage || !messageBody.trim()) return;

    setSendingMessage(true);
    try {
      const res = await fetch(
        `/api/mod/products/${selectedProductForMessage.id}/message`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subject: messageSubject,
            message: messageBody,
          }),
        }
      );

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
        <p className="text-text-secondary">
          You don't have permission to access this page.
        </p>
        <button
          onClick={() => navigate('/')}
          className="px-4 py-2 bg-accent text-white rounded-lg cursor-pointer hover:bg-accent-hover"
        >
          Go Home
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen py-3 overflow-x-hidden">
      <div className="max-w-4xl mx-auto w-full px-3 sm:px-6">
        <h1 className="text-lg font-bold mb-2">Moderation Settings</h1>

        {error && (
          <div className="mb-4 p-3 bg-error/10 text-error rounded-lg text-sm">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-4 p-3 bg-success/10 text-success rounded-lg text-sm">
            {success}
          </div>
        )}
      </div>

      <div className="relative border-b border-border-secondary mb-3">
        <div className="max-w-4xl mx-auto px-3 sm:px-6">
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                const container = tabsContainerRef.current;
                if (container) {
                  container.scrollBy({ left: -100, behavior: 'smooth' });
                }
              }}
              className="sm:hidden rounded-full transition-colors flex-shrink-0 hover:bg-bg-hover cursor-pointer text-text-primary"
            >
              <FaChevronLeft className="w-3 h-3 text-text-primary/20" />
            </button>

            <div
              ref={tabsContainerRef}
              className="flex-1 overflow-x-auto scrollbar-hide"
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            >
              <div className="flex items-center gap-4">
                {tabs
                  .filter((tab) => !tab.modOnly || isMod)
                  .map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`py-2 text-sm font-medium cursor-pointer transition-colors whitespace-nowrap border-b-[4px] -mb-px ${activeTab === tab.id
                        ? 'border-text-primary text-text-primary'
                        : 'border-transparent text-text-secondary hover:text-text-primary'
                        }`}
                    >
                      {tab.label}
                    </button>
                  ))}
              </div>
            </div>

            <button
              onClick={() => {
                const container = tabsContainerRef.current;
                if (container) {
                  container.scrollBy({ left: 100, behavior: 'smooth' });
                }
              }}
              className="sm:hidden rounded-full transition-colors flex-shrink-0 hover:bg-bg-hover cursor-pointer text-text-primary"
            >
              <FaChevronRight className="w-3 h-3 text-text-primary/20" />
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto w-full px-3 sm:px-6">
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
            onSettingsChange={handleSettingsChange}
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
            onSettingsChange={handleSettingsChange}
          />
        )}

        {activeTab === 'admins' && isMod && (
          <AdminsTab
            admins={settings?.admins ?? []}
            currentPostInstaller={currentPostInstaller}
            subredditName={data?.subredditName ?? ''}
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
              <div className="flex flex-col gap-1">
                <h2 className="text-lg font-semibold">Reported Items</h2>
                <p className="text-sm text-text-tertiary">
                  Manage items flagged by users. You can review reports, reach
                  out to the owner, remove items, or ignore reports.
                </p>
              </div>
              <button
                onClick={fetchReviews}
                disabled={loadingReviews}
                className="p-2 hover:bg-bg-hover rounded-lg cursor-pointer"
              >
                <HiRefresh
                  className={`w-5 h-5 ${loadingReviews ? 'animate-spin' : ''}`}
                />
              </button>
            </div>

            {loadingReviews ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin w-6 h-6 border-2 border-accent border-t-transparent rounded-full" />
              </div>
            ) : sortedReviewProducts.filter((p) => (p.reports?.length ?? 0) > 0)
              .length === 0 ? (
              <p className="text-sm text-text-tertiary text-center py-8">
                No reported items
              </p>
            ) : (
              <div className="flex flex-col gap-4">
                {sortedReviewProducts
                  .filter((product) => (product.reports?.length ?? 0) > 0)
                  .map((product) => {
                    const reportsList = product.reports ?? [];

                    return (
                      <div
                        key={product.id}
                        className="border border-border-secondary rounded-xl overflow-hidden"
                      >
                        <ModProductCard
                          product={product}
                          noBorder
                          actions={
                            <>
                              <ActionButton
                                onClick={() => openMessageModal(product)}
                                title="Message owner"
                                icon={<IoMailOutline className="w-4 h-4" />}
                              />
                              <ActionButton
                                onClick={() => openSubmitModal(product.id)}
                                title="Edit"
                                icon={
                                  <Icon
                                    name="edit"
                                    variant="outline"
                                    className="w-4 h-4"
                                  />
                                }
                              />
                              <ActionButton
                                onClick={() => handleReviewItemDelete(product)}
                                title="Remove Item"
                                icon={
                                  <Icon
                                    name="delete"
                                    variant="outline"
                                    className="w-4 h-4"
                                  />
                                }
                                variant="danger"
                              />
                            </>
                          }
                          bottomRightContent={
                            <ReportsBadge count={reportsList.length} />
                          }
                        />

                        <div className="border-t border-border-secondary bg-bg-primary">
                          {reportsList.map((report, index) => (
                            <div
                              key={report.id}
                              className={`p-3 ${index !== reportsList.length - 1 ? 'border-b border-border-secondary' : ''}`}
                            >
                              <div className="flex items-center gap-2 mb-1">
                                <span className="flex items-center gap-1.5 text-sm font-medium text-error">
                                  <Icon
                                    name="report"
                                    variant="fill"
                                    className="w-4 h-4"
                                  />
                                  {report.reason}
                                </span>
                              </div>
                              {report.notes && (
                                <p className="text-sm text-text-secondary mb-1.5">
                                  {report.notes}
                                </p>
                              )}
                              <p className="text-xs text-text-muted mb-2">
                                Reported by{' '}
                                <button
                                  onClick={() =>
                                    navigate(`/account/${report.reporterName}`)
                                  }
                                  className="text-text-tertiary hover:text-accent hover:underline cursor-pointer"
                                >
                                  u/{report.reporterName}
                                </button>{' '}
                                •{' '}
                                {(() => {
                                  const diff =
                                    Date.now() -
                                    new Date(report.createdAt).getTime();
                                  const hours = Math.floor(
                                    diff / (1000 * 60 * 60)
                                  );
                                  const days = Math.floor(hours / 24);
                                  if (days > 0) return `${days}d ago`;
                                  if (hours > 0) return `${hours}h ago`;
                                  return 'Just now';
                                })()}
                              </p>

                              <div className="flex items-center gap-3 text-xs">
                                <button
                                  onClick={() => openMessageModal(product)}
                                  className="text-text-tertiary hover:text-accent cursor-pointer"
                                >
                                  Message Owner
                                </button>
                                <button
                                  onClick={() =>
                                    handleReviewItemDelete(
                                      product,
                                      report.reason
                                    )
                                  }
                                  className="text-error hover:text-error/80 cursor-pointer"
                                >
                                  Remove Item
                                </button>
                                <button
                                  onClick={() =>
                                    handleDeleteReport(product.id, report.id)
                                  }
                                  className="text-text-tertiary hover:text-accent cursor-pointer"
                                >
                                  Ignore Report
                                </button>
                              </div>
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
                  <IoClose className="w-6 h-6 text-text-primary" />
                </button>
              </div>

              <div className="p-4">
                <p className="text-text-secondary mb-4">
                  Explain what changes are required for{' '}
                  <strong>{selectedProductForChanges.title}</strong>. The
                  product will be hidden until updated.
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
                    className="flex-1 px-4 py-2 bg-accent text-white rounded-lg hover:bg-accent-hover cursor-pointer font-medium disabled:opacity-50"
                  >
                    Request Changes
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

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
                  <IoClose className="w-6 h-6 text-text-primary" />
                </button>
              </div>

              <div className="p-4 flex flex-col gap-4">
                <p className="text-sm text-text-secondary">
                  Send a private message to{' '}
                  <strong>u/{selectedProductForMessage.authorName}</strong>{' '}
                  regarding <strong>{selectedProductForMessage.title}</strong>.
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
                    className="flex-1 px-4 py-2 bg-accent text-white rounded-lg hover:bg-accent-hover cursor-pointer font-medium disabled:opacity-50"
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
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex flex-col gap-1">
                <h2 className="text-lg font-semibold">Launch Queue</h2>
              </div>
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
                    value={queueFilter}
                    onChange={(e) => setQueueFilter(e.target.value)}
                    className="w-full sm:w-32 pl-9 pr-3 py-1.5 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent bg-bg-primary text-sm"
                  />
                </div>
                <div className="relative flex-1 sm:flex-none">
                  <select
                    value={queueSort}
                    onChange={(e) =>
                      setQueueSort(
                        e.target.value as 'recently_added' | 'launch_date'
                      )
                    }
                    className="w-full sm:w-auto pl-3 pr-8 py-1.5 text-sm border border-border-primary rounded-lg focus:outline-none cursor-pointer bg-bg-primary appearance-none"
                  >
                    <option value="launch_date">Launch date</option>
                    <option value="recently_added">Recently Added</option>
                  </select>
                  <HiChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
                </div>
                <button
                  onClick={handleSettingsChange}
                  disabled={loadingProducts}
                  className="p-1.5 hover:bg-bg-hover rounded-lg cursor-pointer"
                >
                  <HiRefresh
                    className={`w-5 h-5 ${loadingProducts ? 'animate-spin' : ''}`}
                  />
                </button>
              </div>
            </div>

            {loadingProducts ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin w-6 h-6 border-2 border-accent border-t-transparent rounded-full" />
              </div>
            ) : scheduledProducts.length === 0 ? (
              <p className="text-sm text-text-tertiary text-center py-8">
                No scheduled launches
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {scheduledProducts.map((product) => (
                  <ModProductCard
                    key={product.id}
                    product={product}
                    actions={
                      <>
                        <ActionButton
                          onClick={() => openMessageModal(product)}
                          title="Message owner"
                          icon={<IoMailOutline className="w-4 h-4" />}
                        />
                        <ActionButton
                          onClick={() => openSubmitModal(product.id)}
                          title="Edit"
                          icon={
                            <Icon
                              name="edit"
                              variant="outline"
                              className="w-4 h-4"
                            />
                          }
                        />
                        <ActionButton
                          onClick={() => openRescheduleModal(product)}
                          title="Reschedule"
                          icon={<FiCalendar className="w-4 h-4" />}
                        />
                        <ActionButton
                          onClick={() => handleDeleteProduct(product)}
                          title="Delete"
                          icon={
                            <Icon
                              name="delete"
                              variant="outline"
                              className="w-4 h-4"
                            />
                          }
                          variant="danger"
                        />
                      </>
                    }
                    bottomRightContent={
                      <span className="inline-block px-2.5 py-0.5 bg-orange-100 text-orange-600 text-xs font-medium rounded-full">
                        Scheduled
                      </span>
                    }
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'manage-listings' && (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex flex-col gap-1">
                <h2 className="text-lg font-semibold">Manage Listings</h2>
              </div>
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
                  onClick={handleSettingsChange}
                  disabled={loadingProducts}
                  className="p-1.5 hover:bg-bg-hover rounded-lg cursor-pointer flex-shrink-0"
                >
                  <HiRefresh
                    className={`w-5 h-5 ${loadingProducts ? 'animate-spin' : ''}`}
                  />
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              <div className="flex items-center gap-2 px-3 py-2 border border-border-primary rounded-lg bg-bg-primary w-full relative flex-1">
                <Icon
                  name="view-grid"
                  variant="outline"
                  className="w-4 h-4 text-text-tertiary"
                />
                <select
                  value={listingCategoryFilter}
                  onChange={(e) => setListingCategoryFilter(e.target.value)}
                  className="text-sm focus:outline-none bg-transparent cursor-pointer w-full appearance-none pr-6"
                >
                  <option value="all">All Categories</option>
                  {settings?.categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  <option value="Others">Others</option>
                </select>
                <HiChevronDown className="w-4 h-4 text-text-muted absolute right-2 pointer-events-none" />
              </div>

              <div className="flex items-center gap-2 px-3 py-2 border border-border-primary rounded-lg bg-bg-primary w-full relative flex-1">
                <BsHash className="w-4 h-4 text-text-tertiary" />
                <select
                  value={listingTagFilter}
                  onChange={(e) => setListingTagFilter(e.target.value)}
                  className="text-sm focus:outline-none bg-transparent cursor-pointer w-full appearance-none pr-6"
                >
                  <option value="all">All Tags</option>
                  {settings?.tags.map((tag) => (
                    <option key={tag} value={tag}>
                      {tag}
                    </option>
                  ))}
                  {othersTagCount > 0 && <option value="Others">Others</option>}
                </select>
                <HiChevronDown className="w-4 h-4 text-text-muted absolute right-2 pointer-events-none" />
              </div>

              <div className="flex items-center gap-2 px-3 py-2 border border-border-primary rounded-lg bg-bg-primary w-full relative flex-1">
                <HiSortDescending className="w-4 h-4 text-text-tertiary" />
                <select
                  value={listingSort}
                  onChange={(e) =>
                    setListingSort(
                      e.target.value as 'newest' | 'upvotes' | 'az'
                    )
                  }
                  className="text-sm focus:outline-none bg-transparent cursor-pointer w-full appearance-none pr-6"
                >
                  <option value="upvotes">Upvotes</option>
                  <option value="newest">Launch Date</option>
                  <option value="az">A–Z</option>
                </select>
                <HiChevronDown className="w-4 h-4 text-text-muted absolute right-2 pointer-events-none" />
              </div>
            </div>

            {loadingProducts ? (
              <div className="flex justify-center py-8">
                <div className="animate-spin w-6 h-6 border-2 border-accent border-t-transparent rounded-full" />
              </div>
            ) : launchedProducts.length === 0 ? (
              <p className="text-sm text-text-tertiary text-center py-8">
                No launches found
              </p>
            ) : (
              <>
                <div className="mb-2">
                  <span className="text-xs text-text-tertiary">
                    {Math.min(
                      displayedLaunchedProducts.length,
                      launchedProducts.length
                    )}{' '}
                    result
                    {displayedLaunchedProducts.length === 1 ? '' : 's'}
                  </span>
                </div>
                <div className="flex flex-col gap-3">
                  {displayedLaunchedProducts.map((product) => (
                    <ModProductCard
                      key={product.id}
                      product={product}
                      actions={
                        <>
                          <ActionButton
                            onClick={() => openMessageModal(product)}
                            title="Message owner"
                            icon={<IoMailOutline className="w-4 h-4" />}
                          />
                          <ActionButton
                            onClick={() => openSubmitModal(product.id)}
                            title="Edit"
                            icon={
                              <Icon
                                name="edit"
                                variant="outline"
                                className="w-4 h-4"
                              />
                            }
                          />
                          <ActionButton
                            onClick={() => handleDeleteProduct(product)}
                            title="Delete"
                            icon={
                              <Icon
                                name="delete"
                                variant="outline"
                                className="w-4 h-4"
                              />
                            }
                            variant="danger"
                          />
                        </>
                      }
                    />
                  ))}
                  {hasMoreListings && (
                    <div ref={listingsLoadMoreRef} className="h-20" />
                  )}
                </div>
              </>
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
            Are you sure you want to delete{' '}
            <strong>{deleteConfirmProduct?.title}</strong>? This action cannot
            be undone.
          </>
        }
        confirmText="Delete Item"
        variant="danger"
        loading={deleting}
      />

      <ConfirmDialog
        isOpen={reviewDeleteConfirmProduct !== null}
        onClose={() => setReviewDeleteConfirmProduct(null)}
        onConfirm={confirmReviewItemDelete}
        title="Remove Item"
        message={
          <>
            Are you sure you want to remove{' '}
            <strong>{reviewDeleteConfirmProduct?.product?.title}</strong>?
            {reviewDeleteConfirmProduct?.reason && (
              <>
                {' '}
                This item was reported for:{' '}
                <em>{reviewDeleteConfirmProduct.reason}</em>.
              </>
            )}
          </>
        }
        confirmText="Remove Item"
        variant="danger"
        loading={deletingReviewItem}
      />

      {showRescheduleModal && selectedProductForReschedule && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-bg-elevated rounded-xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-4 border-b border-border-secondary">
              <h3 className="text-lg font-semibold">Reschedule Launch</h3>
              <button
                onClick={() => {
                  setShowRescheduleModal(false);
                  setSelectedProductForReschedule(null);
                  setRescheduleDate(null);
                  setRescheduleError(null);
                }}
                className="p-1 hover:bg-bg-hover rounded-lg cursor-pointer"
              >
                <IoClose className="w-6 h-6 text-text-primary" />
              </button>
            </div>

            <div className="p-4 flex flex-col gap-4">
              <p className="text-sm text-text-secondary">
                Select a new launch date for{' '}
                <strong>{selectedProductForReschedule.title}</strong>
              </p>

              <LaunchDatePicker
                value={rescheduleDate}
                onChange={(date) => setRescheduleDate(date)}
                isWeekly={isWeeklyMode}
                minDate={getTodayUTC()}
                label={isWeeklyMode ? 'Select Week' : 'Select Date'}
              />

              {rescheduleError && (
                <p className="text-sm text-error">{rescheduleError}</p>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => {
                    setShowRescheduleModal(false);
                    setSelectedProductForReschedule(null);
                    setRescheduleDate(null);
                    setRescheduleError(null);
                  }}
                  className="flex-1 px-4 py-2 bg-bg-tertiary text-text-primary rounded-lg hover:bg-bg-hover cursor-pointer font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReschedule}
                  disabled={!rescheduleDate || isRescheduling}
                  className="flex-1 px-4 py-2 bg-accent text-white rounded-lg hover:bg-accent-hover cursor-pointer font-medium disabled:opacity-50"
                >
                  {isRescheduling ? 'Rescheduling...' : 'Reschedule'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
