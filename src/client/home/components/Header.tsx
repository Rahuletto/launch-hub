import { useState, useRef, useEffect } from 'react';
import { FaPlus } from 'react-icons/fa6';
import { context } from '@devvit/web/client';
import { useUser, useApp } from '../context/AppContext';
import { useNavigate, useRoute } from '../context/RouterContext';
import { HiChevronLeft, HiCog, HiUser, HiShieldCheck } from 'react-icons/hi';

export const Header = () => {
  const navigate = useNavigate();
  const route = useRoute();
  const user = useUser();
  const { data } = useApp();
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const canAccessMod = data?.isMod || data?.isAdmin;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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
        {canAccessMod && (
          <button
            onClick={() => navigate('/mod')}
            className="p-2 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors"
            title="Mod Tools"
          >
            <HiShieldCheck className="w-5 h-5 text-accent" />
          </button>
        )}

        <button
          className={`px-3 py-1 flex items-center bg-accent text-white gap-2 font-semibold rounded-lg hover:bg-accent/70 cursor-pointer transition-all duration-300`}
          onClick={() => navigate('/submit')}
        >
          <FaPlus /> Submit
        </button>

        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="rounded-full bg-gray-200/20 border border-gray-200 cursor-pointer hover:border-accent transition-colors"
          >
            <img
              src={user?.avatar ?? context.snoovatar}
              alt={user?.username ?? context.username}
              className="w-6 h-6 rounded-full"
            />
          </button>

          {showMenu && (
            <div className="absolute right-0 top-full mt-2 w-48 bg-white border border-gray-200 rounded-xl shadow-lg py-1 z-50">
              <div className="px-4 py-2 border-b border-gray-100">
                <p className="text-sm font-semibold truncate">{user?.username || 'Guest'}</p>
              </div>

              <button
                onClick={() => {
                  navigate(`/account/${user?.username}`);
                  setShowMenu(false);
                }}
                className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2 cursor-pointer"
              >
                <HiUser className="w-4 h-4 text-gray-500" />
                My Products
              </button>

              {canAccessMod && (
                <button
                  onClick={() => {
                    navigate('/mod');
                    setShowMenu(false);
                  }}
                  className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2 cursor-pointer"
                >
                  <HiCog className="w-4 h-4 text-gray-500" />
                  Mod Settings
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
