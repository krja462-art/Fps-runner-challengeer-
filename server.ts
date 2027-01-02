import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CITY_GLB_DRIVE_URL =
  'https://drive.usercontent.google.com/download?id=1xmUeC90nyOZTiRgYqLvBH26ZxIu5zj2y&export=download&confirm=t';
const BUNDLED_CITY_GLB_PATH = path.join(__dirname, 'public', 'assets', 'city.glb');
const CITY_GLB_CACHE_PATH = '/tmp/rgm-new-city.glb';
const CITY_GLB_TEMP_PATH = '/tmp/rgm-new-city.glb.part';
const MIN_CITY_GLB_BYTES = 30_000_000;
/** Keep every chunk well under Cloud Run's 32 MiB single HTTP response limit. */
const CITY_GLB_CHUNK_BYTES = 4 * 1024 * 1024;

let pendingCityDownload: Promise<string> | null = null;

async function isValidCachedCityGlb(filePath: string): Promise<boolean> {
  try {
    const stat = await fsp.stat(filePath);
    if (stat.size < MIN_CITY_GLB_BYTES) return false;
    const handle = await fsp.open(filePath, 'r');
    try {
      const header = Buffer.alloc(4);
      await handle.read(header, 0, 4, 0);
      return header.readUInt32LE(0) === 0x46546c67;
    } finally {
      await handle.close();
    }
  } catch {
    return false;
  }
}

async function downloadAndCacheCityGlb(): Promise<string> {
  if (await isValidCachedCityGlb(BUNDLED_CITY_GLB_PATH)) {
    return BUNDLED_CITY_GLB_PATH;
  }
  if (await isValidCachedCityGlb(CITY_GLB_CACHE_PATH)) {
    return CITY_GLB_CACHE_PATH;
  }

  const upstream = await fetch(CITY_GLB_DRIVE_URL, { redirect: 'follow' });
  if (!upstream.ok || !upstream.body) {
    throw new Error(`Upstream new city.glb download failed (HTTP ${upstream.status})`);
  }

  const writeStream = fs.createWriteStream(CITY_GLB_TEMP_PATH);
  await pipeline(Readable.fromWeb(upstream.body as Parameters<typeof Readable.fromWeb>[0]), writeStream);

  if (!(await isValidCachedCityGlb(CITY_GLB_TEMP_PATH))) {
    await fsp.rm(CITY_GLB_TEMP_PATH, { force: true });
    throw new Error('Downloaded new city.glb failed glTF binary validation');
  }

  await fsp.rename(CITY_GLB_TEMP_PATH, CITY_GLB_CACHE_PATH);
  return CITY_GLB_CACHE_PATH;
}

function ensureCityGlbFile(): Promise<string> {
  if (!pendingCityDownload) {
    pendingCityDownload = downloadAndCacheCityGlb().finally(() => {
      pendingCityDownload = null;
    });
  }
  return pendingCityDownload;
}

async function handleCityGlbMetaRequest(_req: Request, res: Response): Promise<void> {
  try {
    const glbPath = await ensureCityGlbFile();
    const stat = await fsp.stat(glbPath);
    const totalBytes = stat.size;
    const chunkSize = CITY_GLB_CHUNK_BYTES;
    const chunkCount = Math.ceil(totalBytes / chunkSize);
    res.status(200);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.json({ totalBytes, chunkSize, chunkCount });
  } catch (err) {
    console.error('[CityGLB Proxy] Meta error:', err);
    if (!res.headersSent) {
      res.status(502).json({ error: 'Failed to prepare new city.glb metadata' });
    }
  }
}

async function handleCityGlbChunkRequest(req: Request, res: Response): Promise<void> {
  try {
    const glbPath = await ensureCityGlbFile();
    const stat = await fsp.stat(glbPath);
    const totalBytes = stat.size;
    const chunkCount = Math.ceil(totalBytes / CITY_GLB_CHUNK_BYTES);
    const index = Number.parseInt(String(req.params.index ?? ''), 10);

    if (!Number.isInteger(index) || index < 0 || index >= chunkCount) {
      res.status(400).json({ error: `Invalid chunk index: ${req.params.index}` });
      return;
    }

    const start = index * CITY_GLB_CHUNK_BYTES;
    const end = Math.min(totalBytes - 1, start + CITY_GLB_CHUNK_BYTES - 1);
    const contentLength = end - start + 1;

    res.status(200);
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Length', String(contentLength));
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    if (req.method === 'HEAD') {
      res.end();
      return;
    }

    const stream = fs.createReadStream(glbPath, { start, end });
    stream.on('error', (err) => {
      console.error('[CityGLB Proxy] Chunk stream error:', err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Failed to stream city GLB chunk' });
      } else {
        res.destroy(err);
      }
    });
    stream.pipe(res);
  } catch (err) {
    console.error('[CityGLB Proxy] Chunk error:', err);
    if (!res.headersSent) {
      res.status(502).json({ error: 'Failed to stream city GLB chunk' });
    }
  }
}

async function handleCityGlbRequest(req: Request, res: Response): Promise<void> {
  try {
    const glbPath = await ensureCityGlbFile();
    const stat = await fsp.stat(glbPath);
    res.status(200);
    res.setHeader('Content-Type', 'model/gltf-binary');
    res.setHeader('Content-Length', String(stat.size));
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    if (req.method === 'HEAD') {
      res.end();
      return;
    }

    const stream = fs.createReadStream(glbPath);
    stream.on('error', (err) => {
      console.error('[CityGLB Proxy] Stream error:', err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Failed to stream city GLB' });
      } else {
        res.destroy(err);
      }
    });
    stream.pipe(res);
  } catch (err) {
    console.error('[CityGLB Proxy] Error:', err);
    if (!res.headersSent) {
      res.status(502).json({ error: 'Failed to fetch new city.glb from source' });
    }
  }
}

async function startServer(): Promise<void> {
  const app = express();
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  app.get('/api/city-glb/meta', (req, res) => {
    void handleCityGlbMetaRequest(req, res);
  });
  app.get('/api/city-glb/chunk/:index', (req, res) => {
    void handleCityGlbChunkRequest(req, res);
  });
  app.head('/api/city-glb/chunk/:index', (req, res) => {
    void handleCityGlbChunkRequest(req, res);
  });
  app.get('/api/city-glb', (req, res) => {
    void handleCityGlbRequest(req, res);
  });
  app.head('/api/city-glb', (req, res) => {
    void handleCityGlbRequest(req, res);
  });

  app.get('/assets/*.glb', (req, res, next) => {
    res.setHeader('Content-Type', 'model/gltf-binary');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          if (filePath.toLowerCase().endsWith('.glb')) {
            res.setHeader('Content-Type', 'model/gltf-binary');
            res.setHeader('Cache-Control', 'public, max-age=86400');
            res.setHeader('X-Content-Type-Options', 'nosniff');
          }
        },
      }),
    );
    app.get('*', (req, res) => {
      if (req.path.startsWith('/assets/')) {
        res.status(404).end();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
    // Pre-warm full-resolution new city.glb in /tmp cache without blocking server startup
    void ensureCityGlbFile().catch((err) => {
      console.warn('[CityGLB Proxy] Background pre-warm failed:', err);
    });
  });
}

void startServer();
