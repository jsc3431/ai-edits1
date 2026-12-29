// 以橫向墨跡投影找出整張譜的每一行，裁切放大後逐行辨識。找不到可靠的分行時回傳 null，由呼叫端改掃整張。

async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.crossOrigin = "anonymous";
  await new Promise<void>((res, rej) => {
    img.onload = () => res();
    img.onerror = () => rej(new Error("load"));
    img.src = src;
  });
  return img;
}

interface Band {
  top: number;
  bottom: number;
}

function findBands(rowInk: Float32Array): Band[] {
  const h = rowInk.length;
  const runs: Band[] = [];
  let start = -1;
  for (let y = 0; y < h; y++) {
    const ink = rowInk[y] > 0.012;
    if (ink && start < 0) start = y;
    if (!ink && start >= 0) {
      runs.push({ top: start, bottom: y });
      start = -1;
    }
  }
  if (start >= 0) runs.push({ top: start, bottom: h });
  const solid = runs.filter((r) => r.bottom - r.top >= 2);
  if (solid.length < 2) return solid;

  const heights = solid.map((r) => r.bottom - r.top).sort((a, b) => a - b);
  const median = heights[Math.floor(heights.length / 2)];
  const gapMin = Math.max(4, median * 1.0);

  const merged: Band[] = [{ ...solid[0] }];
  for (let i = 1; i < solid.length; i++) {
    const last = merged[merged.length - 1];
    if (solid[i].top - last.bottom < gapMin) last.bottom = solid[i].bottom;
    else merged.push({ ...solid[i] });
  }
  const bandHeights = merged.map((b) => b.bottom - b.top).sort((a, b) => a - b);
  const bandMedian = bandHeights[Math.floor(bandHeights.length / 2)];
  return merged.filter((b) => b.bottom - b.top >= bandMedian * 0.5);
}

export async function splitLines(dataUrl: string): Promise<string[] | null> {
  const img = await loadImage(dataUrl);
  const probeW = Math.min(700, img.width);
  const probeScale = probeW / img.width;
  const probeH = Math.max(1, Math.round(img.height * probeScale));
  const probe = document.createElement("canvas");
  probe.width = probeW;
  probe.height = probeH;
  const pctx = probe.getContext("2d");
  if (!pctx) return null;
  pctx.drawImage(img, 0, 0, probeW, probeH);
  const px = pctx.getImageData(0, 0, probeW, probeH).data;

  const rowInk = new Float32Array(probeH);
  for (let y = 0; y < probeH; y++) {
    let dark = 0;
    for (let x = 0; x < probeW; x++) if (px[(y * probeW + x) * 4] < 110) dark++;
    rowInk[y] = dark / probeW;
  }

  const bands = findBands(rowInk);
  if (bands.length < 2 || bands.length > 14) return null;

  const out: string[] = [];
  const maxW = 2600;
  for (const band of bands) {
    const top = band.top / probeScale;
    const bottom = band.bottom / probeScale;
    const pad = Math.max(12, (bottom - top) * 0.3);
    const sy = Math.max(0, Math.floor(top - pad));
    const sh = Math.min(img.height - sy, Math.ceil(bottom - top + pad * 2));
    const scale = Math.min(1.6, maxW / img.width);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.max(1, Math.round(sh * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(img, 0, sy, img.width, sh, 0, 0, canvas.width, canvas.height);
    out.push(canvas.toDataURL("image/jpeg", 0.92));
  }
  return out;
}
