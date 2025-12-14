import { useState, useEffect } from 'react';
import { useUser, useLaunchPeriod } from '../context/AppContext';
import { useOpenProductModal, useOpenSubmitModal } from '../context/ModalContext';
import { ProductData } from '../../../shared/types/api';
import { FiArrowUpRight, FiCalendar, FiExternalLink } from 'react-icons/fi';
import { navigateTo } from '@devvit/web/client';
import { Icon } from '../components/Icons';

type AccountProps = {
  username: string;
};

type WeekOption = {
  value: string;
  label: string;
  startDate: Date;
  endDate: Date;
};

const generateWeekOptions = (): WeekOption[] => {
  const weeks: WeekOption[] = [];
  const today = new Date();
  const startOfWeek = new Date(today);
  const day = startOfWeek.getDay();
  startOfWeek.setDate(startOfWeek.getDate() - day + (day === 0 ? -6 : 1));
  startOfWeek.setHours(0, 0, 0, 0);

  for (let i = 0; i < 12; i++) {
    const weekStart = new Date(startOfWeek);
    weekStart.setDate(weekStart.getDate() + i * 7);
    weekStart.setHours(0, 0, 0, 0);

    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);
    weekEnd.setHours(23, 59, 59, 999);

    const weekNum = getWeekNumber(weekStart);
    const startMonth = weekStart.toLocaleDateString('en-US', {
      month: 'short',
    });
    const endMonth = weekEnd.toLocaleDateString('en-US', { month: 'short' });

    const dateRange =
      startMonth === endMonth
        ? `${startMonth} ${weekStart.getDate()}-${weekEnd.getDate()}`
        : `${startMonth} ${weekStart.getDate()}-${endMonth} ${weekEnd.getDate()}`;

    const valueKey = `${weekStart.getFullYear()}-${String(weekStart.getMonth() + 1).padStart(2, '0')}-${String(weekStart.getDate()).padStart(2, '0')}`;

    weeks.push({
      value: valueKey,
      label: `Week ${weekNum} (${dateRange})`,
      startDate: weekStart,
      endDate: weekEnd,
    });
  }

  return weeks;
};

const getWeekNumber = (date: Date): number => {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
};

export const Account = ({ username }: AccountProps) => {
  const openProductModal = useOpenProductModal();
  const openSubmitModal = useOpenSubmitModal();
  const currentUser = useUser();
  const launchPeriod = useLaunchPeriod();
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

  const [selectedWeek, setSelectedWeek] = useState('');
  const [selectedDay, setSelectedDay] = useState('');
  const weekOptions = generateWeekOptions();

  // Get today's date in YYYY-MM-DD format for min date on date picker
  const getTodayString = () => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  };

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
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Failed to delete');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleReschedule = async () => {
    const rescheduleDate = isWeeklyMode ? selectedWeek : selectedDay;
    if (!selectedProduct || !rescheduleDate) return;

    setIsRescheduling(true);
    setRescheduleError(null);

    try {
      const res = await fetch(`/api/products/${selectedProduct.id}/reschedule`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ launchDate: rescheduleDate }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to reschedule');
      }

      const updated = await res.json();
      setProducts((prev) => prev.map((p) => (p.id === selectedProduct.id ? updated : p)));
      setShowRescheduleModal(false);
      setSelectedProduct(null);
      setSelectedWeek('');
      setSelectedDay('');
    } catch (err) {
      setRescheduleError(err instanceof Error ? err.message : 'Failed to reschedule');
    } finally {
      setIsRescheduling(false);
    }
  };

  const openRescheduleModal = (product: ProductData) => {
    setSelectedProduct(product);
    setShowRescheduleModal(true);
    setSelectedWeek('');
    setSelectedDay('');
    setRescheduleError(null);
  };

  const openDeleteModal = (product: ProductData) => {
    setSelectedProduct(product);
    setShowDeleteModal(true);
    setDeleteError(null);
  };

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center min-h-screen gap-4">
        <div className="animate-spin w-8 h-8 border-4 border-accent border-t-transparent rounded-full" />
        <p className="text-text-secondary">Loading profile...</p>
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
            <p>No products found</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3 sm:gap-4">
            {products.map((product) => (
              <div
                key={product.id}
                className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-3 sm:p-4 border border-border-secondary rounded-xl hover:border-border-hover transition-colors"
              >
                <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                  <img
                    src={product.logo}
                    alt={product.title}
                    className="w-10 h-10 sm:w-14 sm:h-14 rounded-xl object-cover flex-shrink-0"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openProductModal(product.id)}
                        className="font-semibold text-sm sm:text-base text-text-primary hover:text-accent cursor-pointer truncate"
                      >
                        {product.title}
                      </button>
                      {product.link && (
                        <button
                          onClick={() => navigateTo(product.link)}
                          className="p-1 hover:bg-bg-hover rounded cursor-pointer flex-shrink-0"
                        >
                          <FiArrowUpRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-text-muted" />
                        </button>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-text-secondary truncate">
                      {product.description}
                    </p>
                    {product.status === 'action_required' && product.reviewNotes && (
                      <p className="text-xs text-error mt-1 font-medium">
                        Mod Note: {product.reviewNotes}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-1 text-xs text-text-tertiary">
                      <span className="flex items-center gap-1">
                        <Icon
                          name="upvote"
                          variant="outline"
                          className="w-3 h-3 sm:w-3.5 sm:h-3.5"
                        />{' '}
                        {product.upvotes}
                      </span>
                      <span>
                        {product.status === 'scheduled'
                          ? isWeeklyMode
                            ? `Week ${getWeekNumber(new Date(product.launchDate))}`
                            : `Launching ${new Date(product.launchDate).toLocaleDateString()}`
                          : new Date(product.createdAt).toLocaleDateString()}
                      </span>
                      {product.status === 'scheduled' && (
                        <span className="px-1.5 sm:px-2 py-0.5 bg-warning/20 text-warning rounded-full text-xs font-medium">
                          Scheduled
                        </span>
                      )}
                      {product.status === 'under_review' && (
                        <span className="px-1.5 sm:px-2 py-0.5 bg-warning/20 text-warning rounded-full text-xs font-medium">
                          Under Review
                        </span>
                      )}
                      {product.status === 'action_required' && (
                        <span className="px-1.5 sm:px-2 py-0.5 bg-error/20 text-error rounded-full text-xs font-medium">
                          Changes Requested
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {isOwnProfile && (
                  <div className="flex items-center gap-2 flex-shrink-0 self-end sm:self-auto">
                    <button
                      onClick={() => openSubmitModal(product.id)}
                      className="p-1.5 sm:p-2 hover:bg-bg-hover rounded-lg cursor-pointer text-text-secondary hover:text-accent"
                      title="Edit"
                    >
                      <Icon name="edit" variant="outline" className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </button>
                    {product.status === 'scheduled' && (
                      <button
                        onClick={() => openRescheduleModal(product)}
                        className="p-1.5 sm:p-2 hover:bg-bg-hover rounded-lg cursor-pointer text-text-secondary hover:text-accent"
                        title="Reschedule"
                      >
                        <FiCalendar className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      </button>
                    )}
                    <button
                      onClick={() => openDeleteModal(product)}
                      className="p-1.5 sm:p-2 hover:bg-error/10 rounded-lg cursor-pointer text-text-secondary hover:text-error"
                      title="Delete"
                    >
                      <Icon name="delete" variant="outline" className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </button>
                  </div>
                )}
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
              <h3 className="text-lg font-semibold">Delete Product</h3>
              <button
                onClick={() => setShowDeleteModal(false)}
                className="p-1 hover:bg-bg-hover rounded-lg cursor-pointer"
              >
                <Icon name="clear" variant="fill" className="w-5 h-5" />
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
                  setSelectedWeek('');
                  setSelectedDay('');
                }}
                className="p-1 hover:bg-bg-hover rounded-lg cursor-pointer"
              >
                <Icon name="clear" variant="fill" className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 flex flex-col gap-4">
              <p className="text-sm text-text-secondary">
                Select a new launch date for <strong>{selectedProduct.title}</strong>
              </p>

              {isWeeklyMode ? (
                /* Weekly mode: show week selection only */
                <div>
                  <label className="block text-sm font-semibold mb-2">Select Week</label>
                  <select
                    value={selectedWeek}
                    onChange={(e) => setSelectedWeek(e.target.value)}
                    className="w-full px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent cursor-pointer bg-bg-primary"
                  >
                    <option value="">Choose a week</option>
                    {weekOptions.map((week) => (
                      <option key={week.value} value={week.value}>
                        {week.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                /* Daily mode: show native date picker */
                <div>
                  <label className="block text-sm font-semibold mb-2">Select Date</label>
                  <input
                    type="date"
                    value={selectedDay}
                    onChange={(e) => setSelectedDay(e.target.value)}
                    min={getTodayString()}
                    className="w-full px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent cursor-pointer bg-bg-primary"
                  />
                </div>
              )}

              {rescheduleError && <p className="text-sm text-error">{rescheduleError}</p>}

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => {
                    setShowRescheduleModal(false);
                    setSelectedWeek('');
                    setSelectedDay('');
                  }}
                  className="flex-1 px-4 py-2 bg-bg-tertiary text-text-primary rounded-lg hover:bg-bg-hover cursor-pointer font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReschedule}
                  disabled={!(isWeeklyMode ? selectedWeek : selectedDay) || isRescheduling}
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
