import { useState, useRef, useEffect } from 'react';
import { context, navigateTo, requestExpandedMode } from '@devvit/web/client';
import { useUser, useApp } from '../context/AppContext';
import { useNavigate, useRoute, useGoBack } from '../context/RouterContext';
import { useOpenSubmitModal } from '../context/ModalContext';
import { HiChevronLeft, HiCog, HiUser, HiChat, HiArrowsExpand } from 'react-icons/hi';
import { Icon } from './Icons';

export const Header = () => {
  const navigate = useNavigate();
  const route = useRoute();
  const { goBack } = useGoBack();
  const user = useUser();
  const { data } = useApp();
  const openSubmitModal = useOpenSubmitModal();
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
    <header className="px-2 sm:px-3 py-2 sticky top-0 z-50 bg-bg-primary flex items-center justify-between gap-2">
      <div className="flex gap-1 sm:gap-2 items-center justify-center">
        {route.page !== 'home' && (
          <button
            className="p-1 bg-bg-tertiary rounded-lg cursor-pointer hover:bg-bg-hover flex-shrink-0"
            onClick={goBack}
          >
            <HiChevronLeft className="w-4 h-4" />
          </button>
        )}
        <button
          className={`px-2 sm:px-3 py-1 text-sm font-semibold rounded-lg hover:bg-bg-hover cursor-pointer transition-all duration-300 bg-transparent relative`}
          onClick={() => navigate('/')}
        >
          Launch
          {route.page === 'home' && (
            <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-8 h-0.5 bg-accent rounded-full" />
          )}
        </button>
        <button
          className={`px-2 sm:px-3 py-1 text-sm font-semibold rounded-lg hover:bg-bg-hover cursor-pointer transition-all duration-300 bg-transparent relative`}
          onClick={() => navigate('/explore')}
        >
          Explore
          {route.page === 'explore' && (
            <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-8 h-0.5 bg-accent rounded-full" />
          )}
        </button>
      </div>
      <div className="flex items-center gap-1 sm:gap-2">
        <button
          onClick={(e) => requestExpandedMode(e.nativeEvent, 'default')}
          className="p-1.5 sm:p-2 bg-bg-secondary text-text-secondary rounded-lg hover:bg-bg-hover cursor-pointer transition-colors"
          title="Expand to fullscreen"
        >
          <HiArrowsExpand className="w-4 h-4" />
        </button>
        <button
          className={`px-2 sm:px-3 py-1.5 sm:py-1 flex items-center bg-accent text-white gap-1 sm:gap-2 font-semibold rounded-lg hover:bg-accent-hover cursor-pointer transition-all duration-300`}
          onClick={() => openSubmitModal()}
        >
          <Icon name="add" variant="fill" className="w-4 h-4" />
          <span className="hidden sm:inline">Submit</span>
        </button>

        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="rounded-full bg-bg-secondary border border-border-secondary cursor-pointer hover:border-accent transition-colors"
          >
            <img
              src={user?.avatar ?? context.snoovatar}
              alt={user?.username ?? context.username}
              className="w-6 h-6 rounded-full"
            />
          </button>

          {showMenu && (
            <div className="absolute right-0 top-full mt-2 w-48 bg-bg-elevated border border-border-primary rounded-xl shadow-lg py-1 z-50">
              <div className="px-4 py-2 border-b border-border-secondary">
                <p className="text-sm font-semibold truncate">{user?.username || 'Guest'}</p>
              </div>

              <button
                onClick={() => {
                  navigate(`/account/${user?.username}`);
                  setShowMenu(false);
                }}
                className="w-full px-4 py-2 text-left text-sm hover:bg-bg-hover flex items-center gap-2 cursor-pointer"
              >
                <HiUser className="w-4 h-4 text-text-tertiary" />
                My Products
              </button>

              <button
                onClick={() => {
                  navigateTo('https://forms.gle/W8iAoiPaVthQsfty9');
                  setShowMenu(false);
                }}
                className="w-full px-4 py-2 text-left text-sm hover:bg-bg-hover flex items-center gap-2 cursor-pointer"
              >
                <HiChat className="w-4 h-4 text-text-tertiary" />
                Feedback
              </button>

              {canAccessMod && (
                <button
                  onClick={() => {
                    navigate('/mod');
                    setShowMenu(false);
                  }}
                  className="w-full px-4 py-2 text-left text-sm hover:bg-bg-hover flex items-center gap-2 cursor-pointer"
                >
                  <HiCog className="w-4 h-4 text-text-tertiary" />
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
