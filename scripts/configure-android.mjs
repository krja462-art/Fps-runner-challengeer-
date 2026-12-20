import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const androidDir = path.join(rootDir, 'android');
const appDir = path.join(androidDir, 'app');
const resDir = path.join(appDir, 'src', 'main', 'res');
const manifestPath = path.join(appDir, 'src', 'main', 'AndroidManifest.xml');
const appGradlePath = path.join(appDir, 'build.gradle');
const proguardPath = path.join(appDir, 'proguard-rules.pro');
const primaryIconPath = path.join(rootDir, 'resources', 'icon.png');
const fallbackIconPath = path.join(
  rootDir,
  'public',
  'assets',
  'aistudio',
  'Gemini_Generated_Image_zbsfoyzbsfoyzbsf_50263013.png',
);
const sourceIconPath = fs.existsSync(primaryIconPath) ? primaryIconPath : fallbackIconPath;

const primarySplashPath = path.join(rootDir, 'public', 'assets', 'clean', 'intro_splash.jpg');
const sourceSplashPath = fs.existsSync(primarySplashPath) ? primarySplashPath : sourceIconPath;

const APP_VERSION_CODE = 10400;
const APP_VERSION_NAME = '1.4.0';

if (!fs.existsSync(androidDir)) {
  console.error('Android directory not found. Run "npx cap add android" first.');
  process.exit(1);
}

function detectImageMagickCommand() {
  for (const cmd of ['convert', 'magick']) {
    try {
      execFileSync(cmd, ['-version'], { stdio: 'ignore' });
      return cmd;
    } catch {
      // Try next command
    }
  }
  return null;
}

function isPngFile(filePath) {
  try {
    if (!fs.existsSync(filePath)) return false;
    const fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(8);
    fs.readSync(fd, buf, 0, 8, 0);
    fs.closeSync(fd);
    return buf.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  } catch {
    return false;
  }
}

function writeResizedPng(src, dest, sizePx, imCmd) {
  if (imCmd) {
    try {
      execFileSync(
        imCmd,
        [src, '-resize', `${sizePx}x${sizePx}!`, '-strip', `PNG32:${dest}`],
        { stdio: 'ignore' },
      );
      return;
    } catch {
      // Fallback to direct copy below
    }
  }
  if (isPngFile(src)) {
    fs.copyFileSync(src, dest);
  }
}

function writeAdaptiveForegroundPng(src, dest, canvasSizePx, imCmd) {
  if (imCmd) {
    try {
      // Keep artwork cleanly inside Android's 66% adaptive icon safe zone so circles/squircles never crop the RGM emblem
      const innerPx = Math.max(32, Math.round(canvasSizePx * 0.68));
      execFileSync(
        imCmd,
        [
          src,
          '-resize',
          `${innerPx}x${innerPx}`,
          '-background',
          'none',
          '-gravity',
          'center',
          '-extent',
          `${canvasSizePx}x${canvasSizePx}`,
          '-strip',
          `PNG32:${dest}`,
        ],
        { stdio: 'ignore' },
      );
      return;
    } catch {
      // Fallback to direct copy below
    }
  }
  if (isPngFile(src)) {
    fs.copyFileSync(src, dest);
  }
}

function writeSplashPng(src, dest, widthPx, heightPx, imCmd) {
  if (imCmd) {
    try {
      execFileSync(
        imCmd,
        [
          src,
          '-resize',
          `${widthPx}x${heightPx}^`,
          '-gravity',
          'center',
          '-extent',
          `${widthPx}x${heightPx}`,
          '-strip',
          `PNG24:${dest}`,
        ],
        { stdio: 'ignore' },
      );
      return;
    } catch {
      // Fallback to safe PNG copy below
    }
  }
  // Never copy a JPEG (e.g. intro_splash.jpg) onto a .png path — AAPT2 rejects mismatched PNG signatures
  if (isPngFile(src)) {
    fs.copyFileSync(src, dest);
  } else if (!isPngFile(dest) && isPngFile(sourceIconPath)) {
    fs.copyFileSync(sourceIconPath, dest);
  }
}

const imCmd = detectImageMagickCommand();
const canResize = Boolean(imCmd);

// 1. Apply custom RGM App Icon across all Android mipmap launcher folders (safe-zone adaptive + round + legacy)
if (fs.existsSync(sourceIconPath)) {
  const mipmapSpecs = [
    { density: 'mipmap-mdpi', iconSize: 48, fgSize: 108 },
    { density: 'mipmap-hdpi', iconSize: 72, fgSize: 162 },
    { density: 'mipmap-xhdpi', iconSize: 96, fgSize: 216 },
    { density: 'mipmap-xxhdpi', iconSize: 144, fgSize: 324 },
    { density: 'mipmap-xxxhdpi', iconSize: 192, fgSize: 432 },
  ];

  for (const { density, iconSize, fgSize } of mipmapSpecs) {
    const targetDir = path.join(resDir, density);
    fs.mkdirSync(targetDir, { recursive: true });
    writeResizedPng(sourceIconPath, path.join(targetDir, 'ic_launcher.png'), iconSize, imCmd);
    writeResizedPng(
      sourceIconPath,
      path.join(targetDir, 'ic_launcher_round.png'),
      iconSize,
      imCmd,
    );
    writeAdaptiveForegroundPng(
      sourceIconPath,
      path.join(targetDir, 'ic_launcher_foreground.png'),
      fgSize,
      imCmd,
    );
  }

  // Write Android 8.0+ (API 26+) Adaptive Icon XML definitions so launcher masks frame RGM cleanly
  const adaptiveDir = path.join(resDir, 'mipmap-anydpi-v26');
  fs.mkdirSync(adaptiveDir, { recursive: true });
  const adaptiveIconXml = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
`;
  fs.writeFileSync(path.join(adaptiveDir, 'ic_launcher.xml'), adaptiveIconXml, 'utf8');
  fs.writeFileSync(path.join(adaptiveDir, 'ic_launcher_round.xml'), adaptiveIconXml, 'utf8');

  // Set adaptive icon background color to match RGM deep dark cyber navy (#060913)
  const valuesDir = path.join(resDir, 'values');
  fs.mkdirSync(valuesDir, { recursive: true });
  const bgColorXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#060913</color>
</resources>
`;
  fs.writeFileSync(path.join(valuesDir, 'ic_launcher_background.xml'), bgColorXml, 'utf8');
  console.log(
    `Applied RGM custom adaptive & legacy launcher icons (${canResize ? 'resized with safe-zone inset' : 'direct copy'}).`,
  );
} else {
  console.warn('Custom RGM icon not found at:', sourceIconPath);
}

// 1b. Replace default Capacitor splash screens with custom native RGM splash artwork across portrait densities
if (fs.existsSync(sourceSplashPath)) {
  const splashTargets = [
    { dir: 'drawable', width: 720, height: 1280 },
    { dir: 'drawable-port-mdpi', width: 320, height: 480 },
    { dir: 'drawable-port-hdpi', width: 480, height: 800 },
    { dir: 'drawable-port-xhdpi', width: 720, height: 1280 },
    { dir: 'drawable-port-xxhdpi', width: 960, height: 1600 },
    { dir: 'drawable-port-xxxhdpi', width: 1280, height: 1920 },
  ];
  for (const { dir, width, height } of splashTargets) {
    const targetDir = path.join(resDir, dir);
    fs.mkdirSync(targetDir, { recursive: true });
    writeSplashPng(sourceSplashPath, path.join(targetDir, 'splash.png'), width, height, imCmd);
  }
  console.log(
    `Generated custom RGM native Android splash drawables (${canResize ? 'portrait-cropped per density' : 'direct copy'}).`,
  );
} else {
  console.warn('Custom RGM splash artwork not found at:', sourceSplashPath);
}

// 2. Write strict HTTPS-only Network Security Config (Uptodown / Play Protect security compliance)
const xmlDir = path.join(resDir, 'xml');
fs.mkdirSync(xmlDir, { recursive: true });
const networkSecurityXml = `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <base-config cleartextTrafficPermitted="false">
        <trust-anchors>
            <certificates src="system" />
        </trust-anchors>
    </base-config>
</network-security-config>
`;
fs.writeFileSync(path.join(xmlDir, 'network_security_config.xml'), networkSecurityXml, 'utf8');
console.log('Configured strict HTTPS-only network_security_config.xml.');

// 3. Configure AndroidManifest.xml for Uptodown compliance (game classification, minimal safe permissions, HTTPS-only, hardware acceleration, portrait, vibrate)
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');

  // Ensure portrait orientation, singleTask launchMode & clean keyboard handling on MainActivity
  const activityAttrs = [
    ['android:screenOrientation=', 'android:screenOrientation="portrait"'],
    ['android:launchMode=', 'android:launchMode="singleTask"'],
    ['android:windowSoftInputMode=', 'android:windowSoftInputMode="adjustResize"'],
  ];
  for (const [key, attr] of activityAttrs) {
    if (manifest.includes(key)) {
      manifest = manifest.replace(new RegExp(`${key}"[^"]*"`), attr);
    } else {
      manifest = manifest.replace(
        /(<activity\b[^>]*android:name="[^"]*MainActivity")/,
        `$1\n            ${attr}`,
      );
    }
  }

  // Harden <application> attributes for store distribution (classified as Game, no cleartext HTTP, no backup leakage, HW WebGL & largeHeap enabled)
  const appAttrs = [
    ['android:usesCleartextTraffic=', 'android:usesCleartextTraffic="false"'],
    ['android:networkSecurityConfig=', 'android:networkSecurityConfig="@xml/network_security_config"'],
    ['android:allowBackup=', 'android:allowBackup="false"'],
    ['android:hardwareAccelerated=', 'android:hardwareAccelerated="true"'],
    ['android:isGame=', 'android:isGame="true"'],
    ['android:appCategory=', 'android:appCategory="game"'],
    ['android:largeHeap=', 'android:largeHeap="true"'],
  ];
  for (const [key, attr] of appAttrs) {
    if (manifest.includes(key)) {
      manifest = manifest.replace(new RegExp(`${key}"[^"]*"`), attr);
    } else {
      manifest = manifest.replace(/<application\b/, `<application\n        ${attr}`);
    }
  }

  // Ensure Google AdMob APPLICATION_ID meta-data is present inside <application> (defaults to live RGM AdMob App ID)
  const admobAppId =
    process.env.ADMOB_APP_ID && /^ca-app-pub-\d{16}~\d{10}$/.test(process.env.ADMOB_APP_ID.trim())
      ? process.env.ADMOB_APP_ID.trim()
      : 'ca-app-pub-5521483172705849~8738745039';
  const admobMetaTag = `        <meta-data\n            android:name="com.google.android.gms.ads.APPLICATION_ID"\n            android:value="${admobAppId}" />`;
  if (manifest.includes('com.google.android.gms.ads.APPLICATION_ID')) {
    manifest = manifest.replace(
      /<meta-data\s+android:name="com\.google\.android\.gms\.ads\.APPLICATION_ID"\s+android:value="[^"]*"\s*\/>/,
      admobMetaTag.trim(),
    );
  } else {
    manifest = manifest.replace(/<\/application>/, `${admobMetaTag}\n    </application>`);
  }

  // Ensure strictly minimal required permissions (INTERNET, ACCESS_NETWORK_STATE, VIBRATE, plus RECORD_AUDIO/MODIFY_AUDIO_SETTINGS for live gameplay voice chat)
  const requiredPermissions = [
    'android.permission.INTERNET',
    'android.permission.ACCESS_NETWORK_STATE',
    'android.permission.VIBRATE',
    'android.permission.RECORD_AUDIO',
    'android.permission.MODIFY_AUDIO_SETTINGS',
    'com.google.android.gms.permission.AD_ID',
  ];
  for (const perm of requiredPermissions) {
    if (!manifest.includes(perm)) {
      manifest = manifest.replace(
        /<\/manifest>/,
        `    <uses-permission android:name="${perm}" />\n</manifest>`,
      );
    }
  }

  // Declare hardware features cleanly so Uptodown/Android doesn't exclude tablets or mic-less devices
  if (!manifest.includes('android:glEsVersion')) {
    manifest = manifest.replace(
      /<\/manifest>/,
      `    <uses-feature android:glEsVersion="0x00020000" android:required="true" />\n</manifest>`,
    );
  }
  if (!manifest.includes('android.hardware.microphone')) {
    manifest = manifest.replace(
      /<\/manifest>/,
      `    <uses-feature android:name="android.hardware.microphone" android:required="false" />\n</manifest>`,
    );
  }
  if (!manifest.includes('android.hardware.touchscreen')) {
    manifest = manifest.replace(
      /<\/manifest>/,
      `    <uses-feature android:name="android.hardware.touchscreen" android:required="true" />\n</manifest>`,
    );
  }

  fs.writeFileSync(manifestPath, manifest, 'utf8');
  console.log('Hardened AndroidManifest.xml for Uptodown game release & AdMob compliance.');
}

// 4. Configure android/app/build.gradle with semantic versionCode/versionName & production V1+V2+V3 release signing
if (fs.existsSync(appGradlePath)) {
  let gradle = fs.readFileSync(appGradlePath, 'utf8');

  gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${APP_VERSION_CODE}`);
  gradle = gradle.replace(/versionName\s+"[^"]*"/, `versionName "${APP_VERSION_NAME}"`);
  gradle = gradle.replace(/proguard-android\.txt/g, 'proguard-android-optimize.txt');

  // Ensure Java 21 source/target compatibility sits cleanly inside android {} (never inside nested aaptOptions/defaultConfig)
  if (!/compileOptions\s*\{/.test(gradle)) {
    const anchorRegex = /signingConfigs\s*\{|buildTypes\s*\{/;
    if (anchorRegex.test(gradle)) {
      gradle = gradle.replace(
        anchorRegex,
        (match) =>
          `compileOptions {\n        sourceCompatibility JavaVersion.VERSION_21\n        targetCompatibility JavaVersion.VERSION_21\n    }\n    ${match}`,
      );
    }
  }

  // Inject signingConfig & debuggable false strictly inside buildTypes -> release (BEFORE inserting signingConfigs.release!)
  if (!gradle.includes('signingConfig signingConfigs.release')) {
    const buildTypesIdx = gradle.search(/buildTypes\s*\{/);
    if (buildTypesIdx !== -1) {
      const before = gradle.slice(0, buildTypesIdx);
      const after = gradle.slice(buildTypesIdx);
      const patchedAfter = after.replace(
        /(release\s*\{)/,
        `$1\n            debuggable false\n            def ksPath = System.getenv("RGM_KEYSTORE_PATH")\n            if (ksPath != null && !ksPath.trim().isEmpty() && file(ksPath.trim()).exists()) {\n                signingConfig signingConfigs.release\n            }`,
      );
      gradle = before + patchedAfter;
    }
  }

  if (!/signingConfigs\s*\{/.test(gradle)) {
    const signingBlock = `signingConfigs {
        release {
            def ksPath = System.getenv("RGM_KEYSTORE_PATH")
            if (ksPath != null && !ksPath.trim().isEmpty() && file(ksPath.trim()).exists()) {
                storeFile file(ksPath.trim())
                storePassword System.getenv("RGM_KEYSTORE_PASSWORD")
                keyAlias System.getenv("RGM_KEY_ALIAS")
                keyPassword System.getenv("RGM_KEY_PASSWORD")
                enableV1Signing true
                enableV2Signing true
                enableV3Signing true
            }
        }
    }
    buildTypes {`;
    gradle = gradle.replace(/buildTypes\s*\{/, signingBlock);
  }

  fs.writeFileSync(appGradlePath, gradle, 'utf8');
  console.log(
    `Configured android/app/build.gradle (versionCode=${APP_VERSION_CODE}, versionName=${APP_VERSION_NAME}, Java 21, V1+V2+V3 release signing).`,
  );
}

// 4b. Ensure android/gradle.properties allocates enough heap for AGP 8.13 + AdMob Kotlin release builds
const gradlePropsPath = path.join(androidDir, 'gradle.properties');
if (fs.existsSync(gradlePropsPath)) {
  let props = fs.readFileSync(gradlePropsPath, 'utf8');
  if (/^org\.gradle\.jvmargs=/m.test(props)) {
    props = props.replace(
      /^org\.gradle\.jvmargs=.*$/m,
      'org.gradle.jvmargs=-Xmx2560m -XX:MaxMetaspaceSize=768m -Dfile.encoding=UTF-8',
    );
  } else {
    props += '\norg.gradle.jvmargs=-Xmx2560m -XX:MaxMetaspaceSize=768m -Dfile.encoding=UTF-8\n';
  }
  fs.writeFileSync(gradlePropsPath, props, 'utf8');
}

// 5. Write clean ProGuard rules keeping Capacitor WebView, AdMob Plugin & JS Bridge intact
const proguardRules = `# Keep Capacitor Bridge, AdMob Plugin & Plugin annotations intact for release builds
-keep class com.getcapacitor.** { *; }
-keep class com.getcapacitor.community.admob.** { *; }
-keep class com.google.android.gms.ads.** { *; }
-keep class com.rgmstudio.runnerground.** { *; }
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod
-dontwarn com.getcapacitor.**
-dontwarn com.google.android.gms.ads.**
`;
fs.writeFileSync(proguardPath, proguardRules, 'utf8');

// 6. Enable edge-to-edge full-screen mode, dark obsidian launch theme & cutout support (no white flash or black bar on notched phones)
const stylesPath = path.join(resDir, 'values', 'styles.xml');
if (fs.existsSync(stylesPath)) {
  let styles = fs.readFileSync(stylesPath, 'utf8');
  if (!styles.includes('android:windowFullscreen')) {
    styles = styles.replace(
      /(<style name="AppTheme\.NoActionBar"[^>]*>)/,
      `$1\n        <item name="android:windowBackground">#060913</item>\n        <item name="android:windowFullscreen">true</item>\n        <item name="android:statusBarColor">#060913</item>\n        <item name="android:navigationBarColor">#060913</item>`,
    );
    fs.writeFileSync(stylesPath, styles, 'utf8');
    console.log('Enabled full-screen dark edge-to-edge mode in Android values/styles.xml.');
  }
}

const valuesV28Dir = path.join(resDir, 'values-v28');
fs.mkdirSync(valuesV28Dir, { recursive: true });
const stylesV28Xml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:windowBackground">#060913</item>
        <item name="android:background">@null</item>
        <item name="android:windowFullscreen">true</item>
        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>
        <item name="android:statusBarColor">#060913</item>
        <item name="android:navigationBarColor">#060913</item>
    </style>

    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:background">@drawable/splash</item>
        <item name="android:windowBackground">#060913</item>
        <item name="android:windowFullscreen">true</item>
        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>
        <item name="android:statusBarColor">#060913</item>
        <item name="android:navigationBarColor">#060913</item>
    </style>
</resources>
`;
fs.writeFileSync(path.join(valuesV28Dir, 'styles.xml'), stylesV28Xml, 'utf8');
console.log('Configured API 28+ edge-to-edge display cutout & native launch theme in values-v28/styles.xml.');

// 7. Patch MainActivity.java for AAA native Android game feel: Sticky Immersive mode, FLAG_KEEP_SCREEN_ON, Back-button JS routing, background auto-pause lifecycle, WebGL hardware acceleration & live voice-chat mic permissions
const mainActivityPath = path.join(
  appDir,
  'src',
  'main',
  'java',
  'com',
  'rgmstudio',
  'runnerground',
  'MainActivity.java',
);
if (fs.existsSync(mainActivityPath)) {
  const immersiveMainActivity = `package com.rgmstudio.runnerground;

import android.Manifest;
import android.app.Dialog;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Message;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;
import androidx.activity.OnBackPressedCallback;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebChromeClient;
import com.getcapacitor.BridgeWebViewClient;

public class MainActivity extends BridgeActivity {
    private static final int REQ_RECORD_AUDIO = 4091;
    private PermissionRequest pendingAudioPermissionRequest = null;
    private long lastLocal404RecoveryMs = 0L;
    private Dialog oauthPopupDialog = null;
    private WebView oauthPopupWebView = null;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Bind hardware volume buttons directly to game media audio stream (true native Android game behavior)
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        applyImmersiveSystemBars();
        configureWebViewForSmoothAudioAndWebGL();
        registerNativeBackHandler();
    }

    @Override
    public void onPause() {
        CookieManager.getInstance().flush();
        dispatchJsLifecycleEvent("rgm:app-background");
        super.onPause();
    }

    @Override
    public void onResume() {
        super.onResume();
        applyImmersiveSystemBars();
        dispatchJsLifecycleEvent("rgm:app-foreground");
    }

    @Override
    public void onDestroy() {
        dismissOAuthPopup();
        super.onDestroy();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            applyImmersiveSystemBars();
        }
    }

    private void dispatchJsLifecycleEvent(String eventName) {
        if (this.bridge == null || this.bridge.getWebView() == null) return;
        WebView webView = this.bridge.getWebView();
        webView.post(() -> webView.evaluateJavascript(
                "window.dispatchEvent(new CustomEvent('" + eventName + "'));",
                null
        ));
    }

    private void registerNativeBackHandler() {
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (oauthPopupDialog != null && oauthPopupDialog.isShowing()) {
                    if (oauthPopupWebView != null && oauthPopupWebView.canGoBack()) {
                        oauthPopupWebView.goBack();
                    } else {
                        dismissOAuthPopup();
                    }
                    return;
                }
                if (bridge != null && bridge.getWebView() != null) {
                    WebView webView = bridge.getWebView();
                    webView.post(() -> webView.evaluateJavascript(
                            "(function(){var ev=new CustomEvent('rgm:android-back',{cancelable:true});window.dispatchEvent(ev);return ev.defaultPrevented?'handled':'exit';})();",
                            result -> {
                                if (result != null && result.contains("exit")) {
                                    moveTaskToBack(true);
                                }
                            }
                    ));
                } else {
                    moveTaskToBack(true);
                }
            }
        });
    }

    private boolean isLocalAppHost(Uri uri) {
        if (uri == null) return false;
        String host = uri.getHost();
        return "localhost".equalsIgnoreCase(host) || "127.0.0.1".equals(host);
    }

    private void recoverToAppRootIfNeeded(WebView view) {
        if (view == null || this.bridge == null) return;
        long now = android.os.SystemClock.elapsedRealtime();
        if (now - lastLocal404RecoveryMs < 1200L) return;
        lastLocal404RecoveryMs = now;
        String rootUrl = this.bridge.getLocalUrl();
        if (rootUrl != null && !rootUrl.isEmpty()) {
            view.post(() -> view.loadUrl(rootUrl + "/"));
        }
    }

    private void dismissOAuthPopup() {
        CookieManager.getInstance().flush();
        if (oauthPopupWebView != null) {
            try {
                oauthPopupWebView.stopLoading();
                oauthPopupWebView.loadUrl("about:blank");
                oauthPopupWebView.onPause();
                oauthPopupWebView.removeAllViews();
                oauthPopupWebView.destroy();
            } catch (Exception ignored) {
            }
            oauthPopupWebView = null;
        }
        if (oauthPopupDialog != null) {
            try {
                if (oauthPopupDialog.isShowing()) {
                    oauthPopupDialog.dismiss();
                }
            } catch (Exception ignored) {
            }
            oauthPopupDialog = null;
        }
    }

    private boolean openOAuthPopupWindow(Message resultMsg) {
        if (resultMsg == null || !(resultMsg.obj instanceof WebView.WebViewTransport)) {
            return false;
        }
        dismissOAuthPopup();

        WebView popupWebView = new WebView(MainActivity.this);
        popupWebView.setBackgroundColor(Color.WHITE);
        android.webkit.WebSettings popupSettings = popupWebView.getSettings();
        popupSettings.setJavaScriptEnabled(true);
        popupSettings.setDomStorageEnabled(true);
        popupSettings.setDatabaseEnabled(true);
        popupSettings.setSupportMultipleWindows(true);
        popupSettings.setJavaScriptCanOpenWindowsAutomatically(true);
        String popupUa = popupSettings.getUserAgentString();
        if (popupUa != null && popupUa.contains("; wv")) {
            popupSettings.setUserAgentString(popupUa.replace("; wv", ""));
        }

        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.setAcceptCookie(true);
        cookieManager.setAcceptThirdPartyCookies(popupWebView, true);

        popupWebView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (request == null || request.getUrl() == null) return false;
                String scheme = request.getUrl().getScheme();
                // Keep all HTTPS OAuth redirects inside the popup WebView so window.opener stays intact
                return !("https".equalsIgnoreCase(scheme) || "http".equalsIgnoreCase(scheme));
            }
        });

        popupWebView.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onCloseWindow(WebView window) {
                runOnUiThread(() -> dismissOAuthPopup());
            }
        });

        Dialog dialog = new Dialog(MainActivity.this, android.R.style.Theme_Black_NoTitleBar_Fullscreen);
        dialog.requestWindowFeature(Window.FEATURE_NO_TITLE);

        FrameLayout container = new FrameLayout(MainActivity.this);
        container.setBackgroundColor(Color.parseColor("#060913"));
        container.addView(
                popupWebView,
                new FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.MATCH_PARENT
                )
        );

        TextView closeBtn = new TextView(MainActivity.this);
        closeBtn.setText("✕");
        closeBtn.setTextColor(Color.WHITE);
        closeBtn.setTextSize(18f);
        closeBtn.setGravity(Gravity.CENTER);
        closeBtn.setBackgroundColor(Color.parseColor("#CC0F172A"));
        float density = getResources().getDisplayMetrics().density;
        int btnSize = Math.round(42 * density);
        int margin = Math.round(14 * density);
        FrameLayout.LayoutParams closeParams = new FrameLayout.LayoutParams(btnSize, btnSize);
        closeParams.gravity = Gravity.TOP | Gravity.END;
        closeParams.setMargins(margin, margin, margin, margin);
        closeBtn.setOnClickListener(v -> dismissOAuthPopup());
        container.addView(closeBtn, closeParams);

        dialog.setContentView(container);
        dialog.setCancelable(true);
        dialog.setOnCancelListener(d -> dismissOAuthPopup());
        dialog.setOnDismissListener(d -> {
            CookieManager.getInstance().flush();
            applyImmersiveSystemBars();
        });

        oauthPopupWebView = popupWebView;
        oauthPopupDialog = dialog;
        dialog.show();

        WebView.WebViewTransport transport = (WebView.WebViewTransport) resultMsg.obj;
        transport.setWebView(popupWebView);
        resultMsg.sendToTarget();
        return true;
    }

    private void configureWebViewForSmoothAudioAndWebGL() {
        if (this.bridge == null || this.bridge.getWebView() == null) return;
        WebView webView = this.bridge.getWebView();
        webView.setBackgroundColor(Color.parseColor("#060913"));
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setVerticalScrollBarEnabled(false);
        webView.setHorizontalScrollBarEnabled(false);
        webView.setLongClickable(false);
        webView.setOnLongClickListener(v -> true);
        webView.setHapticFeedbackEnabled(true);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            webView.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, true);
        }
        WebSettings settings = webView.getSettings();
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setSupportMultipleWindows(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        // Enable cookies + 3P cookies so first-time Firebase Google OAuth succeeds cleanly on Android WebView
        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.setAcceptCookie(true);
        cookieManager.setAcceptThirdPartyCookies(webView, true);
        // Strip "; wv" token so Google OAuth popup & redirect flows are accepted cleanly inside Android APK
        String ua = settings.getUserAgentString();
        if (ua != null && ua.contains("; wv")) {
            settings.setUserAgentString(ua.replace("; wv", ""));
        }
        // Intercept any local Capacitor 404 (e.g. non-root subpath on localhost) and route cleanly to app root
        webView.setWebViewClient(new BridgeWebViewClient(this.bridge) {
            @Override
            public void onReceivedHttpError(
                    WebView view,
                    WebResourceRequest request,
                    WebResourceResponse errorResponse
            ) {
                super.onReceivedHttpError(view, request, errorResponse);
                if (request != null && request.isForMainFrame() && errorResponse != null) {
                    int status = errorResponse.getStatusCode();
                    Uri uri = request.getUrl();
                    if (status == 404 && isLocalAppHost(uri)) {
                        recoverToAppRootIfNeeded(view);
                    }
                }
            }

            @Override
            public void onReceivedError(
                    WebView view,
                    WebResourceRequest request,
                    WebResourceError error
            ) {
                super.onReceivedError(view, request, error);
                if (request != null && request.isForMainFrame() && isLocalAppHost(request.getUrl())) {
                    recoverToAppRootIfNeeded(view);
                }
            }
        });
        webView.setWebChromeClient(new BridgeWebChromeClient(this.bridge) {
            @Override
            public boolean onCreateWindow(
                    WebView view,
                    boolean isDialog,
                    boolean isUserGesture,
                    Message resultMsg
            ) {
                return openOAuthPopupWindow(resultMsg);
            }

            @Override
            public void onCloseWindow(WebView window) {
                runOnUiThread(() -> dismissOAuthPopup());
                super.onCloseWindow(window);
            }

            @Override
            public void onPermissionRequest(final PermissionRequest request) {
                if (request == null) return;
                String[] resources = request.getResources();
                boolean wantsAudio = false;
                for (String res : resources) {
                    if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(res)) {
                        wantsAudio = true;
                        break;
                    }
                }
                if (!wantsAudio) {
                    super.onPermissionRequest(request);
                    return;
                }
                runOnUiThread(() -> {
                    if (ContextCompat.checkSelfPermission(
                            MainActivity.this,
                            Manifest.permission.RECORD_AUDIO
                    ) == PackageManager.PERMISSION_GRANTED) {
                        request.grant(request.getResources());
                    } else {
                        if (pendingAudioPermissionRequest != null) {
                            try {
                                pendingAudioPermissionRequest.deny();
                            } catch (Exception ignored) {
                            }
                        }
                        pendingAudioPermissionRequest = request;
                        ActivityCompat.requestPermissions(
                                MainActivity.this,
                                new String[]{Manifest.permission.RECORD_AUDIO},
                                REQ_RECORD_AUDIO
                        );
                    }
                });
            }

            @Override
            public void onPermissionRequestCanceled(final PermissionRequest request) {
                super.onPermissionRequestCanceled(request);
                if (pendingAudioPermissionRequest == request) {
                    pendingAudioPermissionRequest = null;
                }
            }
        });
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_RECORD_AUDIO && pendingAudioPermissionRequest != null) {
            boolean granted = grantResults.length > 0
                    && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            try {
                if (granted) {
                    pendingAudioPermissionRequest.grant(pendingAudioPermissionRequest.getResources());
                } else {
                    pendingAudioPermissionRequest.deny();
                }
            } catch (Exception ignored) {
            }
            pendingAudioPermissionRequest = null;
        }
    }

    @SuppressWarnings("deprecation")
    private void applyImmersiveSystemBars() {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        View decorView = getWindow().getDecorView();
        WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(getWindow(), decorView);
        if (controller != null) {
            controller.setSystemBarsBehavior(
                    WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            );
            controller.hide(WindowInsetsCompat.Type.systemBars());
        }
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
            decorView.setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_FULLSCREEN
            );
        }
    }
}
`;
  fs.writeFileSync(mainActivityPath, immersiveMainActivity, 'utf8');
  console.log('Enabled Sticky Immersive mode, FLAG_KEEP_SCREEN_ON, Back-button handler, background pause lifecycle & live voice-chat mic permissions in MainActivity.java.');
}

console.log('Uptodown-compliant Android Capacitor configuration complete.');
