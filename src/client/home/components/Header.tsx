import { FaPlus } from 'react-icons/fa6';
import { context } from '@devvit/web/client';
import { useUser } from '../context/AppContext';
import { useNavigate, useRoute } from '../context/RouterContext';
import { HiChevronLeft } from 'react-icons/hi';

export const Header = () => {
  const navigate = useNavigate();
  const route = useRoute();
  const user = useUser();
  return (
    <header className="px-3 py-2 sticky top-0 z-50 bg-white flex items-center justify-between">
      <div className="flex gap-2 items-center justify-center">
        {route.page !== 'home' && (
          <button
            className="p-1 bg-gray-200 rounded-lg cursor-pointer hover:bg-gray-300"
            onClick={() => navigate('/')}
          >
            <HiChevronLeft className="w-4 h-4" />
          </button>
        )}
        <button
          className={`px-3 py-1 text-sm font-semibold rounded-lg hover:bg-gray-200/50 cursor-pointer transition-all duration-300 bg-transparent relative`}
          onClick={() => navigate('/')}
        >
          Launch
          {route.page === 'home' && (
            <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-8 h-0.5 bg-accent rounded-full" />
          )}
        </button>
        <button
          className={`px-3 py-1 text-sm font-semibold rounded-lg hover:bg-gray-200/50 cursor-pointer transition-all duration-300 bg-transparent relative`}
          onClick={() => navigate('/explore')}
        >
          Explore
        </button>
      </div>
      <div className="flex items-center gap-2">
        <button
          className={`px-3 py-1 flex items-center bg-accent text-white gap-2 font-semibold rounded-lg hover:bg-gray-200/50 cursor-pointer transition-all duration-300`}
          onClick={() => navigate('/submit')}
        >
          <FaPlus /> Submit
        </button>

        <button className="rounded-full bg-gray-200/20 border border-gray-200">
          <img
            src={user?.avatar ?? context.snoovatar}
            alt={user?.username ?? context.username}
            className="w-6 h-6 rounded-full"
          />
        </button>
      </div>
    </header>
  );
};
