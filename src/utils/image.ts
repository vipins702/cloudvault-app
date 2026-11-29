/**
 * Image URL helpers.
 *
 * Vercel Blob serves originals only (often several MB each), which makes a grid of hundreds of tiles
 * janky. On a Vercel deployment we route Blob images through Vercel's Image Optimization endpoint
 * (`/_vercel/image`, configured under `images` in vercel.json) to get small, cached WebP thumbnails.
 * The widths and qualities used here must stay in sync with `images.sizes` / `images.qualities`.
 */

export const THUMB_WIDTH = 384;
export const VIEWER_WIDTH = 1920;

const BLOB_HOST = /\.public\.blob\.vercel-storage\.com$/i;

function canOptimize(src: string): boolean {
  if (!src || typeof window === 'undefined') return false;
  const host = window.location.hostname;
  // /_vercel/image only exists on Vercel deployments, not in `vite` dev or file:// builds.
  if (window.location.protocol === 'file:' || host === 'localhost' || host === '127.0.0.1' || host === '[::1]') return false;
  try {
    return BLOB_HOST.test(new URL(src).hostname);
  } catch {
    return false;
  }
}

export function optimizedImageUrl(src: string, width: number, quality = width <= THUMB_WIDTH ? 70 : 80): string {
  if (!canOptimize(src)) return src;
  return `/_vercel/image?url=${encodeURIComponent(src)}&w=${width}&q=${quality}`;
}

export const thumbUrl = (src: string) => optimizedImageUrl(src, THUMB_WIDTH);
export const viewerUrl = (src: string) => optimizedImageUrl(src, VIEWER_WIDTH);

/** Warm the browser cache for an image (used to preload neighbours in the viewer). */
export function preloadImage(url: string) {
  if (!url || typeof window === 'undefined') return;
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
}
