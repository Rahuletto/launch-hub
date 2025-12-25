import { useState, useRef, useEffect } from 'react';
import { navigateTo } from '@devvit/web/client';
import { useUser, useApp } from '../context/AppContext';
import { useNavigate, useRoute } from '../context/RouterContext';
import { useModal } from '../context/ModalContext';
import { HiCog, HiUser, HiChat, HiMenu } from 'react-icons/hi';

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
    <header className="pr-3! px-5 max-sm:px-3 py-0.5 sticky top-0 z-50 bg-bg-primary border-b border-gray-200 flex items-center justify-between gap-2">
      <svg
        width="24"
        height="24"
        viewBox="0 0 76 76"
        fill="currentColor"
        className="w-6 h-6 text-accent flex-shrink-0"
      >
        <path d="M38 76C59 76 76 59 76 38C76 17 59 0 38 0C17 0 0 17 0 38C0 59 17 76 38 76ZM17.5 40.5L36.398 15.801C37.1988 14.801 38.7964 14.801 39.5972 15.801L58.4952 40.5C58.9952 41.1016 58.9952 41.8984 58.6944 42.6016C58.3936 43.3008 57.6944 43.7032 56.8936 43.7032H46.8936L46.8975 59.0002C46.8975 60.1018 45.9991 61.0002 44.8975 61.0002H31.1005C29.9989 61.0002 29.1005 60.1018 29.1005 59.0002V43.6992H19.1005C18.2997 43.6992 17.6005 43.3008 17.2997 42.5976C16.9989 41.8984 16.9989 41.1015 17.4989 40.4999L17.5 40.5Z" />
      </svg>
      <div className="flex gap-1 sm:gap-2 items-center justify-center">
        <button
          className={`${route.page === 'explore' && !isSubmitModalOpen ? 'text-text-primary' : 'text-text-secondary'} px-2 sm:px-3 py-1 text-sm font-semibold rounded-lg hover:bg-bg-hover cursor-pointer transition-all duration-300 bg-transparent relative`}
          onClick={() => navigate('/explore')}
        >
          Explore
          {route.page === 'explore' && !isSubmitModalOpen && (
            <div className="absolute -bottom-1.5 left-1/2 transform -translate-x-1/2 w-12 h-[3px] bg-black rounded-full" />
          )}
        </button>
        <button
          className={`${route.page === 'home' && !isSubmitModalOpen ? 'text-text-primary' : 'text-text-secondary'} px-2 sm:px-3 py-1 text-sm font-semibold rounded-lg hover:bg-bg-hover cursor-pointer transition-all duration-300 bg-transparent relative`}
          onClick={() => navigate('/')}
        >
          Launch
          {route.page === 'home' && !isSubmitModalOpen && (
            <div className="absolute -bottom-1.5 left-1/2 transform -translate-x-1/2 w-12 h-[3px] bg-black rounded-full" />
          )}
        </button>

        <button
          className={`${isSubmitModalOpen ? 'text-text-primary' : 'text-text-secondary'} px-2 sm:px-3 py-1 text-sm font-semibold rounded-lg hover:bg-bg-hover cursor-pointer transition-all duration-300 bg-transparent relative`}
          onClick={() => openSubmitModal()}
        >
          Submit
          {isSubmitModalOpen && (
            <div className="absolute -bottom-1.5 left-1/2 transform -translate-x-1/2 w-12 h-[3px] bg-black rounded-full" />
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
                  className="w-full px-3 py-1 text-left text-xs flex items-center underline gap-2 cursor-pointer"
                >
                  Terms of Use
                </button>

                <button
                  onClick={() => {
                    navigate('/privacy');
                    setShowMenu(false);
                  }}
                  className="w-[70%] px-3 py-1 text-left text-xs flex items-center gap-2 underline cursor-pointer"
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
