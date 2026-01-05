import { useState, useEffect, useCallback } from 'react';
import { useProduct, useProducts } from '../context/ProductContext';
import { useUser, useCategories } from '../context/AppContext';
import { useNavigate } from '../context/RouterContext';
import { Product as ProductClass } from '../../../shared/types/Product';
import {
  ProductData,
  REPORT_REASONS,
  ReportReason,
} from '../../../shared/types/api';
import { navigateTo } from '@devvit/web/client';
import { FiArrowUpRight, FiTriangle } from 'react-icons/fi';
import { HiUser } from 'react-icons/hi';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import { BsFillTriangleFill } from 'react-icons/bs';
import { IoClose } from 'react-icons/io5';
import { Icon } from '../components/Icons';

type ProductProps = {
  id: string;
};

export const Product = ({ id }: ProductProps) => {
  const productFromContext = useProduct(id);
  const { updateProduct } = useProducts();
  const user = useUser();
  const navigate = useNavigate();
  const { all: allCategories } = useCategories();
  const [product, setProduct] = useState<ProductClass | null>(
    productFromContext
  );
  const [loading, setLoading] = useState(!productFromContext);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason | ''>('');
  const [reportNotes, setReportNotes] = useState('');
  const [isReporting, setIsReporting] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportSuccess, setReportSuccess] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const isUpvoted = user && product ? product.hasUpvoted(user.userId) : false;

  const handleProductUpdate = useCallback(
    (updatedProduct: ProductClass) => {
      updateProduct(updatedProduct);
      setProduct(updatedProduct);
    },
    [updateProduct]
  );

  useEffect(() => {
    if (!productFromContext && !product) {
      const fetchProduct = async () => {
        try {
          const res = await fetch(`/api/products/${id}`);
          if (res.ok) {
            const data: ProductData = await res.json();
            const productInstance = new ProductClass(data, handleProductUpdate);
            setProduct(productInstance);
          }
        } catch (error) {
        } finally {
          setLoading(false);
        }
      };
      void fetchProduct();
    } else if (productFromContext && !product) {
      // Create a new instance with combined update handler
      const productInstance = new ProductClass(
        productFromContext.toJSON(),
        handleProductUpdate
      );
      setProduct(productInstance);
      setLoading(false);
    }
  }, [id, productFromContext, product, handleProductUpdate]);

  const handleUpvote = () => {
    if (!user || !product) return;
    void product.toggleUpvote(user.userId);
  };

  const handleReport = async () => {
    if (!user || !product || !reportReason) return;

    setIsReporting(true);
    setReportError(null);

    try {
      const response = await fetch(`/api/products/${product.id}/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: reportReason, notes: reportNotes }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.message || 'Failed to submit report');
      }

      setReportSuccess(true);
      setTimeout(() => {
        setShowReportModal(false);
        setReportSuccess(false);
        setReportReason('');
        setReportNotes('');
      }, 2000);
    } catch (err) {
      setReportError(
        err instanceof Error ? err.message : 'Failed to submit report'
      );
    } finally {
      setIsReporting(false);
    }
  };

  if (loading || !product) {
    return (
      <div className="flex flex-col animate-slide-up min-h-screen">
        {/* Main Content Skeleton */}
        <div className="px-4 sm:px-6 pt-4 pb-2">
          <div className="max-w-2xl mx-auto flex flex-col items-center text-center gap-2">
            {/* Logo skeleton */}
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-bg-tertiary animate-pulse" />

            {/* Title skeleton */}
            <div className="h-6 w-48 bg-bg-tertiary rounded animate-pulse" />

            {/* Description skeleton */}
            <div className="flex flex-col items-center gap-2 w-full max-w-lg">
              <div className="h-4 w-full bg-bg-tertiary rounded animate-pulse" />
              <div className="h-4 w-3/4 bg-bg-tertiary rounded animate-pulse" />
            </div>

            {/* Tags skeleton */}
            <div className="flex items-center gap-2">
              <div className="h-4 w-16 bg-bg-tertiary rounded animate-pulse" />
              <div className="h-4 w-12 bg-bg-tertiary rounded animate-pulse" />
              <div className="h-4 w-14 bg-bg-tertiary rounded animate-pulse" />
            </div>

            {/* Buttons skeleton */}
            <div className="flex items-center gap-3 mt-2">
              <div className="h-10 w-24 bg-bg-tertiary rounded-lg animate-pulse" />
              <div className="h-10 w-32 bg-bg-tertiary rounded-lg animate-pulse" />
            </div>
          </div>
        </div>

        {/* Image carousel skeleton */}
        <div className="px-4 sm:px-6 py-2">
          <div className="max-w-4xl mx-auto">
            <div className="w-full aspect-video bg-bg-tertiary rounded-xl animate-pulse" />
          </div>
        </div>

        {/* Content skeleton */}
        <div className="px-4 sm:px-6 py-2">
          <div className="max-w-2xl mx-auto flex flex-col gap-3">
            <div className="h-4 w-full bg-bg-tertiary rounded animate-pulse" />
            <div className="h-4 w-full bg-bg-tertiary rounded animate-pulse" />
            <div className="h-4 w-2/3 bg-bg-tertiary rounded animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  const isKnownCategory =
    product.genre &&
    allCategories.some((c) => c.toLowerCase() === product.genre?.toLowerCase());
  const displayCategory = isKnownCategory
    ? product.genre.split(',')[0]!
    : `Others (${product.genre})`;

  // Show all tags - both known and "other" tags
  const displayTags = product.tags;

  return (
    <div className="flex flex-col animate-slide-up min-h-screen">
      {/* Main Content - Centered Layout */}
      <div className="px-4 sm:px-6 py-3">
        <div className="max-w-2xl mx-auto flex flex-col items-center text-center gap-1.5">
          {/* Logo */}
          <img
            src={product.logo}
            alt={product.title}
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-cover border border-border-secondary"
          />

          {/* Title */}
          <h1 className="text-lg sm:text-xl font-bold text-text-primary">
            {product.title}
          </h1>

          {/* Tagline/Description */}
          <p className="text-text-tertiary text-sm max-w-lg">
            {product.description}
          </p>

          {/* Category and Tags */}
          <div className="flex flex-wrap items-center justify-center gap-2 text-text-muted text-xs">
            <button
              onClick={() => {
                if (isKnownCategory) {
                  navigate(
                    `/explore?category=${encodeURIComponent(product.genre.split(',')[0]!)}`
                  );
                } else {
                  navigate('/explore?category=Others');
                }
              }}
              className="flex items-center gap-1 hover:text-accent cursor-pointer transition-colors"
            >
              <Icon name="view-grid" variant="outline" className="w-3 h-3" />
              {displayCategory}
            </button>

            {displayTags.length > 0 && (
              <>
                {displayTags.map((tag) => (
                  <button
                    key={tag}
                    onClick={() =>
                      navigate(`/explore?tag=${encodeURIComponent(tag)}`)
                    }
                    className="flex items-center gap-0.5 hover:text-accent cursor-pointer transition-colors"
                  >
                    #{tag}
                  </button>
                ))}
              </>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 mt-3">
            {product.link && (
              <button
                onClick={() => navigateTo(product.link)}
                className="flex items-center gap-2 px-5 py-2 border border-border-primary rounded-lg hover:bg-bg-hover cursor-pointer font-medium text-sm transition-colors"
              >
                Visit <FiArrowUpRight className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={handleUpvote}
              disabled={!user}
              className={`flex items-center gap-2 px-5 py-2 border rounded-lg font-medium text-sm transition-all duration-150 active:scale-95 ${isUpvoted
                ? 'bg-accent border-accent text-white hover:bg-accent/90'
                : 'border-border-primary hover:bg-bg-hover'
                } ${!user ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              {isUpvoted ? (
                <BsFillTriangleFill className="w-3.5 h-3.5" />
              ) : (
                <FiTriangle className="w-3.5 h-3.5" />
              )}
              {isUpvoted ? 'Upvoted' : 'Upvote'}
              <span
                className={`w-px h-4 ${isUpvoted ? 'bg-white/30' : 'bg-border-primary'}`}
              />
              {product.upvotes}
            </button>
          </div>
        </div>
      </div>

      {/* Image Carousel */}
      {product.images.length > 0 && (
        <div className="px-4 sm:px-6 py-2">
          <div className="max-w-4xl mx-auto">
            <div className="relative w-full aspect-video bg-bg-tertiary rounded-xl overflow-hidden group">
              <img
                src={product.images[currentImageIndex]}
                alt={`${product.title} - Image ${currentImageIndex + 1}`}
                className="w-full h-full object-cover"
              />

              {/* Navigation Arrows */}
              {product.images.length > 1 && (
                <>
                  <button
                    onClick={() =>
                      setCurrentImageIndex((prev) =>
                        prev === 0 ? product.images.length - 1 : prev - 1
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 bg-bg-elevated/90 hover:bg-bg-elevated rounded-full shadow-lg opacity-100 transition-opacity cursor-pointer"
                    aria-label="Previous"
                  >
                    <FaChevronLeft className="w-4 h-4 text-text-primary" />
                  </button>
                  <button
                    onClick={() =>
                      setCurrentImageIndex((prev) =>
                        prev === product.images.length - 1 ? 0 : prev + 1
                      )
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 bg-bg-elevated/90 hover:bg-bg-elevated rounded-full shadow-lg opacity-100 transition-opacity cursor-pointer"
                    aria-label="Next"
                  >
                    <FaChevronRight className="w-4 h-4 text-text-primary" />
                  </button>
                </>
              )}

              {/* Counter */}
              {product.images.length > 1 && (
                <div className="absolute bottom-3 right-3 px-2.5 py-1 bg-black/50 rounded-full text-white text-xs font-medium">
                  {currentImageIndex + 1} / {product.images.length}
                </div>
              )}
            </div>

            {/* Dots Indicator */}
            {product.images.length > 1 && (
              <div className="flex justify-center gap-1.5 mt-2">
                {product.images.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentImageIndex(index)}
                    className={`w-2 h-2 rounded-full transition-all cursor-pointer ${index === currentImageIndex
                      ? 'bg-accent w-6'
                      : 'bg-bg-tertiary hover:bg-bg-hover'
                      }`}
                    aria-label={`Go to image ${index + 1}`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Readme/Additional Content */}
      {product.readme && (
        <div className="px-4 sm:px-6 py-2">
          <div className="max-w-2xl mx-auto">
            <p className="text-text-secondary text-sm whitespace-pre-wrap">
              {product.readme}
            </p>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="px-4 sm:px-6 pt-2 pb-6">
        <div className="max-w-2xl mx-auto flex flex-row sm:flex-wrap items-start sm:items-center justify-between gap-2 pt-2 border-t border-border-secondary">
          <p className="text-sm text-text-tertiary flex items-center gap-1.5">
            <HiUser className="w-4 h-4" />
            <button
              onClick={() => navigate(`/account/${product.authorName}`)}
              className="font-semibold text-accent hover:underline cursor-pointer"
            >
              u/{product.authorName}
            </button>
          </p>
          <button
            onClick={() => setShowReportModal(true)}
            disabled={!user}
            className="text-xs sm:text-sm text-text-tertiary sm:px-3 sm:py-1 rounded-lg hover:bg-bg-hover flex items-center gap-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Icon name="report" variant="outline" className="w-4 h-4" /> Report
            Issues
          </button>
        </div>
      </div>

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-bg-elevated rounded-xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-3 border-b border-border-secondary">
              <h3 className="text-lg font-semibold">Report Product</h3>
              <button
                onClick={() => {
                  setShowReportModal(false);
                  setReportReason('');
                  setReportNotes('');
                  setReportError(null);
                }}
                className="p-1 hover:bg-bg-hover rounded-lg cursor-pointer"
              >
                <IoClose className="w-6 h-6 text-text-primary" />
              </button>
            </div>

            <div className="p-3 flex flex-col gap-4">
              {reportSuccess ? (
                <div className="text-center py-8">
                  <div className="w-12 h-12 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-3">
                    <svg
                      className="w-6 h-6 text-success"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  </div>
                  <p className="text-text-primary font-medium">
                    Report submitted successfully
                  </p>
                  <p className="text-sm text-text-tertiary mt-1">
                    Thank you for helping keep our community safe.
                  </p>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-sm font-semibold mb-2">
                      Select a reason *
                    </label>
                    <select
                      value={reportReason}
                      onChange={(e) =>
                        setReportReason(e.target.value as ReportReason)
                      }
                      className="w-full px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent cursor-pointer bg-bg-primary"
                    >
                      <option value="">Choose a reason</option>
                      {REPORT_REASONS.map((reason) => (
                        <option key={reason} value={reason}>
                          {reason}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold mb-2">
                      Additional notes
                    </label>
                    <textarea
                      value={reportNotes}
                      onChange={(e) =>
                        setReportNotes(e.target.value.slice(0, 300))
                      }
                      rows={3}
                      maxLength={300}
                      className="w-full px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent bg-bg-primary"
                      placeholder="Provide additional details..."
                    />
                    <div className="text-xs text-text-tertiary text-right mt-1">
                      {reportNotes.length}/300
                    </div>
                  </div>

                  {reportError && (
                    <p className="text-sm text-error">{reportError}</p>
                  )}

                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={() => {
                        setShowReportModal(false);
                        setReportReason('');
                        setReportNotes('');
                        setReportError(null);
                      }}
                      className="flex-1 px-4 py-2 bg-bg-tertiary text-text-primary rounded-lg hover:bg-bg-hover cursor-pointer font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleReport}
                      disabled={!reportReason || isReporting}
                      className="flex-1 px-4 py-2 bg-accent text-white rounded-lg hover:bg-accent-hover cursor-pointer font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isReporting ? 'Submitting...' : 'Submit Report'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
