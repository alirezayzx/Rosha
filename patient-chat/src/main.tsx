import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { nobexaApi } from './api/nobexa';
import { ChatPage } from './chat/ChatPage';
import './styles/fonts.css';
import './styles/tokens.css';
import './styles/chat.css';
import './styles/page.css';

// The condition is fixed at build time: a production build has no demo code and no sample data.
const Demo = import.meta.env.VITE_ROSHA_API === 'demo' ? lazy(() => import('./api/demo/DemoApp')) : null;

createRoot(document.getElementById('root')!).render(
  <StrictMode>{Demo ? <Suspense><Demo /></Suspense> : <ChatPage api={nobexaApi} />}</StrictMode>,
);
