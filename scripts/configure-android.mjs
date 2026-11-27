import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const androidDir = path.join(rootDir, 'android');
const resDir = path.join(androidDir, 'app', 'src', 'main', 'res');
const manifestPath = path.join(androidDir, 'app', 'src', 'main', 'AndroidManifest.xml');
const primaryIconPath = path.join(rootDir, 'resources', 'icon.png');
const fallbackIconPath = path.join(
  rootDir,
  'public',
  'assets',
  'aistudio',
  'Gemini_Generated_Image_zbsfoyzbsfoyzbsf_50263013.png',
);
const sourceIconPath = fs.existsSync(primaryIconPath) ? primaryIconPath : fallbackIconPath;

if (!fs.existsSync(androidDir)) {
  console.error('Android directory not found. Run "npx cap add android" first.');
  process.exit(1);
}

// 1. Apply custom RGM App Icon across all Android mipmap launcher folders
if (fs.existsSync(sourceIconPath)) {
  const mipmapDensities = [
    'mipmap-mdpi',
    'mipmap-hdpi',
    'mipmap-xhdpi',
    'mipmap-xxhdpi',
    'mipmap-xxxhdpi',
  ];

  for (const density of mipmapDensities) {
    const targetDir = path.join(resDir, density);
    fs.mkdirSync(targetDir, { recursive: true });
    fs.copyFileSync(sourceIconPath, path.join(targetDir, 'ic_launcher.png'));
    fs.copyFileSync(sourceIconPath, path.join(targetDir, 'ic_launcher_round.png'));
    fs.copyFileSync(sourceIconPath, path.join(targetDir, 'ic_launcher_foreground.png'));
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
  console.log('Applied RGM custom launcher icon to Android mipmap directories.');
} else {
  console.warn('Custom RGM icon not found at:', sourceIconPath);
}

// 2. Configure AndroidManifest.xml for portrait full-screen runner gameplay
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');
  if (!manifest.includes('android:screenOrientation=')) {
    manifest = manifest.replace(
      /(<activity[^>]*android:name="[^"]*MainActivity"[^>]*)/,
      '$1\n            android:screenOrientation="portrait"',
    );
  }
  fs.writeFileSync(manifestPath, manifest, 'utf8');
  console.log('Configured AndroidManifest.xml screenOrientation="portrait".');
}

// 3. Enable immersive full-screen (hide status bar & navigation bar) in styles.xml
const stylesPath = path.join(resDir, 'values', 'styles.xml');
if (fs.existsSync(stylesPath)) {
  let styles = fs.readFileSync(stylesPath, 'utf8');
  if (!styles.includes('android:windowFullscreen')) {
    styles = styles.replace(
      /(<style name="AppTheme\.NoActionBar"[^>]*>)/,
      `$1\n        <item name="android:windowFullscreen">true</item>\n        <item name="android:windowLayoutInDisplayCutoutMode">shortEdges</item>`,
    );
    fs.writeFileSync(stylesPath, styles, 'utf8');
    console.log('Enabled full-screen cutout mode in Android styles.xml.');
  }
}

console.log('Android Capacitor configuration complete.');
