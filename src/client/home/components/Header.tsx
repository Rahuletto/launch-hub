import { useState, useRef, useEffect } from 'react';
import { navigateTo } from '@devvit/web/client';
import { useUser, useApp } from '../context/AppContext';
import { useNavigate, useRoute } from '../context/RouterContext';
import { useModal } from '../context/ModalContext';
import { HiCog, HiUser, HiChat, HiDocumentText, HiShieldCheck, HiMenu } from 'react-icons/hi';

export const Header = () => {
  const navigate = useNavigate();
  const route = useRoute();
  const user = useUser();
  const { data } = useApp();
  const { openSubmitModal, modalState } = useModal();
  const isSubmitModalOpen = modalState.type === 'submit';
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
    <header className="px-2 sm:px-4 py-0.5 sticky top-0 z-50 bg-bg-primary border-b border-gray-200 flex items-center justify-between gap-2">
      <img src="icon.svg" alt="Logo" className="w-6 h-6 text-accent" />
      <div className="flex gap-1 sm:gap-2 items-center justify-center">
        <button
          className={`${route.page === 'explore' && !isSubmitModalOpen ? 'text-text-primary' : 'text-text-secondary'} px-2 sm:px-3 py-1 text-sm font-semibold rounded-lg hover:bg-bg-hover cursor-pointer transition-all duration-300 bg-transparent relative`}
          onClick={() => navigate('/explore')}
        >
          Explore
          {route.page === 'explore' && !isSubmitModalOpen && (
            <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-12 h-0.5 bg-black rounded-full" />
          )}
        </button>
        <button
          className={`${route.page === 'home' && !isSubmitModalOpen ? 'text-text-primary' : 'text-text-secondary'} px-2 sm:px-3 py-1 text-sm font-semibold rounded-lg hover:bg-bg-hover cursor-pointer transition-all duration-300 bg-transparent relative`}
          onClick={() => navigate('/')}
        >
          Launch
          {route.page === 'home' && !isSubmitModalOpen && (
            <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-12 h-0.5 bg-black rounded-full" />
          )}
        </button>

        <button
          className={`${route.page === 'explore' && !isSubmitModalOpen ? 'text-text-primary' : 'text-text-secondary'} px-2 sm:px-3 py-1 text-sm font-semibold rounded-lg hover:bg-bg-hover cursor-pointer transition-all duration-300 bg-transparent relative`}
          onClick={() => openSubmitModal()}
        >
          Submit
          {isSubmitModalOpen && (
            <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-12 h-0.5 bg-black rounded-full" />
          )}
        </button>
      </div>
      <div className="flex items-center gap-1 sm:gap-2">
        {/* <button
          onClick={(e) => requestExpandedMode(e.nativeEvent, 'default')}
          className="p-1.5 sm:p-2 bg-bg-secondary text-text-secondary rounded-lg hover:bg-bg-hover cursor-pointer transition-colors"
          title="Expand to fullscreen"
        >
          <HiArrowsExpand className="w-4 h-4" />
        </button> */}
        {/* <button
          className={`px-2 sm:px-3 py-1.5 sm:py-1 flex items-center bg-accent text-white gap-1 sm:gap-2 font-semibold rounded-lg hover:bg-accent-hover cursor-pointer transition-all duration-300`}
          onClick={() => openSubmitModal()}
        >
          <Icon name="add" variant="fill" className="w-4 h-4" />
          <span className="hidden sm:inline">Submit</span>
        </button> */}

        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-1.5 cursor-pointer transition-colors"
          >
            <HiMenu className="w-5 h-5 text-text-primary" />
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
                My Launches
              </button>

              <button
                onClick={() => {
                  navigateTo('https://tally.so/r/wMWGG0');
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

              <div className="border-t border-border-secondary my-1" />

              <div className="flex flex-row justify-between">
                <button
                  onClick={() => {
                    navigate('/terms');
                    setShowMenu(false);
                  }}
                  className="w-full px-4 py-2 text-left text-xs flex items-center underline gap-2 cursor-pointer"
                >
                  Terms
                </button>

                <button
                  onClick={() => {
                    navigate('/privacy');
                    setShowMenu(false);
                  }}
                  className="w-full px-4 py-2 text-left text-xs flex items-center gap-2 underline cursor-pointer"
                >
                  Privacy
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
