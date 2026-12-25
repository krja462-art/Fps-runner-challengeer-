import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Wifi, WifiOff } from 'lucide-react';

interface NetworkStatusBannerProps {
  isPlaying?: boolean;
}

export function NetworkStatusBanner({ isPlaying = false }: NetworkStatusBannerProps) {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [rechecking, setRechecking] = useState(false);
  const [showReconnected, setShowReconnected] = useState(false);

  useEffect(() => {
    let toastTimer: number | null = null;

    const handleOffline = () => {
      setShowReconnected(false);
      setIsOnline(false);
    };

    const handleOnline = () => {
      setIsOnline(true);
      setShowReconnected(true);
      if (toastTimer) window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => {
        setShowReconnected(false);
      }, 2800);
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      if (toastTimer) window.clearTimeout(toastTimer);
    };
  }, []);

  const handleRetryCheck = useCallback(async () => {
    if (rechecking) return;
    setRechecking(true);
    try {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setIsOnline(false);
        return;
      }
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 3200);
      try {
        await fetch('/manifest.webmanifest', {
          method: 'HEAD',
          cache: 'no-store',
          signal: controller.signal,
        });
        setIsOnline(true);
        setShowReconnected(true);
        window.setTimeout(() => setShowReconnected(false), 2600);
      } catch {
        setIsOnline(typeof navigator !== 'undefined' ? navigator.onLine : false);
      } finally {
        window.clearTimeout(timeout);
      }
    } finally {
      window.setTimeout(() => setRechecking(false), 350);
    }
  }, [rechecking]);

  // Never overlay blocking network banners or interrupt active 3D gameplay when Wi-Fi/4G flickers
  if (isPlaying || (isOnline && !showReconnected)) {
    return null;
  }

  if (isOnline && showReconnected) {
    return (
      <div
        data-testid="online-reconnected-banner"
        role="status"
        aria-live="polite"
        className="fixed top-[max(0.6rem,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-[70] pointer-events-none overflow-hidden px-4 py-2 rounded-xl bg-gradient-to-r from-[#071f1a]/96 to-[#05141a]/96 border border-emerald-400/45 border-l-[3px] border-l-emerald-400 shadow-[0_14px_32px_rgba(0,0,0,0.78)] flex items-center gap-2 text-emerald-100 text-[11px] sm:text-xs font-black uppercase tracking-wider whitespace-nowrap"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-emerald-300/70 to-transparent"
        />
        <Wifi className="w-4 h-4 text-emerald-300 shrink-0" />
        <span>Back Online · Cloud Sync Restored</span>
      </div>
    );
  }

  return (
    <div
      data-testid="offline-network-banner"
      role="alert"
      aria-live="assertive"
      className="fixed top-0 inset-x-0 z-[70] pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 px-3 bg-gradient-to-r from-[#1f0810]/96 via-[#2b0d17]/96 to-[#1f0810]/96 border-b border-rose-400/55 shadow-[0_12px_32px_rgba(0,0,0,0.82)]"
    >
      <div className="max-w-xl mx-auto flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-rose-500/18 border border-rose-400/50 flex items-center justify-center shrink-0">
            <WifiOff className="w-4 h-4 text-rose-300" />
          </div>
          <div className="min-w-0 leading-tight">
            <div className="text-[11px] sm:text-xs font-black uppercase tracking-wider text-rose-100 truncate">
              No Internet Connection
            </div>
            <div className="text-[10px] font-semibold text-rose-200/85 truncate">
              Offline Solo Mode active · Connect for Online 1v1 &amp; Cloud Sync
            </div>
          </div>
        </div>

        <button
          type="button"
          data-testid="offline-retry-btn"
          onClick={() => void handleRetryCheck()}
          disabled={rechecking}
          className="shrink-0 min-h-[34px] px-3 py-1 rounded-lg bg-rose-500/25 hover:bg-rose-500/40 active:scale-[0.97] border border-rose-300/70 text-[11px] font-black uppercase tracking-wider text-white inline-flex items-center gap-1.5 transition-all cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${rechecking ? 'animate-spin' : ''}`} />
          <span>{rechecking ? 'Checking' : 'Retry'}</span>
        </button>
      </div>
    </div>
  );
}
