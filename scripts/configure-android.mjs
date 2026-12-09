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

const APP_VERSION_CODE = 10400;
const APP_VERSION_NAME = '1.4.0';

if (!fs.existsSync(androidDir)) {
  console.error('Android directory not found. Run "npx cap add android" first.');
  process.exit(1);
}

function hasImageMagickConvert() {
  try {
    execFileSync('convert', ['-version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function writeResizedPng(src, dest, sizePx, canResize) {
  if (canResize) {
    try {
      execFileSync(
        'convert',
        [src, '-resize', `${sizePx}x${sizePx}!`, '-strip', `PNG32:${dest}`],
        { stdio: 'ignore' },
      );
      return;
    } catch {
      // Fallback to direct copy below
    }
  }
  fs.copyFileSync(src, dest);
}

// 1. Apply custom RGM App Icon across all Android mipmap launcher folders (full adaptive + round + legacy)
if (fs.existsSync(sourceIconPath)) {
  const canResize = hasImageMagickConvert();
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
    writeResizedPng(sourceIconPath, path.join(targetDir, 'ic_launcher.png'), iconSize, canResize);
    writeResizedPng(
      sourceIconPath,
      path.join(targetDir, 'ic_launcher_round.png'),
      iconSize,
      canResize,
    );
    writeResizedPng(
      sourceIconPath,
      path.join(targetDir, 'ic_launcher_foreground.png'),
      fgSize,
      canResize,
    );
  }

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
    `Applied RGM custom launcher icon to Android mipmap directories (${canResize ? 'resized per density' : 'direct copy'}).`,
  );
} else {
  console.warn('Custom RGM icon not found at:', sourceIconPath);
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

// 3. Configure AndroidManifest.xml for Uptodown compliance (minimal safe permissions, HTTPS-only, hardware acceleration, portrait, vibrate)
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');

  // Ensure portrait orientation on MainActivity
  if (!manifest.includes('android:screenOrientation=')) {
    manifest = manifest.replace(
      /(<activity\b[^>]*android:name="[^"]*MainActivity")/,
      '$1\n            android:screenOrientation="portrait"',
    );
  }

  // Harden <application> attributes for store distribution (no cleartext HTTP, no backup leakage, HW WebGL enabled)
  const appAttrs = [
    ['android:usesCleartextTraffic=', 'android:usesCleartextTraffic="false"'],
    ['android:networkSecurityConfig=', 'android:networkSecurityConfig="@xml/network_security_config"'],
    ['android:allowBackup=', 'android:allowBackup="false"'],
    ['android:hardwareAccelerated=', 'android:hardwareAccelerated="true"'],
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

  // Declare OpenGL ES 2.0+ feature cleanly for store device compatibility
  if (!manifest.includes('android:glEsVersion')) {
    manifest = manifest.replace(
      /<\/manifest>/,
      `    <uses-feature android:glEsVersion="0x00020000" android:required="true" />\n</manifest>`,
    );
  }

  fs.writeFileSync(manifestPath, manifest, 'utf8');
  console.log('Hardened AndroidManifest.xml for Uptodown release & AdMob compliance.');
}

// 4. Configure android/app/build.gradle with semantic versionCode/versionName & production release signing
if (fs.existsSync(appGradlePath)) {
  let gradle = fs.readFileSync(appGradlePath, 'utf8');

  gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${APP_VERSION_CODE}`);
  gradle = gradle.replace(/versionName\s+"[^"]*"/, `versionName "${APP_VERSION_NAME}"`);

  // Inject signingConfig & debuggable false strictly inside buildTypes -> release (BEFORE inserting signingConfigs.release!)
  if (!gradle.includes('signingConfig signingConfigs.release')) {
    const buildTypesIdx = gradle.search(/buildTypes\s*\{/);
    if (buildTypesIdx !== -1) {
      const before = gradle.slice(0, buildTypesIdx);
      const after = gradle.slice(buildTypesIdx);
      const patchedAfter = after.replace(
        /(release\s*\{)/,
        `$1\n            debuggable false\n            def ksPath = System.getenv("RGM_KEYSTORE_PATH")\n            if (ksPath != null && file(ksPath).exists()) {\n                signingConfig signingConfigs.release\n            }`,
      );
      gradle = before + patchedAfter;
    }
  }

  if (!/signingConfigs\s*\{/.test(gradle)) {
    const signingBlock = `signingConfigs {
        release {
            def ksPath = System.getenv("RGM_KEYSTORE_PATH")
            if (ksPath != null && file(ksPath).exists()) {
                storeFile file(ksPath)
                storePassword System.getenv("RGM_KEYSTORE_PASSWORD")
                keyAlias System.getenv("RGM_KEY_ALIAS")
                keyPassword System.getenv("RGM_KEY_PASSWORD")
                enableV1Signing true
                enableV2Signing true
            }
        }
    }
    buildTypes {`;
    gradle = gradle.replace(/buildTypes\s*\{/, signingBlock);
  }

  fs.writeFileSync(appGradlePath, gradle, 'utf8');
  console.log(
    `Configured android/app/build.gradle (versionCode=${APP_VERSION_CODE}, versionName=${APP_VERSION_NAME}, release signing).`,
  );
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

// 6. Enable edge-to-edge full-screen mode & cutout support (no black bar on notched phones)
const stylesPath = path.join(resDir, 'values', 'styles.xml');
if (fs.existsSync(stylesPath)) {
  let styles = fs.readFileSync(stylesPath, 'utf8');
  if (!styles.includes('android:windowFullscreen')) {
    styles = styles.replace(
      /(<style name="AppTheme\.NoActionBar"[^>]*>)/,
      `$1\n        <item name="android:windowFullscreen">true</item>\n        <item name="android:statusBarColor">#060913</item>\n        <item name="android:navigationBarColor">#060913</item>`,
    );
    fs.writeFileSync(stylesPath, styles, 'utf8');
    console.log('Enabled full-screen edge-to-edge mode in Android values/styles.xml.');
  }
}

const valuesV28Dir = path.join(resDir, 'values-v28');
fs.mkdirSync(valuesV28Dir, { recursive: true });
const stylesV28Xml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:background">@null</item>
        <item name="android:windowFullscreen">true</item>
        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>
        <item name="android:statusBarColor">#060913</item>
        <item name="android:navigationBarColor">#060913</item>
    </style>
</resources>
`;
fs.writeFileSync(path.join(valuesV28Dir, 'styles.xml'), stylesV28Xml, 'utf8');
console.log('Configured API 28+ edge-to-edge display cutout mode in values-v28/styles.xml.');

// 7. Patch MainActivity.java to enable Android Sticky Immersive Full-Screen mode AND native WebRTC microphone permission support for live gameplay voice chat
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
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.PermissionRequest;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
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

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        applyImmersiveSystemBars();
        configureWebViewForSmoothAudioAndWebGL();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            applyImmersiveSystemBars();
        }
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

    private void configureWebViewForSmoothAudioAndWebGL() {
        if (this.bridge == null || this.bridge.getWebView() == null) return;
        WebView webView = this.bridge.getWebView();
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        webView.setLongClickable(false);
        webView.setOnLongClickListener(v -> true);
        android.webkit.WebSettings settings = webView.getSettings();
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(true);
        // Enable cookies + 3P cookies so first-time Firebase Google OAuth redirect succeeds cleanly on Android WebView
        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.setAcceptCookie(true);
        cookieManager.setAcceptThirdPartyCookies(webView, true);
        // Strip "; wv" token so Google OAuth redirect flows are accepted cleanly inside Android APK
        String ua = settings.getUserAgentString();
        if (ua != null && ua.contains("; wv")) {
            settings.setUserAgentString(ua.replace("; wv", ""));
        }
        // Intercept any local Capacitor 404 (e.g. post-OAuth callback landing on a non-root path) and route cleanly to app root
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
                    String path = uri != null && uri.getPath() != null ? uri.getPath() : "";
                    if (status == 404 && (isLocalAppHost(uri) || path.contains("/__/auth/"))) {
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
  console.log('Enabled Sticky Immersive mode, WebGL hardware layer & live voice-chat mic permissions in MainActivity.java.');
}

console.log('Uptodown-compliant Android Capacitor configuration complete.');
