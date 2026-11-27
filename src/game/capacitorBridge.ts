import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';

/**
 * Configures native mobile full-screen shell when running inside Capacitor Android/iOS APK.
 * Safely no-ops on standard web browsers.
 */
export async function initCapacitorMobileShell(): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    return;
  }
  try {
    await StatusBar.setOverlaysWebView({ overlay: true });
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.hide();
  } catch {
    // Gracefully ignore on environments where StatusBar plugin is unavailable
  }
}
