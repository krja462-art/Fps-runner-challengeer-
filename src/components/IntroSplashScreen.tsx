import React, { useCallback, useEffect, useRef, useState } from 'react';

interface IntroSplashScreenProps {
  skipSignal?: number;
  onExitStart?: () => void;
  onComplete: () => void;
}

const INTRO_HOLD_MS = 2300;
const INTRO_EXIT_MS = 560;

export function IntroSplashScreen({
  skipSignal = 0,
  onExitStart,
  onComplete,
}: IntroSplashScreenProps) {
  const [imgReady, setImgReady] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const exitStartedRef = useRef(false);
  const completedRef = useRef(false);
  const exitTimerRef = useRef<number>(0);

  const triggerAnimatedExit = useCallback(() => {
    if (exitStartedRef.current) return;
    exitStartedRef.current = true;
    onExitStart?.();
    setExiting(true);
    exitTimerRef.current = window.setTimeout(() => {
      if (!completedRef.current) {
        completedRef.current = true;
        onComplete();
      }
    }, INTRO_EXIT_MS);
  }, [onComplete, onExitStart]);

  // Start the Krafton-style hold timer only AFTER the image is loaded AND painted to screen
  useEffect(() => {
    if (!imgReady) return;

    let raf1 = 0;
    let raf2 = 0;
    let holdTimer = 0;

    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        holdTimer = window.setTimeout(() => {
          triggerAnimatedExit();
        }, INTRO_HOLD_MS);
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.clearTimeout(holdTimer);
    };
  }, [imgReady, triggerAnimatedExit]);

  // Safety fallback in case image decode event stalls
  useEffect(() => {
    const safety = window.setTimeout(() => {
      setImgReady(true);
    }, 5000);
    return () => {
      window.clearTimeout(safety);
      window.clearTimeout(exitTimerRef.current);
    };
  }, []);

  // Trigger animated exit when keyboard skip signal increments
  useEffect(() => {
    if (skipSignal > 0) {
      triggerAnimatedExit();
    }
  }, [skipSignal, triggerAnimatedExit]);

  return (
    <div
      data-testid="intro-splash-screen"
      data-exiting={exiting ? 'true' : 'false'}
      className={`fixed inset-0 w-screen h-screen z-50 flex items-center justify-center overflow-hidden bg-[#020305] transition-all duration-[560ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
        exiting
          ? 'opacity-0 scale-105 -translate-y-3 blur-[3px] pointer-events-none'
          : 'opacity-100 scale-100 translate-y-0 blur-0'
      }`}
    >
      <button
        type="button"
        data-testid="intro-skip-btn"
        aria-label="Continue"
        onClick={triggerAnimatedExit}
        className="relative w-full h-full flex items-center justify-center p-0 border-0 bg-transparent cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
      >
        {!imgFailed ? (
          <div className="relative w-full h-full overflow-hidden flex items-center justify-center">
            <img
              src="/assets/clean/intro_splash.jpg"
              alt="RGM - Runner Ground Mobile"
              referrerPolicy="no-referrer"
              onLoad={() => setImgReady(true)}
              onError={() => {
                setImgFailed(true);
                setImgReady(true);
              }}
              className="w-full h-full object-cover object-center select-none pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#020305]/95 via-[#020305]/55 to-transparent pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col items-center justify-center text-center pointer-events-none select-none px-4"
            >
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.22em] text-slate-200/95 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
                © 2026 RGM STUDIO · ALL RIGHTS RESERVED
              </span>
              <span className="mt-1 text-[9px] sm:text-[10px] font-semibold uppercase tracking-[0.26em] text-cyan-300/85 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
                FIGHT FOR SURVIVAL
              </span>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center text-center px-6 select-none">
            <span className="text-5xl sm:text-7xl font-black tracking-tight text-slate-200">
              RGM
            </span>
            <span className="mt-2 text-sm sm:text-lg font-bold tracking-[0.28em] uppercase text-slate-300">
              RUNNER GROUND MOBILE
            </span>
          </div>
        )}
      </button>
    </div>
  );
}
