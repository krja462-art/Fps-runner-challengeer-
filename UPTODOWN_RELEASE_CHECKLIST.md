# RGM - Runner Ground Mobile · Uptodown Release Checklist (v1.4.0)

## Package Identity
- **App Name:** RGM - Runner Ground Mobile
- **Package ID:** `com.rgmstudio.runnerground`
- **Version Name:** `1.4.0`
- **Version Code:** `10400`
- **Min SDK:** API 24 (Android 7.0)
- **Target / Compile SDK:** API 36 (Android 16)
- **Orientation:** Portrait (`singleTask`, Sticky Immersive, Keep Screen On)
- **Input Mode:** Android Touch Only (Swipe Left/Right/Up/Down + Double-Tap Hoverboard)

## GitHub Actions APK Build Setup (`.github/workflows/build-apk.yml`)
Before pushing a permanent Uptodown update, add these **Repository Secrets** under **GitHub → Settings → Secrets and variables → Actions**:
1. `ANDROID_KEYSTORE_BASE64` — Base64 output of your permanent `.jks` release keystore (`base64 -w 0 rgm-release.jks`).
2. `ANDROID_KEYSTORE_PASSWORD` — Keystore store password.
3. `ANDROID_KEY_ALIAS` — Key alias inside the keystore.
4. `ANDROID_KEY_PASSWORD` — Private key password.
5. `ADMOB_APP_ID` *(optional)* — Defaults to the configured live RGM AdMob App ID (`ca-app-pub-5521483172705849~8738745039`).
6. `VITE_ADMOB_REWARDED_ID`, `VITE_ADMOB_INTERSTITIAL_ID`, `VITE_ADMOB_BANNER_ID`, `VITE_ADMOB_TEST_MODE` *(optional)* — AdMob unit overrides.

> Keep a safe offline backup of your `.jks` keystore and passwords. Uptodown rejects future APK updates signed with a different certificate.

## Build & Download Artifact
1. Push to `main` (or trigger **Actions → Build Uptodown Release APK (RGM) → Run workflow**).
2. Download artifact **`RGM-Uptodown-Release-APK-v1.4.0`**.
3. Extract **`RGM-Runner-Ground-Mobile-v1.4.0-release.apk`**.
4. Verify the CI log shows `apksigner verify --verbose` passing (APK Signature Scheme v1, v2, and v3) and `zipalign` verification passing.

## Pre-Upload Uptodown QA Checklist
- [ ] Fresh install on a physical Android phone (no `debuggable` flag, opens straight to RGM splash & login/guest screen).
- [ ] First-time login opens gameplay directly with the **Mobile Control Guide** (touch gestures only, zero PC hints).
- [ ] Swipe Left/Right switches lanes cleanly; Swipe Up jumps/vaults; Swipe Down slides & fast-falls mid-jump; Double-Tap activates Hoverboard shield.
- [ ] Hardware Back button pauses gameplay or closes open modals/shop cleanly.
- [ ] App backgrounding pauses active runs and resumes audio cleanly.
- [ ] Budget Android performance test: stable smooth FPS with adaptive quality governor and low DPR cap (`0.9 / 1.0 / 1.25`).
- [ ] Verify HTTPS-only traffic (`usesCleartextTraffic="false"`, `network_security_config.xml`) and AdMob `APPLICATION_ID` + `AD_ID` permissions present.
- [ ] Store listing ready: custom 512×512 launcher icon (`resources/icon.png`), portrait screenshots (`9:16`), short & full description, Privacy Policy link matching the in-app **Settings → PRIVACY** panel.
- [ ] Upload **`RGM-Runner-Ground-Mobile-v1.4.0-release.apk`** in the **Uptodown Developers Console** and submit for review.
