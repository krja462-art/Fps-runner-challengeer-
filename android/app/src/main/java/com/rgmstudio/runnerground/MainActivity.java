package com.rgmstudio.runnerground;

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
