import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {initCapacitorMobileShell} from './game/capacitorBridge';
import './index.css';

void initCapacitorMobileShell();

createRoot(document.getElementById('root')!).render(<App />);
