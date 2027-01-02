import test from 'node:test';
import assert from 'node:assert/strict';
import { detectDeviceControlMode } from './deviceControls';

test('classifies desktop PC browsers as desktop even with narrow viewports or laptops', () => {
  assert.equal(
    detectDeviceControlMode({
      isNativeApp: false,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/128.0.0.0 Safari/537.36',
      maxTouchPoints: 0,
      coarsePointer: false,
      hoverNone: false,
    }),
    'desktop',
  );

  assert.equal(
    detectDeviceControlMode({
      isNativeApp: false,
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15',
      maxTouchPoints: 0,
      coarsePointer: false,
      hoverNone: false,
    }),
    'desktop',
  );
});

test('classifies touchscreen Windows/Mac laptop with fine pointer & hover as desktop', () => {
  assert.equal(
    detectDeviceControlMode({
      isNativeApp: false,
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/128.0.0.0',
      maxTouchPoints: 10,
      coarsePointer: false,
      hoverNone: false,
    }),
    'desktop',
  );
});

test('classifies Android/iPhone/iPad/Capacitor and coarse-pointer devices as mobile', () => {
  assert.equal(
    detectDeviceControlMode({
      isNativeApp: true,
      userAgent: 'Mozilla/5.0',
      maxTouchPoints: 5,
      coarsePointer: true,
      hoverNone: true,
    }),
    'mobile',
  );

  assert.equal(
    detectDeviceControlMode({
      isNativeApp: false,
      userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/128.0.0.0 Mobile Safari/537.36',
      maxTouchPoints: 5,
      coarsePointer: true,
      hoverNone: true,
    }),
    'mobile',
  );

  // Landscape phone/tablet wide viewport with coarse pointer
  assert.equal(
    detectDeviceControlMode({
      isNativeApp: false,
      userAgent: 'Mozilla/5.0 (iPad; CPU OS 17_4 like Mac OS X)',
      maxTouchPoints: 5,
      coarsePointer: true,
      hoverNone: true,
    }),
    'mobile',
  );

  // Coarse pointer with hover: none (e.g. touch device emulation)
  assert.equal(
    detectDeviceControlMode({
      isNativeApp: false,
      userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/128.0.0.0',
      maxTouchPoints: 5,
      coarsePointer: true,
      hoverNone: true,
    }),
    'mobile',
  );
});
