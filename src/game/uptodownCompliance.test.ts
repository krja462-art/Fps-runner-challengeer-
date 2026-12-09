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

test('configure-android.mjs injects debuggable false and signingConfig strictly inside buildTypes.release (never signingConfigs.release)', async () => {
  const os = await import('node:os');
  const { execFileSync } = await import('node:child_process');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rgm-android-test-'));
  try {
    const appDir = path.join(tmpDir, 'android', 'app');
    const resValuesDir = path.join(appDir, 'src', 'main', 'res', 'values');
    const javaPkgDir = path.join(appDir, 'src', 'main', 'java', 'com', 'rgmstudio', 'runnerground');
    fs.mkdirSync(resValuesDir, { recursive: true });
    fs.mkdirSync(javaPkgDir, { recursive: true });
    fs.writeFileSync(
      path.join(javaPkgDir, 'MainActivity.java'),
      `package com.rgmstudio.runnerground;\nimport com.getcapacitor.BridgeActivity;\npublic class MainActivity extends BridgeActivity {}\n`,
      'utf8',
    );
    fs.writeFileSync(
      path.join(appDir, 'src', 'main', 'AndroidManifest.xml'),
      `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <application android:label="RGM">
        <activity android:name=".MainActivity" />
    </application>
</manifest>`,
      'utf8',
    );
    fs.writeFileSync(
      path.join(resValuesDir, 'styles.xml'),
      `<resources><style name="AppTheme.NoActionBar" parent="Theme.AppCompat.NoActionBar"></style></resources>`,
      'utf8',
    );
    fs.writeFileSync(
      path.join(appDir, 'build.gradle'),
      `android {
    defaultConfig {
        versionCode 1
        versionName "1.0"
    }
    buildTypes {
        release {
            minifyEnabled false
        }
    }
}
`,
      'utf8',
    );

    execFileSync(process.execPath, [path.join(rootDir, 'scripts', 'configure-android.mjs')], {
      cwd: tmpDir,
      stdio: 'pipe',
    });

    const patchedGradle = fs.readFileSync(path.join(appDir, 'build.gradle'), 'utf8');
    const signingIdx = patchedGradle.indexOf('signingConfigs {');
    const buildTypesIdx = patchedGradle.indexOf('buildTypes {');
    const debuggableIdx = patchedGradle.indexOf('debuggable false');
    const signingConfigUseIdx = patchedGradle.indexOf('signingConfig signingConfigs.release');

    assert.ok(signingIdx !== -1 && buildTypesIdx !== -1);
    assert.ok(signingIdx < buildTypesIdx, 'signingConfigs must precede buildTypes');
    assert.ok(
      debuggableIdx > buildTypesIdx,
      'debuggable false MUST be inside buildTypes.release, never inside signingConfigs.release',
    );
    assert.ok(
      signingConfigUseIdx > buildTypesIdx,
      'signingConfig signingConfigs.release MUST be inside buildTypes.release',
    );
    assert.ok(patchedGradle.includes('versionCode 10400'));
    assert.ok(patchedGradle.includes('versionName "1.4.0"'));

    const patchedManifest = fs.readFileSync(path.join(appDir, 'src', 'main', 'AndroidManifest.xml'), 'utf8');
    assert.ok(
      patchedManifest.includes('com.google.android.gms.ads.APPLICATION_ID'),
      'AndroidManifest.xml must declare com.google.android.gms.ads.APPLICATION_ID for AdMob SDK',
    );
    assert.ok(
      patchedManifest.includes('ca-app-pub-5521483172705849~8738745039'),
      'AndroidManifest.xml must default to live RGM AdMob App ID',
    );
    assert.ok(
      patchedManifest.includes('android.permission.RECORD_AUDIO'),
      'AndroidManifest.xml must declare RECORD_AUDIO for live gameplay voice chat',
    );
    assert.ok(
      patchedManifest.includes('com.google.android.gms.permission.AD_ID'),
      'AndroidManifest.xml must declare AD_ID for Android 13+ Google AdMob ad serving',
    );

    const patchedProguard = fs.readFileSync(path.join(appDir, 'proguard-rules.pro'), 'utf8');
    assert.ok(
      patchedProguard.includes('com.getcapacitor.community.admob.**'),
      'proguard-rules.pro must preserve @capacitor-community/admob plugin classes',
    );
    assert.ok(
      patchedProguard.includes('com.google.android.gms.ads.**'),
      'proguard-rules.pro must preserve Google Mobile Ads SDK classes',
    );

    const patchedMainActivity = fs.readFileSync(path.join(javaPkgDir, 'MainActivity.java'), 'utf8');
    assert.ok(
      patchedMainActivity.includes('WindowInsetsControllerCompat'),
      'MainActivity.java must use WindowInsetsControllerCompat for Android 11+ Sticky Immersive mode',
    );
    assert.ok(
      patchedMainActivity.includes('SYSTEM_UI_FLAG_HIDE_NAVIGATION'),
      'MainActivity.java must include legacy SYSTEM_UI_FLAG_HIDE_NAVIGATION fallback',
    );
    assert.ok(
      patchedMainActivity.includes('RESOURCE_AUDIO_CAPTURE'),
      'MainActivity.java must forward WebView audio capture permissions for live voice chat',
    );
    assert.ok(
      patchedMainActivity.includes('OVER_SCROLL_NEVER'),
      'MainActivity.java must disable browser overscroll glow for native APK game feel',
    );
    assert.ok(
      patchedMainActivity.includes('ua.replace("; wv", "")'),
      'MainActivity.java must clean "; wv" from WebView User-Agent for Google OAuth compatibility',
    );
    assert.ok(
      patchedMainActivity.includes('setAcceptThirdPartyCookies(webView, true)'),
      'MainActivity.java must enable third-party cookies for first-time Firebase Google OAuth login',
    );
    assert.ok(
      patchedMainActivity.includes('onReceivedHttpError') && patchedMainActivity.includes('recoverToAppRootIfNeeded'),
      'MainActivity.java must intercept post-login 404 HTTP errors on local Capacitor host and recover to app root',
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

