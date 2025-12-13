import '../index.css';

import { navigateTo } from '@devvit/web/client';
import { context, requestExpandedMode } from '@devvit/web/client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

export const Splash = () => {
  return (
    <div className="flex relative flex-col justify-center items-center min-h-screen gap-4">
      <img className="object-contain w-1/2 max-w-[250px] mx-auto" src="/snoo.png" alt="Snoo" />
      <div className="flex flex-col items-center gap-2">
        <h1 className="text-2xl font-bold text-center">Hey {context.username ?? 'user'} 👋</h1>
        <p className="text-base text-center text-text-secondary">
          Edit{' '}
          <span className="bg-bg-tertiary px-1 py-0.5 rounded">src/client/splash/splash.tsx</span>{' '}
          to get started.
        </p>
      </div>
      <div className="flex items-center justify-center mt-5">
        <button
          className="flex items-center justify-center bg-accent text-white w-auto h-10 rounded-full cursor-pointer transition-colors hover:bg-accent-hover px-4"
          onClick={(e) => requestExpandedMode(e.nativeEvent, 'default')}
        >
          Tap to Start
        </button>
      </div>
      <footer className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-3 text-[0.8em] text-text-secondary">
        <button
          className="cursor-pointer hover:text-accent transition-colors"
          onClick={() => navigateTo('https://developers.reddit.com/docs')}
        >
          Docs
        </button>
        <span className="text-text-muted">|</span>
        <button
          className="cursor-pointer hover:text-accent transition-colors"
          onClick={() => navigateTo('https://www.reddit.com/r/Devvit')}
        >
          r/Devvit
        </button>
        <span className="text-text-muted">|</span>
        <button
          className="cursor-pointer hover:text-accent transition-colors"
          onClick={() => navigateTo('https://discord.com/invite/R7yu2wh9Qz')}
        >
          Discord
        </button>
      </footer>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
