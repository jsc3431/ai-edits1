const MAX_SIDE = 2200;

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("image"));
    };
    img.src = url;
  });
}

/**
 * soft: keeps anti-aliased grey edges (reads best for text recognisers)
 * bw:   hard black/white
 * none: no background removal, only the adjustments below
 */
export type CleanMode = "soft" | "bw" | "none";

export interface PhotoAdjust {
  /** -100..100, 0 = unchanged */
  brightness: number;
  /** -100..100, 0 = unchanged */
  contrast: number;
  /** 0..200, 100 = original colour, 0 = grey. Only affects mode "none" (the other modes are grey already). */
  saturation: number;
  invert: boolean;
}

export const DEFAULT_ADJUST: PhotoAdjust = { brightness: 0, contrast: 0, saturation: 100, invert: false };

/**
 * Removes paper colour and shadows from a photographed score (modes soft/bw), then applies
 * brightness, contrast, colour and invert adjustments.
 * strength is 0..100; higher keeps fainter marks but also more paper noise.
 */
export async function cleanScorePhoto(
  file: File,
  strength: number,
  mode: CleanMode = "soft",
  adjust: PhotoAdjust = DEFAULT_ADJUST,
): Promise<Blob> {
  const img = await loadImage(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("canvas");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;

  const contrastFactor = 1 + Math.min(100, Math.max(-100, adjust.contrast)) / 100;
  const brightnessShift = Math.min(100, Math.max(-100, adjust.brightness)) * 2.55;
  const sat = Math.min(200, Math.max(0, adjust.saturation)) / 100;
  const tone = (v: number) => {
    const t = (v - 128) * contrastFactor + 128 + brightnessShift;
    const c = t < 0 ? 0 : t > 255 ? 255 : t;
    return adjust.invert ? 255 - c : c;
  };

  if (mode === "none") {
    for (let p = 0; p < px.length; p += 4) {
      const r = px[p];
      const g = px[p + 1];
      const b = px[p + 2];
      const lum = (r * 299 + g * 587 + b * 114) / 1000;
      px[p] = tone(lum + (r - lum) * sat);
      px[p + 1] = tone(lum + (g - lum) * sat);
      px[p + 2] = tone(lum + (b - lum) * sat);
      px[p + 3] = 255;
    }
    ctx.putImageData(data, 0, 0);
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("blob"))), "image/png");
    });
  }

  const gray = new Uint8Array(w * h);
  for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
    gray[i] = (px[p] * 299 + px[p + 1] * 587 + px[p + 2] * 114) / 1000;
  }

  const stride = w + 1;
  const integral = new Uint32Array(stride * (h + 1));
  for (let y = 0; y < h; y++) {
    let rowSum = 0;
    for (let x = 0; x < w; x++) {
      rowSum += gray[y * w + x];
      integral[(y + 1) * stride + (x + 1)] = integral[y * stride + (x + 1)] + rowSum;
    }
  }

  const radius = Math.max(10, Math.round(Math.min(w, h) / 30));
  const s = Math.min(100, Math.max(0, strength)) / 100;
  // Higher strength lowers the darkness threshold so fainter marks are kept.
  const ratio = 0.34 - s * 0.31;
  const minDrop = 6;
  const whitePoint = 0.78 + s * 0.2;
  const blackPoint = 0.55 - s * 0.15;

  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - radius);
    const y1 = Math.min(h, y + radius + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(w, x + radius + 1);
      const area = (x1 - x0) * (y1 - y0);
      const sum = integral[y1 * stride + x1] - integral[y0 * stride + x1] - integral[y1 * stride + x0] + integral[y0 * stride + x0];
      const mean = sum / area;
      const g = gray[y * w + x];
      let v: number;
      if (mode === "bw") {
        const ink = mean - g > Math.max(minDrop, mean * ratio);
        v = ink ? 0 : 255;
      } else {
        const n = mean > 1 ? g / mean : 1;
        const t = (n - blackPoint) / (whitePoint - blackPoint);
        v = Math.round(255 * Math.min(1, Math.max(0, t)));
      }
      const out = tone(v);
      const p = (y * w + x) * 4;
      px[p] = out;
      px[p + 1] = out;
      px[p + 2] = out;
      px[p + 3] = 255;
    }
  }
  ctx.putImageData(data, 0, 0);

  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("blob"))), "image/png");
  });
}
