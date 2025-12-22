import '../index.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';

// Start with Explore page showing the categories tab
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App defaultRoute={{ page: 'explore' }} />
  </StrictMode>
);
