import { useState, useEffect } from 'react';
import { useNavigate } from '../context/RouterContext';
import { useUser } from '../context/AppContext';
import { ProductData } from '../../../shared/types/api';
import {
  FiArrowUpRight,
  FiEdit2,
  FiTrash2,
  FiCalendar,
  FiExternalLink,
} from 'react-icons/fi';
import { BiUpvote } from 'react-icons/bi';
import { HiX } from 'react-icons/hi';
import { navigateTo } from '@devvit/web/client';

type AccountProps = {
  username: string;
};

type TabType = 'all' | 'launched' | 'scheduled' | 'under_review';

// Week option for rescheduling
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
  startOfWeek.setHours(0, 0, 0, 0); // Normalize time

  for (let i = 0; i < 12; i++) {
    const weekStart = new Date(startOfWeek);
    weekStart.setDate(weekStart.getDate() + i * 7);
    weekStart.setHours(0, 0, 0, 0); // Ensure consistent time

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

    // Use a stable string value (YYYY-MM-DD format) instead of full ISO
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
  const d = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  );
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
};

const generateDaysForWeek = (
  weekStart: Date
): { value: string; label: string }[] => {
  const days: { value: string; label: string }[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 0; i < 7; i++) {
    const day = new Date(weekStart);
    day.setDate(weekStart.getDate() + i);
    day.setHours(0, 0, 0, 0);

    // Skip past days
    if (day < today) continue;

    // Use stable YYYY-MM-DD format for value
    const valueKey = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;

    days.push({
      value: valueKey,
      label: day.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      }),
    });
  }

  return days;
};

export const Account = ({ username }: AccountProps) => {
  const navigate = useNavigate();
  const currentUser = useUser();
  const [products, setProducts] = useState<ProductData[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>('all');

  // Modal states
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<ProductData | null>(
    null
  );
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);

  // Reschedule form
  const [selectedWeek, setSelectedWeek] = useState('');
  const [selectedDay, setSelectedDay] = useState('');
  const weekOptions = generateWeekOptions();
  const selectedWeekData = weekOptions.find((w) => w.value === selectedWeek);
  const daysForWeek = selectedWeekData
    ? generateDaysForWeek(selectedWeekData.startDate)
    : [];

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

  const filteredProducts = products.filter((p) => {
    if (activeTab === 'all') return true;
    if (activeTab === 'launched') return p.status === 'launched';
    if (activeTab === 'scheduled') return p.status === 'scheduled';
    if (activeTab === 'under_review') return p.status === 'under_review' || p.status === 'action_required';
    return true;
  });

  const launchedCount = products.filter((p) => p.status === 'launched').length;
  const scheduledCount = products.filter(
    (p) => p.status === 'scheduled'
  ).length;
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
    if (!selectedProduct || !selectedDay) return;

    setIsRescheduling(true);
    setRescheduleError(null);

    try {
      const res = await fetch(
        `/api/products/${selectedProduct.id}/reschedule`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ launchDate: selectedDay }),
        }
      );

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Failed to reschedule');
      }

      const updated = await res.json();
      setProducts((prev) =>
        prev.map((p) => (p.id === selectedProduct.id ? updated : p))
      );
      setShowRescheduleModal(false);
      setSelectedProduct(null);
      setSelectedWeek('');
      setSelectedDay('');
    } catch (err) {
      setRescheduleError(
        err instanceof Error ? err.message : 'Failed to reschedule'
      );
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
        <p className="text-gray-600">Loading profile...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen px-6 py-8">
      <div className="max-w-4xl mx-auto w-full">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <div className="w-16 h-16 bg-accent/20 rounded-full flex items-center justify-center">
            <span className="text-2xl font-bold text-accent">
              {username.charAt(0).toUpperCase()}
            </span>
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold">u/{username}</h1>
              <button
                onClick={() => navigateTo(`https://reddit.com/u/${username}`)}
                className="p-1.5 hover:bg-gray-100 rounded-lg cursor-pointer"
                title="View Reddit profile"
              >
                <FiExternalLink className="w-4 h-4 text-gray-500" />
              </button>
            </div>
            <p className="text-gray-600 text-sm">
              {launchedCount} launch{launchedCount !== 1 ? 'es' : ''} •{' '}
              {scheduledCount} scheduled • {underReviewCount} under review
            </p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-lg mb-6 w-fit">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-4 py-2 rounded-lg text-sm font-medium cursor-pointer transition-colors ${
              activeTab === 'all'
                ? 'bg-white shadow text-gray-900'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            All ({products.length})
          </button>
          <button
            onClick={() => setActiveTab('launched')}
            className={`px-4 py-2 rounded-lg text-sm font-medium cursor-pointer transition-colors ${
              activeTab === 'launched'
                ? 'bg-white shadow text-gray-900'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Launched ({launchedCount})
          </button>
          <button
            onClick={() => setActiveTab('scheduled')}
            className={`px-4 py-2 rounded-lg text-sm font-medium cursor-pointer transition-colors ${
              activeTab === 'scheduled'
                ? 'bg-white shadow text-gray-900'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Scheduled ({scheduledCount})
          </button>
          <button
            onClick={() => setActiveTab('under_review')}
            className={`px-4 py-2 rounded-lg text-sm font-medium cursor-pointer transition-colors ${
              activeTab === 'under_review'
                ? 'bg-white shadow text-gray-900'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Under Review ({underReviewCount})
          </button>
        </div>

        {/* Products list */}
        {filteredProducts.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <p>No products found</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="flex items-center gap-4 p-4 border border-gray-200 rounded-xl hover:border-gray-300 transition-colors"
              >
                <img
                  src={product.logo}
                  alt={product.title}
                  className="w-14 h-14 rounded-xl object-cover flex-shrink-0"
                />

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => navigate(`/product/${product.id}`)}
                      className="font-semibold text-gray-900 hover:text-accent cursor-pointer truncate"
                    >
                      {product.title}
                    </button>
                    {product.link && (
                      <button
                        onClick={() => navigateTo(product.link)}
                        className="p-1 hover:bg-gray-100 rounded cursor-pointer flex-shrink-0"
                      >
                        <FiArrowUpRight className="w-4 h-4 text-gray-400" />
                      </button>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 truncate">
                    {product.description}
                  </p>
                  {product.status === 'action_required' && product.reviewNotes && (
                    <p className="text-xs text-red-600 mt-1 font-medium">
                      Mod Note: {product.reviewNotes}
                    </p>
                  )}
                  <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
                    <span className="flex items-center gap-1">
                      <BiUpvote className="w-3.5 h-3.5" /> {product.upvotes}
                    </span>
                    <span>
                      {product.status === 'scheduled'
                        ? `Launching ${new Date(product.launchDate).toLocaleDateString()}`
                        : new Date(product.createdAt).toLocaleDateString()}
                    </span>
                    {product.status === 'scheduled' && (
                      <span className="px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full text-xs font-medium">
                        Scheduled
                      </span>
                    )}
                    {product.status === 'under_review' && (
                      <span className="px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded-full text-xs font-medium">
                        Under Review
                      </span>
                    )}
                    {product.status === 'action_required' && (
                      <span className="px-2 py-0.5 bg-red-100 text-red-700 rounded-full text-xs font-medium">
                        Changes Requested
                      </span>
                    )}
                  </div>
                </div>

                {isOwnProfile && (
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => navigate(`/submit/${product.id}`)}
                      className="p-2 hover:bg-gray-100 rounded-lg cursor-pointer text-gray-600 hover:text-accent"
                      title="Edit"
                    >
                      <FiEdit2 className="w-4 h-4" />
                    </button>
                    {product.status === 'scheduled' && (
                      <button
                        onClick={() => openRescheduleModal(product)}
                        className="p-2 hover:bg-gray-100 rounded-lg cursor-pointer text-gray-600 hover:text-accent"
                        title="Reschedule"
                      >
                        <FiCalendar className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={() => openDeleteModal(product)}
                      className="p-2 hover:bg-red-50 rounded-lg cursor-pointer text-gray-600 hover:text-red-600"
                      title="Delete"
                    >
                      <FiTrash2 className="w-4 h-4" />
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
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold">Delete Product</h3>
              <button
                onClick={() => setShowDeleteModal(false)}
                className="p-1 hover:bg-gray-100 rounded-lg cursor-pointer"
              >
                <HiX className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4">
              <p className="text-gray-600 mb-4">
                Are you sure you want to delete{' '}
                <strong>{selectedProduct.title}</strong>? This action cannot be
                undone.
              </p>

              {deleteError && (
                <p className="text-sm text-red-600 mb-4">{deleteError}</p>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => setShowDeleteModal(false)}
                  className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 cursor-pointer font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-full hover:bg-red-700 cursor-pointer font-medium disabled:opacity-50"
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
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold">Reschedule Launch</h3>
              <button
                onClick={() => {
                  setShowRescheduleModal(false);
                  setSelectedWeek('');
                  setSelectedDay('');
                }}
                className="p-1 hover:bg-gray-100 rounded-lg cursor-pointer"
              >
                <HiX className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 flex flex-col gap-4">
              <p className="text-sm text-gray-600">
                Select a new launch date for{' '}
                <strong>{selectedProduct.title}</strong>
              </p>

              <div>
                <label className="block text-sm font-semibold mb-2">
                  Select Week
                </label>
                <select
                  value={selectedWeek}
                  onChange={(e) => {
                    setSelectedWeek(e.target.value);
                    setSelectedDay('');
                  }}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent cursor-pointer"
                >
                  <option value="">Choose a week</option>
                  {weekOptions.map((week) => (
                    <option key={week.value} value={week.value}>
                      {week.label}
                    </option>
                  ))}
                </select>
              </div>

              {selectedWeek && (
                <div>
                  <label className="block text-sm font-semibold mb-2">
                    Select Day
                  </label>
                  <select
                    value={selectedDay}
                    onChange={(e) => setSelectedDay(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent cursor-pointer"
                  >
                    <option value="">Choose a day</option>
                    {daysForWeek.map((day) => (
                      <option key={day.value} value={day.value}>
                        {day.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {rescheduleError && (
                <p className="text-sm text-red-600">{rescheduleError}</p>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => {
                    setShowRescheduleModal(false);
                    setSelectedWeek('');
                    setSelectedDay('');
                  }}
                  className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 cursor-pointer font-medium"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReschedule}
                  disabled={!selectedDay || isRescheduling}
                  className="flex-1 px-4 py-2 bg-accent text-white rounded-full hover:bg-accent/90 cursor-pointer font-medium disabled:opacity-50"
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
