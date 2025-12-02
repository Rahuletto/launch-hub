import { useState, useEffect } from 'react';
import { useNavigate } from '../context/RouterContext';
import { useProduct, useProducts } from '../context/ProductContext';
import { useUser } from '../context/AppContext';
import { ProxiedImage } from '../components/ProxiedImage';
import { BiSolidUpvote, BiUpvote } from 'react-icons/bi';
import { HiChevronLeft } from 'react-icons/hi';
import { Product as ProductClass } from '../../../shared/types/Product';
import { ProductData } from '../../../shared/types/api';
import MarkdownPreview from '@uiw/react-markdown-preview';
import { navigateTo } from '@devvit/web/client';
import { FiArrowUpRight } from 'react-icons/fi';

type ProductProps = {
  id: string;
};

export const Product = ({ id }: ProductProps) => {
  const navigate = useNavigate();
  const productFromContext = useProduct(id);
  const { updateProduct } = useProducts();
  const user = useUser();
  const [product, setProduct] = useState<ProductClass | null>(productFromContext);
  const [loading, setLoading] = useState(!productFromContext);
  const [isUpvoting, setIsUpvoting] = useState(false);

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
        <div className="max-w-4xl mx-auto">
          <div className="flex flex-col md:flex-row gap-4 mt-3">
            <div className="flex-shrink-0">
              <ProxiedImage
                src={product.logo}
                alt={product.title}
                className="w-32 h-32 rounded-xl object-cover"
              />
            </div>

            <div className="flex-1">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="flex-1">
                  <h1 className="text-2xl font-bold mb-2">{product.title}</h1>
                  <div className="text-gray-600 text-sm max-w-none">
                    <p>{product.description}</p>
                  </div>
                  <div className="flex flex-wrap gap-2 my-3">
                    {product.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-xs"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="fixed bottom-6 w-full flex justify-center items-center">
                <div className="flex bg-white border border-gray-200 shadow-xl rounded-xl p-2 items-center justify-center w-fit gap-2">
                  {product.link && (
                    <button
                      onClick={() => navigateTo(product.link)}
                      className="flex flex-row justify-center items-center gap-2 px-4 py-1.5 bg-accent text-white rounded-lg hover:bg-accent/90 cursor-pointer font-semibold"
                    >
                      Visit Product <FiArrowUpRight className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={handleUpvote}
                    disabled={!user || isUpvoting}
                    className={`flex items-center group cursor-pointer rounded-lg px-3 py-2 flex-row justify-center gap-2 ${
                      isUpvoted ? 'bg-accent hover:bg-accent/80' : 'hover:bg-accent/10 bg-gray-100'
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

              {product.readme && (
                <div className="mt-8 px-4">
                  <MarkdownPreview
                    source={product.readme}
                    style={{ backgroundColor: 'transparent', color: 'inherit' }}
                  />
                </div>
              )}

              <div className="mt-6 pt-6 border-t border-gray-200">
                <p className="text-sm text-gray-500">
                  By <span className="font-semibold">{product.authorName}</span> •{' '}
                  {new Date(product.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
