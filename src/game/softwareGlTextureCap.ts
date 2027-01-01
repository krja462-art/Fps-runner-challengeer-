import * as THREE from 'three';

export const DEFAULT_SOFTWARE_GL_MAX_TEX_DIM = 256;

export interface ScaledImageDimensions {
  width: number;
  height: number;
  resized: boolean;
}

/**
 * Computes aspect-preserving dimensions capped to `maxDim` without ever upscaling.
 */
export function computeCappedTextureDimensions(
  srcWidth: number,
  srcHeight: number,
  maxDim = DEFAULT_SOFTWARE_GL_MAX_TEX_DIM,
): ScaledImageDimensions {
  const w = Math.max(0, Math.floor(srcWidth));
  const h = Math.max(0, Math.floor(srcHeight));
  const cap = Math.max(16, Math.floor(maxDim));
  if (w === 0 || h === 0) {
    return { width: w, height: h, resized: false };
  }
  const longest = Math.max(w, h);
  if (longest <= cap) {
    return { width: w, height: h, resized: false };
  }
  const scale = cap / longest;
  return {
    width: Math.max(1, Math.round(w * scale)),
    height: Math.max(1, Math.round(h * scale)),
    resized: true,
  };
}

function getSourceDimensions(img: unknown): { width: number; height: number } | null {
  if (!img || typeof img !== 'object') return null;
  const candidate = img as {
    width?: number;
    height?: number;
    naturalWidth?: number;
    naturalHeight?: number;
  };
  const width = candidate.naturalWidth || candidate.width || 0;
  const height = candidate.naturalHeight || candidate.height || 0;
  if (width > 0 && height > 0) {
    return { width, height };
  }
  return null;
}

/**
 * Shrinks oversized GLB textures in place for CPU software-WebGL renderers (e.g. SwiftShader)
 * to avoid multi-hundred-MB decoded RGBA + mipmap OOM spikes while leaving hardware GPUs untouched.
 */
export function downscaleTexturesForSoftwareGl(
  textures: Iterable<THREE.Texture>,
  maxDim = DEFAULT_SOFTWARE_GL_MAX_TEX_DIM,
): number {
  if (typeof document === 'undefined') return 0;
  let resizedCount = 0;

  for (const tex of textures) {
    if (!tex) continue;
    const dims = getSourceDimensions(tex.image);
    if (dims) {
      const target = computeCappedTextureDimensions(dims.width, dims.height, maxDim);
      if (target.resized) {
        const canvas = document.createElement('canvas');
        canvas.width = target.width;
        canvas.height = target.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          try {
            ctx.drawImage(tex.image as CanvasImageSource, 0, 0, target.width, target.height);
            const prev = tex.image as { close?: () => void } | null;
            tex.image = canvas;
            if (prev && typeof prev.close === 'function') {
              prev.close();
            }
            resizedCount += 1;
          } catch {
            // Leave original texture intact if drawing fails
          }
        }
      }
    }
    // Disabling mipmaps on SwiftShader cuts an additional 33% CPU backing memory per texture
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 1;
    tex.needsUpdate = true;
  }

  return resizedCount;
}
