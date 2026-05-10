import Phaser from 'phaser';

/**
 * Auto-trims transparent padding from a loaded texture by scanning the alpha
 * channel for the bounding box of opaque pixels, then replacing the texture
 * in-place with a tightly cropped canvas.
 *
 * Why: AI-generated character art often comes with generous transparent
 * padding around the subject. Without trimming, scaling and origin math
 * operate on the *padded* bbox — the visible character ends up smaller than
 * intended and oddly offset within its bounds.
 */
export function trimTexture(scene: Phaser.Scene, key: string, alphaThreshold = 16, padding = 2): void {
  if (!scene.textures.exists(key)) return;
  const tex = scene.textures.get(key);
  const src = tex.getSourceImage() as HTMLImageElement | HTMLCanvasElement;
  const w = (src as HTMLImageElement).width;
  const h = (src as HTMLImageElement).height;
  if (!w || !h) return;

  let canvas: HTMLCanvasElement;
  if (src instanceof HTMLCanvasElement) {
    canvas = src;
  } else {
    canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext('2d');
    if (!c) return;
    c.drawImage(src, 0, 0);
  }
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let imgData: ImageData;
  try {
    imgData = ctx.getImageData(0, 0, w, h);
  } catch {
    // CORS-tainted canvas — give up silently.
    return;
  }
  const data = imgData.data;

  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let y = 0; y < h; y++) {
    const rowStart = y * w * 4;
    for (let x = 0; x < w; x++) {
      const a = data[rowStart + x * 4 + 3];
      if (a > alphaThreshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return; // fully transparent

  minX = Math.max(0, minX - padding);
  minY = Math.max(0, minY - padding);
  maxX = Math.min(w - 1, maxX + padding);
  maxY = Math.min(h - 1, maxY + padding);

  const tw = maxX - minX + 1;
  const th = maxY - minY + 1;
  if (tw === w && th === h) return; // nothing to trim

  // Sanity: if the bbox came out implausibly small (e.g. weird alpha threshold,
  // image not fully decoded), bail out and keep the original.
  if (tw < w * 0.15 || th < h * 0.15) return;

  const trimmed = document.createElement('canvas');
  trimmed.width = tw;
  trimmed.height = th;
  const tctx = trimmed.getContext('2d');
  if (!tctx) return;
  tctx.drawImage(canvas, minX, minY, tw, th, 0, 0, tw, th);

  scene.textures.remove(key);
  scene.textures.addCanvas(key, trimmed);
}
