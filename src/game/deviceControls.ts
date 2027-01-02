export type DeviceControlMode = 'mobile' | 'desktop';

export interface DeviceSignals {
  isNativeApp?: boolean;
  userAgent?: string;
  maxTouchPoints?: number;
  coarsePointer?: boolean;
  hoverNone?: boolean;
}

const MOBILE_UA_PATTERN =
  /Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i;

/**
 * Pure device-input classifier so touch phones/tablets ONLY display mobile touch controls
 * (even in wide landscape viewports) and PCs/laptops ONLY display PC keyboard controls
 * (even in narrow browser windows).
 */
export function detectDeviceControlMode(signals: DeviceSignals): DeviceControlMode {
  if (signals.isNativeApp) return 'mobile';
  if (signals.userAgent && MOBILE_UA_PATTERN.test(signals.userAgent)) return 'mobile';
  if (signals.coarsePointer && signals.hoverNone !== false) return 'mobile';
  if ((signals.maxTouchPoints ?? 0) > 1 && signals.coarsePointer) return 'mobile';
  return 'desktop';
}

export function getRuntimeDeviceSignals(): DeviceSignals {
  if (typeof window === 'undefined') {
    return { isNativeApp: false, userAgent: '', maxTouchPoints: 0, coarsePointer: false, hoverNone: false };
  }
  try {
    const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } })
      .Capacitor;
    const isNativeApp = Boolean(cap?.isNativePlatform?.());
    const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
    const maxTouchPoints = typeof navigator !== 'undefined' ? navigator.maxTouchPoints || 0 : 0;
    const coarsePointer = Boolean(window.matchMedia?.('(pointer: coarse)').matches);
    const hoverNone = Boolean(window.matchMedia?.('(hover: none)').matches);
    return {
      isNativeApp,
      userAgent,
      maxTouchPoints,
      coarsePointer,
      hoverNone,
    };
  } catch {
    return { isNativeApp: false, userAgent: '', maxTouchPoints: 0, coarsePointer: false, hoverNone: false };
  }
}

export function getDeviceControlMode(): DeviceControlMode {
  return detectDeviceControlMode(getRuntimeDeviceSignals());
}

export function isMobileControlMode(): boolean {
  return getDeviceControlMode() === 'mobile';
}
