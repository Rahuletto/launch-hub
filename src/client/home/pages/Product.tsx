import { useState, useEffect } from 'react';
import { useProduct, useProducts } from '../context/ProductContext';
import { useUser, useTags, useCategories } from '../context/AppContext';
import { useNavigate } from '../context/RouterContext';
import { BiCategoryAlt } from 'react-icons/bi';
import { Product as ProductClass } from '../../../shared/types/Product';
import { ProductData, REPORT_REASONS, ReportReason } from '../../../shared/types/api';
import { navigateTo } from '@devvit/web/client';
import { FiArrowUpRight } from 'react-icons/fi';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import { Icon } from '../components/Icons';

type ProductProps = {
  id: string;
};

export const Product = ({ id }: ProductProps) => {
  const productFromContext = useProduct(id);
  const { updateProduct } = useProducts();
  const user = useUser();
  const navigate = useNavigate();
  const { effective: effectiveTags } = useTags();
  const { effective: effectiveCategories } = useCategories();
  const [product, setProduct] = useState<ProductClass | null>(productFromContext);
  const [loading, setLoading] = useState(!productFromContext);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason | ''>('');
  const [reportNotes, setReportNotes] = useState('');
  const [isReporting, setIsReporting] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportSuccess, setReportSuccess] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);

  const isUpvoted = user && product ? product.hasUpvoted(user.userId) : false;

  useEffect(() => {
    if (!productFromContext && !product) {
      const fetchProduct = async () => {
        try {
          const res = await fetch(`/api/products/${id}`);
          if (res.ok) {
            const data: ProductData = await res.json();
            const productInstance = new ProductClass(data, updateProduct);
            setProduct(productInstance);
          }
        } catch (error) {
          console.error('Error fetching product:', error);
        } finally {
          setLoading(false);
        }
      };
      void fetchProduct();
    } else if (productFromContext) {
      setProduct(productFromContext);
      setLoading(false);
    }
  }, [id, productFromContext, product, updateProduct]);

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
      setReportError(err instanceof Error ? err.message : 'Failed to submit report');
    } finally {
      setIsReporting(false);
    }
  };

  if (loading || !product) {
    return (
      <div className="flex flex-col justify-center items-center min-h-screen gap-4">
        <div className="animate-spin w-8 h-8 border-4 border-accent border-t-transparent rounded-full" />
        <p className="text-text-secondary">Loading product...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen animate-slide-up">
      <div className="flex-1 px-4 sm:px-6">
        <div className="max-w-4xl mx-auto flex flex-col gap-3 sm:gap-4">
          <div className="flex-1">
            {/* Header with logo, title, and category/tags */}
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 mt-3">
              <img
                src={product.logo}
                alt={product.title}
                className="w-14 h-14 sm:w-18 sm:h-18 rounded-xl object-cover flex-shrink-0"
              />

              <div className="flex-1 gap-1 min-w-0">
                <div className="flex mb-1 flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4">
                  <h1 className="text-xl sm:text-2xl font-bold">{product.title}</h1>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    {product.link && (
                      <button
                        onClick={() => navigateTo(product.link)}
                        className="flex flex-row justify-center items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 bg-bg-elevated text-text-primary rounded-lg hover:bg-bg-hover cursor-pointer font-semibold text-sm sm:text-base border border-border-primary"
                      >
                        Visit <FiArrowUpRight className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={handleUpvote}
                      disabled={!user}
                      className={`flex items-center group cursor-pointer rounded-lg px-3 py-2 flex-row justify-center gap-2 transition-all duration-150 active:scale-95 ${
                        isUpvoted
                          ? 'bg-accent text-white hover:bg-accent-hover'
                          : 'hover:bg-accent/10 bg-bg-tertiary'
                      } ${!user ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      {isUpvoted ? (
                        <Icon name="upvote" variant="fill" className="w-4 h-4 text-text-inverse" />
                      ) : (
                        <Icon
                          name="upvote"
                          variant="outline"
                          className="w-4 h-4 text-text-tertiary"
                        />
                      )}
                      <span
                        className={`text-sm ${isUpvoted ? 'text-text-inverse font-semibold' : 'text-text-tertiary'}`}
                      >
                        {product.upvotes}
                      </span>
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      const isKnownCategory =
                        product.genre &&
                        effectiveCategories.some(
                          (c) => c.toLowerCase() === product.genre?.toLowerCase()
                        );
                      if (isKnownCategory) {
                        navigate(
                          `/browse/category/${encodeURIComponent(product.genre.split(',')[0]!)}`
                        );
                      } else {
                        navigate('/browse/category/Others');
                      }
                    }}
                    title={
                      !product.genre ||
                      effectiveCategories.some(
                        (c) => c.toLowerCase() === product.genre?.toLowerCase()
                      )
                        ? undefined
                        : `Others (${product.genre})`
                    }
                    className="text-text-secondary text-xs flex items-center gap-1 px-2 py-1 rounded-full hover:bg-accent/10 hover:text-accent cursor-pointer transition-colors"
                  >
                    <BiCategoryAlt className="w-4 h-4" />{' '}
                    {product.genre &&
                    effectiveCategories.some(
                      (c) => c.toLowerCase() === product.genre?.toLowerCase()
                    )
                      ? product.genre.split(',')[0]!
                      : 'Others'}
                  </button>
                  {product.tags
                    .filter(
                      (tag) =>
                        effectiveTags.length === 0 ||
                        effectiveTags.some((et) => et.toLowerCase() === tag.toLowerCase())
                    )
                    .map((tag) => (
                      <button
                        key={tag}
                        onClick={() => navigate(`/browse/tag/${encodeURIComponent(tag)}`)}
                        className="text-text-secondary text-xs flex items-center gap-1 px-2 py-1 rounded-full hover:bg-info/10 hover:text-info cursor-pointer transition-colors"
                      >
                        <Icon name="tag" variant="outline" className="w-4 h-4" /> {tag}
                      </button>
                    ))}
                </div>
              </div>
            </div>

            {/* Description */}
            <div className="mt-6">
              <div className="text-text-secondary text-sm max-w-none">
                <p>{product.description}</p>
              </div>
            </div>

            {product.images.length > 0 && (
              <div className="mt-6 relative">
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
                        className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 bg-bg-elevated/90 hover:bg-bg-elevated rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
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
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 bg-bg-elevated/90 hover:bg-bg-elevated rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        aria-label="Next"
                      >
                        <FaChevronRight className="w-4 h-4 text-text-primary" />
                      </button>
                    </>
                  )}

                  {/* Counter */}
                  {product.images.length > 1 && (
                    <div className="absolute top-3 right-3 px-2.5 py-1 bg-black/50 rounded-full text-white text-xs font-medium">
                      {currentImageIndex + 1} / {product.images.length}
                    </div>
                  )}
                </div>

                {/* Dots Indicator */}
                {product.images.length > 1 && (
                  <div className="flex justify-center gap-2 mt-3">
                    {product.images.map((_, index) => (
                      <button
                        key={index}
                        onClick={() => setCurrentImageIndex(index)}
                        className={`w-2 h-2 rounded-full transition-all cursor-pointer ${
                          index === currentImageIndex
                            ? 'bg-accent w-6'
                            : 'bg-bg-tertiary hover:bg-bg-hover'
                        }`}
                        aria-label={`Go to image ${index + 1}`}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Readme/Additional Content */}
            {product.readme && (
              <div className="mt-6 sm:mt-8">
                <p className="text-text-secondary text-sm sm:text-base whitespace-pre-wrap">
                  {product.readme}
                </p>
              </div>
            )}

            <div className="mt-6 pt-4 sm:pt-6 pb-16 w-full flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-t border-border-secondary">
              <p className="text-sm text-text-tertiary">
                By{' '}
                <button
                  onClick={() => navigate(`/account/${product.authorName}`)}
                  className="font-semibold text-accent hover:underline cursor-pointer"
                >
                  {product.authorName}
                </button>
              </p>
              <button
                onClick={() => setShowReportModal(true)}
                disabled={!user}
                className="text-xs sm:text-sm text-text-tertiary px-2 sm:px-3 py-1 rounded-lg hover:bg-bg-hover flex items-center gap-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Icon name="report" variant="outline" className="w-4 h-4" /> Report Issues
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-bg-elevated rounded-xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-4 border-b border-border-secondary">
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
                <Icon name="clear" variant="fill" className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 flex flex-col gap-4">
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
                  <p className="text-text-primary font-medium">Report submitted successfully</p>
                  <p className="text-sm text-text-tertiary mt-1">
                    Thank you for helping keep our community safe.
                  </p>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-sm font-semibold mb-2">Select a reason *</label>
                    <select
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value as ReportReason)}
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
                    <label className="block text-sm font-semibold mb-2">Additional notes</label>
                    <textarea
                      value={reportNotes}
                      onChange={(e) => setReportNotes(e.target.value.slice(0, 300))}
                      rows={3}
                      maxLength={300}
                      className="w-full px-4 py-2 border border-border-primary rounded-lg focus:outline-none focus:ring-2 focus:ring-accent bg-bg-primary"
                      placeholder="Provide additional details..."
                    />
                    <div className="text-xs text-text-tertiary text-right mt-1">
                      {reportNotes.length}/300
                    </div>
                  </div>

                  {reportError && <p className="text-sm text-error">{reportError}</p>}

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
                      className="flex-1 px-4 py-2 bg-accent text-white rounded-full hover:bg-accent-hover cursor-pointer font-medium disabled:opacity-50 disabled:cursor-not-allowed"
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
