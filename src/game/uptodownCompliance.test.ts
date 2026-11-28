import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();

test('capacitor.config.json satisfies Uptodown release security & packaging rules', () => {
  const cap = JSON.parse(fs.readFileSync(path.join(rootDir, 'capacitor.config.json'), 'utf8'));
  assert.equal(cap.appId, 'com.rgmstudio.runnerground');
  assert.ok(!cap.appId.startsWith('com.example.'), 'appId must not use com.example placeholder');
  assert.equal(cap.server?.androidScheme, 'https');
  assert.equal(cap.server?.url, undefined, 'Production APK must never bundle a dev server.url');
  assert.equal(cap.android?.allowMixedContent, false);
  assert.equal(cap.android?.webContentsDebuggingEnabled, false);
});

test('Android configuration script & CI workflow enforce signed non-debuggable Uptodown Release APK', () => {
  const scriptSrc = fs.readFileSync(path.join(rootDir, 'scripts/configure-android.mjs'), 'utf8');
  assert.ok(scriptSrc.includes('android:usesCleartextTraffic="false"'));
  assert.ok(scriptSrc.includes('android.permission.VIBRATE'));
  assert.ok(scriptSrc.includes('network_security_config.xml'));
  assert.ok(scriptSrc.includes('debuggable false'));
  assert.ok(scriptSrc.includes('enableV2Signing true'));

  const workflowSrc = fs.readFileSync(path.join(rootDir, '.github/workflows/build-apk.yml'), 'utf8');
  assert.ok(workflowSrc.includes('assembleRelease'), 'Workflow must build Release APK for Uptodown');
  assert.ok(workflowSrc.includes('apksigner'), 'Workflow must verify APK signature before upload');
  assert.ok(!workflowSrc.includes('assembleDebug'), 'Workflow must not upload Debug APK');
});
