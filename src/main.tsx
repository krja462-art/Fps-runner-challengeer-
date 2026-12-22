import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {initCapacitorMobileShell} from './game/capacitorBridge';
import './index.css';

if (typeof window !== 'undefined' && window.history?.replaceState) {
  try {
    const pathname = window.location.pathname || '';
    const search = window.location.search || '';
    const hasOAuthParams = /[?&](code|state|apiKey|mode)=/.test(search);
    if (pathname.startsWith('/__/auth') && !hasOAuthParams) {
      window.history.replaceState(null, '', `/${search}`);
    }
  } catch {
    // History API may be restricted in sandboxed preview iframes
  }
}

void initCapacitorMobileShell();

createRoot(document.getElementById('root')!).render(<App />);
