import { FaPlus } from 'react-icons/fa6';
import { context } from '@devvit/web/client';
import { useUser } from '../context/AppContext';

export const Header = ({ navigate }: { navigate: (path: string) => void }) => {
  const user = useUser();
  return (
    <header className="px-3 py-2 flex items-center justify-between">
      <div className="flex gap-2 items-center justify-center">
        <button
          className={`px-3 py-1 text-sm font-semibold rounded-lg hover:bg-gray-200/50 cursor-pointer transition-all duration-300 bg-transparent`}
          onClick={() => navigate('/')}
        >
          Launch
        </button>
        <button
          className={`px-3 py-1 text-sm font-semibold rounded-lg hover:bg-gray-200/50 cursor-pointer transition-all duration-300 bg-transparent`}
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
