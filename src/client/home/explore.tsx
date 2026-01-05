import '../index.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';


createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App defaultRoute={{ page: 'explore' }} />
  </StrictMode>
);
