import { useState, useEffect } from 'react';
import { useUser, useLaunchPeriod } from '../context/AppContext';
import { useOpenProductModal, useOpenSubmitModal } from '../context/ModalContext';
import { useShowToast } from '../utils/toast';
import { ProductData } from '../../../shared/types/api';
import { FiExternalLink, FiCalendar } from 'react-icons/fi';
import { HiUser } from 'react-icons/hi';
import { navigateTo } from '@devvit/web/client';
import { Icon } from '../components/Icons';
import { IoClose } from 'react-icons/io5';
import { LaunchDatePicker } from '../components/LaunchDatePicker';

type AccountProps = {
  username: string;
};

export const Account = ({ username }: AccountProps) => {
  const openProductModal = useOpenProductModal();
  const openSubmitModal = useOpenSubmitModal();
  const currentUser = useUser();
  const launchPeriod = useLaunchPeriod();
  const showToast = useShowToast();
  const isWeeklyMode = launchPeriod === 'weekly';
  const [products, setProducts] = useState<ProductData[]>([]);
  const [loading, setLoading] = useState(true);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<ProductData | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState<Date | null>(null);

  const isOwnProfile = currentUser?.username === username;

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res = await fetch(`/api/users/${username}/products`);
        if (res.ok) {
          const data = await res.json();
          setProducts(data);
        }
      } catch (error) {
        console.error('Error fetching products:', error);
      } finally {
        setLoading(false);
      }
    };
    void fetchProducts();
  }, [username]);

  const launchedCount = products.filter((p) => p.status === 'launched').length;
  const scheduledCount = products.filter((p) => p.status === 'scheduled').length;
  const underReviewCount = products.filter(
    (p) => p.status === 'under_review' || p.status === 'action_required'
  ).length;

  const handleDelete = async () => {
    if (!selectedProduct) return;

    setIsDeleting(true);
    setDeleteError(null);

    try {
      const res = await fetch(`/api/products/${selectedProduct.id}`, {
        method: 'DELETE',
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to delete product');
      }

      setProducts((prev) => prev.filter((p) => p.id !== selectedProduct.id));
      setShowDeleteModal(false);
      setSelectedProduct(null);
      showToast('Item Deleted', 'success');
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Failed to delete');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleReschedule = async () => {
    if (!selectedProduct || !rescheduleDate) return;

    setIsRescheduling(true);
    setRescheduleError(null);

    try {
      // Format date as YYYY-MM-DD for API
      const dateStr = `${rescheduleDate.getFullYear()}-${String(rescheduleDate.getMonth() + 1).padStart(2, '0')}-${String(rescheduleDate.getDate()).padStart(2, '0')}`;

      const res = await fetch(`/api/products/${selectedProduct.id}/reschedule`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ launchDate: dateStr }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to reschedule');
      }

      const updated = await res.json();
      setProducts((prev) => prev.map((p) => (p.id === selectedProduct.id ? updated : p)));
      setShowRescheduleModal(false);
      setSelectedProduct(null);
      setRescheduleDate(null);
      showToast('Launch Rescheduled', 'success');
    } catch (err) {
      setRescheduleError(err instanceof Error ? err.message : 'Failed to reschedule');
    } finally {
      setIsRescheduling(false);
    }
  };

  const openRescheduleModal = (product: ProductData) => {
    setSelectedProduct(product);
    setShowRescheduleModal(true);
    setRescheduleDate(null);
    setRescheduleError(null);
  };

  const openDeleteModal = (product: ProductData) => {
    setSelectedProduct(product);
    setShowDeleteModal(true);
    setDeleteError(null);
  };

  if (loading) {
    return (
      <div className="flex flex-col min-h-screen px-4 sm:px-6 py-6 sm:py-8">
        <div className="max-w-4xl mx-auto w-full">
          {/* Header Skeleton */}
          <div className="flex items-center gap-3 sm:gap-4 mb-4 sm:mb-6">
            <div className="w-12 h-12 sm:w-16 sm:h-16 bg-bg-tertiary rounded-full animate-pulse" />
            <div className="flex-1">
              <div className="h-6 w-32 bg-bg-tertiary rounded animate-pulse mb-2" />
              <div className="h-4 w-48 bg-bg-tertiary rounded animate-pulse" />
            </div>
          </div>

          {/* Product Cards Skeleton */}
          <div className="flex flex-col gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="border border-border-secondary rounded-xl p-3 sm:p-4">
                <div className="flex items-start gap-3">
                  {/* Logo skeleton */}
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-bg-tertiary animate-pulse flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    {/* Title skeleton */}
                    <div className="h-5 w-3/4 bg-bg-tertiary rounded animate-pulse mb-2" />
                    {/* Description skeleton */}
                    <div className="h-4 w-full bg-bg-tertiary rounded animate-pulse mb-2" />
                    {/* Tags skeleton */}
                    <div className="flex items-center gap-2 mb-2">
                      <div className="h-3 w-16 bg-bg-tertiary rounded animate-pulse" />
                      <div className="h-3 w-12 bg-bg-tertiary rounded animate-pulse" />
                    </div>
                    {/* Stats skeleton */}
                    <div className="flex items-center gap-3">
                      <div className="h-3 w-10 bg-bg-tertiary rounded animate-pulse" />
                      <div className="h-3 w-20 bg-bg-tertiary rounded animate-pulse" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen px-4 sm:px-6 py-6 sm:py-8">
      <div className="max-w-4xl mx-auto w-full">
        {/* Header */}
        <div className="flex items-center gap-3 sm:gap-4 mb-4 sm:mb-6">
          <div className="w-12 h-12 sm:w-16 sm:h-16 bg-accent/20 rounded-full flex items-center justify-center flex-shrink-0">
            <span className="text-xl sm:text-2xl font-bold text-accent">
              {username.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-2xl font-bold truncate">u/{username}</h1>
              <button
                onClick={() => navigateTo(`https://reddit.com/u/${username}`)}
                className="p-1 sm:p-1.5 hover:bg-bg-hover rounded-lg cursor-pointer flex-shrink-0"
                title="View Reddit profile"
              >
                <FiExternalLink className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-text-tertiary" />
              </button>
            </div>
            <p className="text-text-secondary text-xs sm:text-sm">
              {launchedCount} launch{launchedCount !== 1 ? 'es' : ''} • {scheduledCount} scheduled •{' '}
              {underReviewCount} under review
            </p>
          </div>
        </div>

        {/* Products list */}
        {products.length === 0 ? (
          <div className="text-center py-10 sm:py-12 text-text-tertiary text-sm sm:text-base">
            <p>No launches found</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {products.map((product) => (
              <div key={product.id} className="border border-border-secondary rounded-xl p-2">
                <div className="flex flex-col">
                  {/* Top Section: Logo, Content, Actions */}
                  <div className="flex items-start gap-4">
                    <img
                      src={product.logo}
                      alt={product.title}
                      className="w-18 h-18 rounded-lg object-cover flex-shrink-0 bg-bg-tertiary"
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
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                void navigateTo(product.link!);
                              }}
                              className="text-text-tertiary hover:text-accent flex-shrink-0 cursor-pointer"
                              title="Visit Launch"
                            >
                              <FiExternalLink className="w-4 h-4" />
                            </button>
                          )}
                        </div>

                        {/* Actions Top Right */}
                        {isOwnProfile && (
                          <div className="flex items-center gap-1 flex-shrink-0 -mr-1 -mt-1">
                            <button
                              onClick={() => openSubmitModal(product.id)}
                              className="p-1.5 hover:bg-bg-hover rounded-lg cursor-pointer text-text-tertiary hover:text-accent transition-colors"
                              title="Edit"
                            >
                              <Icon name="edit" variant="outline" className="w-4 h-4" />
                            </button>
                            {product.status === 'scheduled' && (
                              <button
                                onClick={() => openRescheduleModal(product)}
                                className="p-1.5 hover:bg-bg-hover rounded-lg cursor-pointer text-text-tertiary hover:text-accent transition-colors"
                                title="Reschedule"
                              >
                                <FiCalendar className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              onClick={() => openDeleteModal(product)}
                              className="p-1.5 hover:bg-error/10 rounded-lg cursor-pointer text-text-tertiary hover:text-error transition-colors"
                              title="Delete"
                            >
                              <Icon name="delete" variant="outline" className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>

                      <p className="text-sm text-text-secondary truncate mt-0.5">
                        {product.description}
                      </p>

                      {/* Category + Tags */}
                      <div className="flex flex-wrap items-center gap-2 mt-1.5">
                        {product.genre && (
                          <span className="flex items-center gap-1 text-xs text-text-tertiary">
                            <Icon name="view-grid" variant="outline" className="w-3 h-3" />
                            {product.genre}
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

                  {/* Stats Row - Bottom */}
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

                    <div className="flex items-center gap-3">
                      {product.status === 'scheduled' && (
                        <span className="inline-block px-2.5 py-0.5 bg-orange-100 text-orange-600 text-xs font-medium rounded-full">
                          Scheduled
                        </span>
                      )}
                      {product.status === 'action_required' && product.reviewNotes && (
                        <span className="text-error font-medium">
                          Mod Note: {product.reviewNotes}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete Modal */}
      {showDeleteModal && selectedProduct && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-bg-elevated rounded-xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-4 border-b border-border-secondary">
              <h3 className="text-lg font-semibold">Delete Item</h3>
              <button
                onClick={() => setShowDeleteModal(false)}
                className="p-1 hover:bg-bg-hover rounded-lg cursor-pointer"
              >
                <IoClose className="w-6 h-6 text-text-primary" />
              </button>
            </div>

            <div className="p-4">
              <p className="text-text-secondary mb-4">
                Are you sure you want to delete <strong>{selectedProduct.title}</strong>? This
                action cannot be undone.
              </p>

              {deleteError && <p className="text-sm text-error mb-4">{deleteError}</p>}

              <div className="flex gap-3">
                <button
                  onClick={() => setShowDeleteModal(false)}
                  className="flex-1 px-4 py-2 bg-bg-tertiary text-text-primary rounded-lg hover:bg-bg-hover cursor-pointer font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="flex-1 px-4 py-2 bg-error text-white rounded-full hover:bg-error/80 cursor-pointer font-medium disabled:opacity-50"
                >
                  {isDeleting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reschedule Modal */}
      {showRescheduleModal && selectedProduct && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-bg-elevated rounded-xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-4 border-b border-border-secondary">
              <h3 className="text-lg font-semibold">Reschedule Launch</h3>
              <button
                onClick={() => {
                  setShowRescheduleModal(false);
                  setRescheduleDate(null);
                }}
                className="p-1 hover:bg-bg-hover rounded-lg cursor-pointer"
              >
                <IoClose className="w-6 h-6 text-text-primary" />
              </button>
            </div>

            <div className="p-4 flex flex-col gap-4">
              <p className="text-sm text-text-secondary">
                Select a new launch date for <strong>{selectedProduct.title}</strong>
              </p>

              <LaunchDatePicker
                value={rescheduleDate}
                onChange={(date) => setRescheduleDate(date)}
                isWeekly={isWeeklyMode}
                minDate={new Date()}
                label={isWeeklyMode ? 'Select Week' : 'Select Date'}
              />

              {rescheduleError && <p className="text-sm text-error">{rescheduleError}</p>}

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => {
                    setShowRescheduleModal(false);
                    setRescheduleDate(null);
                  }}
                  className="flex-1 px-4 py-2 bg-bg-tertiary text-text-primary rounded-lg hover:bg-bg-hover cursor-pointer font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReschedule}
                  disabled={!rescheduleDate || isRescheduling}
                  className="flex-1 px-4 py-2 bg-accent text-white rounded-full hover:bg-accent-hover cursor-pointer font-medium disabled:opacity-50"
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
