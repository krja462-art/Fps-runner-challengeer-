export const GLTF_BINARY_MAGIC = 0x46546c67;

export interface FetchGlbOptions {
  /** Friendly asset label for logs/errors (e.g. "cars.glb"). */
  label: string;
  /** Maximum retry attempts across candidate URLs. Defaults to 3. */
  attempts?: number;
  /** Per-attempt network timeout in milliseconds. Defaults to 35000. */
  timeoutMs?: number;
  /** Minimum valid byte length. Defaults to 1024. */
  minBytes?: number;
  /** Optional priority queue slot (lower number runs first). Defaults to 2. */
  priority?: number;
}

interface QueuedTask {
  priority: number;
  run: () => void;
}

const MAX_CONCURRENT_GLB_FETCHES = 3;
let activeGlbFetches = 0;
const glbFetchQueue: QueuedTask[] = [];

function pumpGlbQueue(): void {
  while (activeGlbFetches < MAX_CONCURRENT_GLB_FETCHES && glbFetchQueue.length > 0) {
    glbFetchQueue.sort((a, b) => a.priority - b.priority);
    const next = glbFetchQueue.shift();
    if (!next) break;
    activeGlbFetches += 1;
    next.run();
  }
}

function withGlbConcurrencyLimit<T>(priority: number, task: () => Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    glbFetchQueue.push({
      priority,
      run: () => {
        task()
          .then(resolve, reject)
          .finally(() => {
            activeGlbFetches = Math.max(0, activeGlbFetches - 1);
            pumpGlbQueue();
          });
      },
    });
    pumpGlbQueue();
  });
}

/**
 * Builds ordered candidate URLs for a bundled GLB asset so fetching succeeds whether the app
 * runs at `/`, under a subpath, inside a preview proxy iframe, or inside Capacitor Android.
 */
export function buildGlbCandidateUrls(relOrAbs: string): string[] {
  const candidates: string[] = [];
  const pushUnique = (u: string) => {
    if (u && !candidates.includes(u)) candidates.push(u);
  };

  if (/^https?:\/\//i.test(relOrAbs) || relOrAbs.startsWith('data:') || relOrAbs.startsWith('blob:')) {
    pushUnique(relOrAbs);
    return candidates;
  }

  const cleanRel = relOrAbs.replace(/^\.\//, '').replace(/^\//, '');

  if (typeof window !== 'undefined' && window.location) {
    const baseHref =
      (typeof document !== 'undefined' && document.baseURI) || window.location.href || '';
    if (baseHref) {
      try {
        pushUnique(new URL(relOrAbs, baseHref).toString());
      } catch {
        // Ignore malformed baseURI
      }
    }
    const proto = window.location.protocol;
    if ((proto === 'http:' || proto === 'https:') && window.location.origin) {
      try {
        pushUnique(new URL(`/${cleanRel}`, window.location.origin).toString());
      } catch {
        // Ignore malformed origin
      }
    }
  }

  pushUnique(relOrAbs);
  return candidates;
}

/**
 * Validates that a downloaded ArrayBuffer is a genuine glTF 2.0 binary (`.glb`) file
 * rather than an HTML fallback page or truncated payload.
 */
export function isValidGlbBuffer(buffer: ArrayBuffer, minBytes = 1024): boolean {
  if (!buffer || buffer.byteLength < Math.max(4, minBytes)) return false;
  return new DataView(buffer).getUint32(0, true) === GLTF_BINARY_MAGIC;
}

/**
 * Reliably fetches a `.glb` asset through a bounded priority queue with URL fallback,
 * timeout protection, binary magic validation, and automatic retries so HTTP/1.1 connection
 * limits or transient proxy hiccups never leave models unloaded.
 */
export async function fetchGlbArrayBuffer(
  relOrAbsUrl: string,
  options: FetchGlbOptions,
): Promise<ArrayBuffer> {
  const {
    label,
    attempts = 3,
    timeoutMs = 35_000,
    minBytes = 1024,
    priority = 2,
  } = options;

  const candidates = buildGlbCandidateUrls(relOrAbsUrl);

  return withGlbConcurrencyLimit(priority, async () => {
    let lastError: unknown = new Error(`Failed to fetch ${label}`);

    for (let attempt = 0; attempt < attempts; attempt++) {
      for (let cIdx = 0; cIdx < candidates.length; cIdx++) {
        const url = candidates[cIdx];
        const controller =
          typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timerId =
          controller && typeof globalThis.setTimeout === 'function'
            ? globalThis.setTimeout(() => controller.abort(), timeoutMs)
            : null;
        try {
          const response = await fetch(url, {
            credentials: 'same-origin',
            cache: attempt === 0 ? 'default' : 'no-cache',
            signal: controller?.signal,
          });
          if (!response.ok) {
            throw new Error(`HTTP ${response.status} fetching ${label} (${url})`);
          }
          const ctype = (response.headers.get('content-type') || '').toLowerCase();
          if (ctype.includes('text/html')) {
            throw new Error(`Received HTML instead of binary GLB for ${label} (${url})`);
          }
          const buffer = await response.arrayBuffer();
          if (buffer.byteLength < minBytes) {
            throw new Error(`${label} too small (${buffer.byteLength} bytes from ${url})`);
          }
          const magic = new DataView(buffer).getUint32(0, true);
          if (magic !== GLTF_BINARY_MAGIC) {
            throw new Error(`Invalid ${label} binary header (0x${magic.toString(16)})`);
          }
          return buffer;
        } catch (err) {
          lastError = err;
        } finally {
          if (timerId !== null && typeof globalThis.clearTimeout === 'function') {
            globalThis.clearTimeout(timerId);
          }
        }
      }

      if (attempt < attempts - 1) {
        await new Promise<void>((resolve) =>
          globalThis.setTimeout(resolve, 450 * (attempt + 1)),
        );
      }
    }

    throw lastError instanceof Error ? lastError : new Error(String(lastError));
  });
}
