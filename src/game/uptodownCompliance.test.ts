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
    const resDir = path.join(appDir, 'src', 'main', 'res');
    const resValuesDir = path.join(resDir, 'values');
    const javaPkgDir = path.join(appDir, 'src', 'main', 'java', 'com', 'rgmstudio', 'runnerground');
    fs.mkdirSync(resValuesDir, { recursive: true });
    fs.mkdirSync(javaPkgDir, { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'resources'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'public', 'assets', 'clean'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'resources', 'icon.png'),
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    );
    fs.writeFileSync(path.join(tmpDir, 'public', 'assets', 'clean', 'intro_splash.jpg'), Buffer.from([255, 216, 255]));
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
    assert.ok(
      patchedGradle.includes('enableV3Signing true'),
      'build.gradle must enable APK Signature Scheme v3 alongside v1/v2 for modern Android stores',
    );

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
    assert.ok(
      patchedManifest.includes('android:isGame="true"') &&
        patchedManifest.includes('android:appCategory="game"') &&
        patchedManifest.includes('android:largeHeap="true"'),
      'AndroidManifest.xml must declare game classification and largeHeap for native Android game store QA',
    );
    assert.ok(
      patchedManifest.includes('android.hardware.microphone') &&
        patchedManifest.includes('android:required="false"'),
      'AndroidManifest.xml must mark microphone hardware optional so devices without mics remain compatible',
    );

    // Verify adaptive icon XML and custom native splash drawables are written (no generic Capacitor placeholder)
    const adaptiveIconXmlPath = path.join(resDir, 'mipmap-anydpi-v26', 'ic_launcher.xml');
    assert.ok(
      fs.existsSync(adaptiveIconXmlPath),
      'configure-android.mjs must generate mipmap-anydpi-v26/ic_launcher.xml adaptive icon definition',
    );
    const adaptiveXml = fs.readFileSync(adaptiveIconXmlPath, 'utf8');
    assert.ok(
      adaptiveXml.includes('<adaptive-icon') && adaptiveXml.includes('@mipmap/ic_launcher_foreground'),
      'Adaptive icon XML must reference ic_launcher_foreground',
    );
    assert.ok(
      fs.existsSync(path.join(resDir, 'drawable', 'splash.png')) &&
        fs.existsSync(path.join(resDir, 'drawable-port-xxhdpi', 'splash.png')),
      'configure-android.mjs must generate custom RGM native splash drawables',
    );
    const splashHeader = fs.readFileSync(path.join(resDir, 'drawable', 'splash.png')).subarray(0, 8);
    assert.deepEqual(
      splashHeader,
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      'configure-android.mjs must never write non-PNG (e.g. JPEG) bytes to splash.png',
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
      patchedMainActivity.includes('FLAG_KEEP_SCREEN_ON'),
      'MainActivity.java must keep the screen awake during gameplay runs',
    );
    assert.ok(
      patchedMainActivity.includes('OnBackPressedCallback') &&
        patchedMainActivity.includes('rgm:android-back'),
      'MainActivity.java must route hardware Back button presses to JS gameplay/modal navigation',
    );
    assert.ok(
      patchedMainActivity.includes('rgm:app-background') &&
        patchedMainActivity.includes('rgm:app-foreground'),
      'MainActivity.java must dispatch background/foreground lifecycle events for auto-pause',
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
    assert.ok(
      patchedMainActivity.includes('setSupportMultipleWindows(true)') &&
        patchedMainActivity.includes('onCreateWindow') &&
        patchedMainActivity.includes('openOAuthPopupWindow'),
      'MainActivity.java must support multi-window OAuth popup Dialog preserving window.opener for Google Sign-In inside Android APK',
    );
    assert.ok(
      patchedMainActivity.includes('CookieManager.getInstance().flush()'),
      'MainActivity.java must flush WebView cookies so Google OAuth sessions persist across APK launches',
    );
    assert.ok(
      patchedMainActivity.includes('setVolumeControlStream(AudioManager.STREAM_MUSIC)'),
      'MainActivity.java must bind hardware volume keys to STREAM_MUSIC for true native gaming APK behavior',
    );
    assert.ok(
      patchedMainActivity.includes('RENDERER_PRIORITY_IMPORTANT'),
      'MainActivity.java must elevate WebView renderer priority on Android O+ for smooth 60 FPS gameplay',
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
