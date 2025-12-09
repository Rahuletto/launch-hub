import { useState, useEffect, lazy } from 'react';
import { useProduct, useProducts } from '../context/ProductContext';
import { useUser, useTags } from '../context/AppContext';
import { useNavigate } from '../context/RouterContext';
import { BiCategoryAlt, BiSolidUpvote, BiUpvote } from 'react-icons/bi';
import { Product as ProductClass } from '../../../shared/types/Product';
import {
  ProductData,
  REPORT_REASONS,
  ReportReason,
} from '../../../shared/types/api';
const MarkdownPreview = lazy(() => import('@uiw/react-markdown-preview'));
import { navigateTo } from '@devvit/web/client';
import { FiArrowUpRight } from 'react-icons/fi';
import { HiHashtag } from 'react-icons/hi2';
import { TbMessageReport } from 'react-icons/tb';
import { FaYoutube } from 'react-icons/fa';
import { HiX } from 'react-icons/hi';

type ProductProps = {
  id: string;
};

export const Product = ({ id }: ProductProps) => {
  const productFromContext = useProduct(id);
  const { updateProduct } = useProducts();
  const user = useUser();
  const navigate = useNavigate();
  const { effective: effectiveTags } = useTags();
  const [product, setProduct] = useState<ProductClass | null>(
    productFromContext
  );
  const [loading, setLoading] = useState(!productFromContext);
  const [isUpvoting, setIsUpvoting] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason | ''>('');
  const [reportNotes, setReportNotes] = useState('');
  const [isReporting, setIsReporting] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportSuccess, setReportSuccess] = useState(false);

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

  const handleUpvote = async () => {
    if (!user || !product || isUpvoting) return;

    setIsUpvoting(true);
    await product.toggleUpvote(user.userId);
    setIsUpvoting(false);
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

  const handleYouTubeClick = () => {
    if (product?.youtubeUrl) {
      navigateTo(product.youtubeUrl);
    }
  };

  if (loading || !product) {
    return (
      <div className="flex flex-col justify-center items-center min-h-screen gap-4">
        <div className="animate-spin w-8 h-8 border-4 border-accent border-t-transparent rounded-full" />
        <p className="text-gray-600">Loading product...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <div className="flex-1 px-6 pb-8">
        {/* Floating action bar */}
        <div className="fixed pointer-events-none bottom-6 w-full flex justify-center items-center z-10">
          <div className="pointer-events-auto flex bg-white border border-gray-200 shadow-xl rounded-xl p-2 items-center justify-center w-fit gap-2">
            {product.youtubeUrl && (
              <button
                onClick={handleYouTubeClick}
                className="flex items-center justify-center px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 cursor-pointer"
                title="Watch Demo"
              >
                <FaYoutube className="w-5 h-5" />
              </button>
            )}
            {product.link && (
              <button
                onClick={() => navigateTo(product.link)}
                className="flex flex-row justify-center items-center gap-2 px-4 py-1.5 bg-accent text-white rounded-lg hover:bg-accent/90 cursor-pointer font-semibold"
              >
                Visit <FiArrowUpRight className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={handleUpvote}
              disabled={!user || isUpvoting}
              className={`flex items-center group cursor-pointer rounded-lg px-3 py-2 flex-row justify-center gap-2 ${
                isUpvoted
                  ? 'bg-accent hover:bg-accent/80'
                  : 'hover:bg-accent/10 bg-gray-100'
              } ${!user || isUpvoting ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {isUpvoted ? (
                <BiSolidUpvote className="w-4 h-4 text-white" />
              ) : (
                <BiUpvote className="w-4 h-4 text-gray-500" />
              )}
              <span
                className={`text-sm ${isUpvoted ? 'text-white font-semibold' : 'text-gray-500'}`}
              >
                {product.upvotes}
              </span>
            </button>
          </div>
        </div>
        <div className="max-w-4xl mx-auto flex flex-col gap-4">
          <div className="flex-1">
            <div className="flex flex-row gap-4 mt-3">
              <img
                src={product.logo}
                alt={product.title}
                className="w-18 h-18 rounded-xl object-cover"
              />

              <div className="flex-1">
                <h1 className="text-2xl font-bold mb-2">{product.title}</h1>
                <div className="text-gray-600 text-sm max-w-none">
                  <p>{product.description}</p>
                </div>
                <div className="flex flex-wrap gap-2 my-3">
                  <button
                    onClick={() => navigate(`/browse/category/${encodeURIComponent(product.genre.split(',')[0]!)}`)}
                    className="text-gray-700 text-xs flex items-center gap-1 px-2 py-1 rounded-full hover:bg-accent/10 hover:text-accent cursor-pointer transition-colors"
                  >
                    <BiCategoryAlt className="w-4 h-4" />{' '}
                    {product.genre.split(',')[0]!}
                  </button>
                  {product.tags
                    .filter((tag) => 
                      effectiveTags.length === 0 || 
                      effectiveTags.some((et) => et.toLowerCase() === tag.toLowerCase())
                    )
                    .map((tag) => (
                      <button
                        key={tag}
                        onClick={() => navigate(`/browse/tag/${encodeURIComponent(tag)}`)}
                        className="text-gray-700 text-xs flex items-center gap-1 px-2 py-1 rounded-full hover:bg-blue-100 hover:text-blue-600 cursor-pointer transition-colors"
                      >
                        <HiHashtag className="w-4 h-4" /> {tag}
                      </button>
                    ))}
                </div>
              </div>
            </div>
            {product.readme && (
              <div className="mt-8">
                <MarkdownPreview
                  source={product.readme}
                  style={{ backgroundColor: 'transparent', color: 'inherit' }}
                />
              </div>
            )}

            {product.images.length > 0 && (
              <div
                className="mt-8 flex gap-4 flex-row overflow-x-auto overflow-y-hidden
                              max-w-[92vw] whitespace-nowrap"
              >
                {product.images.map((image) => (
                  <div
                    key={image}
                    className="aspect-video w-92 shrink-0 rounded-lg overflow-hidden"
                  >
                    <img
                      src={image}
                      alt={product.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="mt-6 pt-6 pb-16 w-full flex items-center justify-between border-t border-gray-200">
              <p className="text-sm text-gray-500">
                By{' '}
                <button
                  onClick={() => navigate(`/account/${product.authorName}`)}
                  className="font-semibold text-accent hover:underline cursor-pointer"
                >
                  {product.authorName}
                </button>{' '}
                • {new Date(product.createdAt).toLocaleDateString()}
              </p>
              <button
                onClick={() => setShowReportModal(true)}
                disabled={!user}
                className="text-sm text-gray-500 px-3 py-1 rounded-lg hover:bg-gray-100 flex items-center gap-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <TbMessageReport className="w-4 h-4" /> Report Issues
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h3 className="text-lg font-semibold">Report Product</h3>
              <button
                onClick={() => {
                  setShowReportModal(false);
                  setReportReason('');
                  setReportNotes('');
                  setReportError(null);
                }}
                className="p-1 hover:bg-gray-100 rounded-lg cursor-pointer"
              >
                <HiX className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 flex flex-col gap-4">
              {reportSuccess ? (
                <div className="text-center py-8">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <svg
                      className="w-6 h-6 text-green-600"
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
                  <p className="text-gray-700 font-medium">
                    Report submitted successfully
                  </p>
                  <p className="text-sm text-gray-500 mt-1">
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
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent cursor-pointer"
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
                      onChange={(e) => setReportNotes(e.target.value)}
                      rows={3}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-accent"
                      placeholder="Provide additional details..."
                    />
                  </div>

                  {reportError && (
                    <p className="text-sm text-red-600">{reportError}</p>
                  )}

                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={() => {
                        setShowReportModal(false);
                        setReportReason('');
                        setReportNotes('');
                        setReportError(null);
                      }}
                      className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 cursor-pointer font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleReport}
                      disabled={!reportReason || isReporting}
                      className="flex-1 px-4 py-2 bg-accent text-white rounded-full hover:bg-accent/90 cursor-pointer font-medium disabled:opacity-50 disabled:cursor-not-allowed"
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
