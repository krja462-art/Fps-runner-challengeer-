import { useEffect, useState } from 'react';
import { getDeviceControlMode, type DeviceControlMode } from './deviceControls';

/**
 * Reactive hook returning `'mobile'` on touch/mobile/Capacitor devices and `'desktop'` on PCs.
 * Updates cleanly if the user toggles pointer mode (e.g., attaching/detaching a tablet keyboard).
 */
export function useDeviceControlMode(): DeviceControlMode {
  const [mode, setMode] = useState<DeviceControlMode>(() => getDeviceControlMode());

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const coarseMq = window.matchMedia('(pointer: coarse)');
    const hoverMq = window.matchMedia('(hover: none)');
    const sync = () => setMode(getDeviceControlMode());
    sync();
    coarseMq.addEventListener?.('change', sync);
    hoverMq.addEventListener?.('change', sync);
    return () => {
      coarseMq.removeEventListener?.('change', sync);
      hoverMq.removeEventListener?.('change', sync);
    };
  }, []);

  return mode;
}
