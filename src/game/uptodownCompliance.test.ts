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
    fs.mkdirSync(resValuesDir, { recursive: true });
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
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

