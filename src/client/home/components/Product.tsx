import { useState, type MouseEvent } from 'react';
import { useNavigate } from '../context/RouterContext';
import { Product } from '../../../shared/types/Product';
import { BiSolidUpvote, BiUpvote } from 'react-icons/bi';
import { ProxiedImage } from './ProxiedImage';
import { useUser } from '../context/AppContext';

type ProductCardProps = {
  product: Product;
};

export const ProductCard = ({ product }: ProductCardProps) => {
  const navigate = useNavigate();
  const user = useUser();
  const [isUpvoting, setIsUpvoting] = useState(false);
  const isUpvoted = user ? product.hasUpvoted(user.userId) : false;

  const handleUpvoteClick = async (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation(); // Prevent navigation when clicking upvote button

    if (!user || isUpvoting) return;

    setIsUpvoting(true);
    await product.toggleUpvote(user.userId);
    setIsUpvoting(false);
  };

  return (
    <div
      onClick={() => navigate(`/product/${product.id}`)}
      className="flex flex-row gap-8 justify-between group hover:bg-gray-300/30 rounded-xl p-1 pl-1.5 cursor-pointer"
    >
      <div className="flex items-center gap-4">
        <ProxiedImage
          src={product.logo}
          alt={product.title}
          className="w-14 h-14 rounded-lg object-cover bg-gray-500"
        />
        <div>
          <h3 className="text-base font-bold">{product.title}</h3>
          <p className="text-xs text-gray-500">{product.description}</p>
        </div>
      </div>
      <button
        onClick={handleUpvoteClick}
        disabled={!user || isUpvoting}
        className={`flex items-center group cursor-pointer min-w-[64px] max-w-[64px] rounded-lg p-2 flex-col justify-center gap-2 ${
          isUpvoted ? 'bg-accent hover:bg-accent/80' : 'hover:bg-accent/10 bg-gray-50'
        } ${!user || isUpvoting ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        {isUpvoted ? (
          <BiSolidUpvote className="w-4 h-4 text-white" />
        ) : (
          <BiUpvote className="w-4 h-4 text-gray-500" />
        )}
        <span className={`text-sm ${isUpvoted ? 'text-white font-semibold' : 'text-gray-500'}`}>
          {product.upvotes}
        </span>
      </button>
    </div>
  );
};
