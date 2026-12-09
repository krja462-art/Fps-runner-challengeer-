import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {initCapacitorMobileShell} from './game/capacitorBridge';
import './index.css';

if (typeof window !== 'undefined' && window.location.pathname !== '/') {
  const search = window.location.search || '';
  const hasOAuthParams = /[?&](code|state|apiKey|mode)=/.test(search);
  if (!hasOAuthParams && window.history?.replaceState) {
    window.history.replaceState(null, '', `/${search}`);
  }
}

void initCapacitorMobileShell();

createRoot(document.getElementById('root')!).render(<App />);
