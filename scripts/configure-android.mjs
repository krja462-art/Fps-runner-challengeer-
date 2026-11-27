import { execFileSync } from 'node:child_process';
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

// 1. Apply custom RGM App Icon across all Android mipmap launcher folders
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

// 2. Configure AndroidManifest.xml for portrait full-screen runner gameplay
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');
  if (!manifest.includes('android:screenOrientation=')) {
    manifest = manifest.replace(
      /(<activity\b[^>]*android:name="[^"]*MainActivity")/,
      '$1\n            android:screenOrientation="portrait"',
    );
  }
  fs.writeFileSync(manifestPath, manifest, 'utf8');
  console.log('Configured AndroidManifest.xml screenOrientation="portrait".');
}

// 3. Enable full-screen mode in values/styles.xml (API 24+ safe) and display cutout mode in values-v28/styles.xml
const stylesPath = path.join(resDir, 'values', 'styles.xml');
if (fs.existsSync(stylesPath)) {
  let styles = fs.readFileSync(stylesPath, 'utf8');
  if (!styles.includes('android:windowFullscreen')) {
    styles = styles.replace(
      /(<style name="AppTheme\.NoActionBar"[^>]*>)/,
      `$1\n        <item name="android:windowFullscreen">true</item>`,
    );
    fs.writeFileSync(stylesPath, styles, 'utf8');
    console.log('Enabled full-screen mode in Android values/styles.xml.');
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
    </style>
</resources>
`;
fs.writeFileSync(path.join(valuesV28Dir, 'styles.xml'), stylesV28Xml, 'utf8');
console.log('Configured API 28+ display cutout mode in values-v28/styles.xml.');

console.log('Android Capacitor configuration complete.');
