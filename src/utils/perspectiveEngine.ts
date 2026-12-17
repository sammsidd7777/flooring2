export interface Point2D {
  x: number;
  y: number;
}

export type FloorQuad = [Point2D, Point2D, Point2D, Point2D];

export type FitMode = 'wall-to-wall' | 'area-rug';

export interface CarpetRenderParams {
  fitMode: FitMode;
  carpetWidth: number;
  carpetLength: number;
  offsetX: number;
  offsetY: number;
  rotationDeg: number;
  textureScale: number;
  shadowBlend: number;
  opacity: number;
  brightness: number;
  contrast: number;
  quality: 'fast' | 'high';
}

export interface RoomImageBuffer {
  naturalWidth: number;
  naturalHeight: number;
  width: number;
  height: number;
  imageData: ImageData;
  luminance: Float32Array;
  previewDataUrl: string;
}

export interface FloorDetectionResult {
  mask: Uint8Array;
  suggestedQuad: FloorQuad;
  coverageRatio: number;
  confidence: 'good' | 'moderate' | 'low';
}

const ACCEPTED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ACCEPTED_EXTENSIONS = /\.(jpe?g|png|webp)$/i;
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB
const MAX_WORKING_DIMENSION = 1440;

export function validateRoomFile(file: File): string | null {
  const validMime = ACCEPTED_MIME_TYPES.has(file.type);
  const validExt = ACCEPTED_EXTENSIONS.test(file.name);

  if (!validMime && !validExt) {
    return 'Please upload a JPG, PNG, or WEBP room photograph.';
  }
  if (file.size === 0) {
    return 'This image file appears to be empty. Please choose another photo.';
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return 'Image exceeds the 15 MB limit. Please select a smaller photograph.';
  }
  return null;
}

export function computeLuminanceBuffer(imageData: ImageData): Float32Array {
  const { data, width, height } = imageData;
  const lum = new Float32Array(width * height);
  for (let i = 0, p = 0; i < lum.length; i++, p += 4) {
    lum[i] = 0.2126 * data[p] + 0.7152 * data[p + 1] + 0.0722 * data[p + 2];
  }
  return lum;
}

function drawOptimizedImage(img: HTMLImageElement, maxDim = MAX_WORKING_DIMENSION): RoomImageBuffer {
  const naturalWidth = img.naturalWidth || img.width;
  const naturalHeight = img.naturalHeight || img.height;

  if (!naturalWidth || !naturalHeight) {
    throw new Error('Could not read image dimensions.');
  }

  const scale = Math.min(1, maxDim / Math.max(naturalWidth, naturalHeight));
  const width = Math.max(1, Math.round(naturalWidth * scale));
  const height = Math.max(1, Math.round(naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Browser canvas rendering is unavailable.');
  }

  ctx.drawImage(img, 0, 0, width, height);
  const imageData = ctx.getImageData(0, 0, width, height);
  const luminance = computeLuminanceBuffer(imageData);
  const previewDataUrl = canvas.toDataURL('image/jpeg', 0.92);

  return {
    naturalWidth,
    naturalHeight,
    width,
    height,
    imageData,
    luminance,
    previewDataUrl,
  };
}

export async function loadOptimizedRoomFromFile(file: File): Promise<RoomImageBuffer> {
  const validationError = validateRoomFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadHtmlImage(objectUrl);
    return drawOptimizedImage(img);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function loadOptimizedRoomFromUrl(src: string): Promise<RoomImageBuffer> {
  const img = await loadHtmlImage(src);
  return drawOptimizedImage(img);
}

/**
 * Loads a carpet product photograph and optionally rectifies a perspective
 * floor quad from that photo into a flat, orthogonal 512x512 swatch texture.
 */
export async function loadCarpetTexture(src: string, swatchQuad?: FloorQuad): Promise<ImageData> {
  const img = await loadHtmlImage(src);
  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = naturalW;
  srcCanvas.height = naturalH;
  const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
  if (!srcCtx) {
    throw new Error('Could not initialize carpet texture canvas.');
  }
  srcCtx.drawImage(img, 0, 0, naturalW, naturalH);

  if (!swatchQuad) {
    const maxDim = 640;
    const scale = Math.min(1, maxDim / Math.max(naturalW, naturalH));
    const w = Math.max(1, Math.round(naturalW * scale));
    const h = Math.max(1, Math.round(naturalH * scale));
    const outCanvas = document.createElement('canvas');
    outCanvas.width = w;
    outCanvas.height = h;
    const outCtx = outCanvas.getContext('2d', { willReadFrequently: true });
    if (!outCtx) throw new Error('Could not initialize carpet swatch canvas.');
    outCtx.drawImage(srcCanvas, 0, 0, w, h);
    return outCtx.getImageData(0, 0, w, h);
  }

  const srcImgData = srcCtx.getImageData(0, 0, naturalW, naturalH);
  const sData = srcImgData.data;
  const pixelQuad: FloorQuad = [
    { x: swatchQuad[0].x * naturalW, y: swatchQuad[0].y * naturalH },
    { x: swatchQuad[1].x * naturalW, y: swatchQuad[1].y * naturalH },
    { x: swatchQuad[2].x * naturalW, y: swatchQuad[2].y * naturalH },
    { x: swatchQuad[3].x * naturalW, y: swatchQuad[3].y * naturalH },
  ];

  const H = solveUnitSquareHomography(pixelQuad);
  const size = 512;
  const outCanvas = document.createElement('canvas');
  outCanvas.width = size;
  outCanvas.height = size;
  const outCtx = outCanvas.getContext('2d', { willReadFrequently: true });
  if (!outCtx || !H) {
    return srcImgData;
  }

  const outImg = outCtx.createImageData(size, size);
  const oData = outImg.data;
  const maxX = naturalW - 1;
  const maxY = naturalH - 1;

  for (let y = 0; y < size; y++) {
    const v = y / (size - 1);
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1);
      const w = H[6] * u + H[7] * v + H[8];
      if (Math.abs(w) < 1e-6) continue;
      const sx = (H[0] * u + H[1] * v + H[2]) / w;
      const sy = (H[3] * u + H[4] * v + H[5]) / w;

      const ix = Math.min(maxX - 1, Math.max(0, Math.floor(sx)));
      const iy = Math.min(maxY - 1, Math.max(0, Math.floor(sy)));
      const tx = Math.min(1, Math.max(0, sx - ix));
      const ty = Math.min(1, Math.max(0, sy - iy));

      const p00 = (iy * naturalW + ix) * 4;
      const p10 = p00 + 4;
      const p01 = p00 + naturalW * 4;
      const p11 = p01 + 4;

      const w00 = (1 - tx) * (1 - ty);
      const w10 = tx * (1 - ty);
      const w01 = (1 - tx) * ty;
      const w11 = tx * ty;

      const op = (y * size + x) * 4;
      oData[op] = Math.round(sData[p00] * w00 + sData[p10] * w10 + sData[p01] * w01 + sData[p11] * w11);
      oData[op + 1] = Math.round(sData[p00 + 1] * w00 + sData[p10 + 1] * w10 + sData[p01 + 1] * w01 + sData[p11 + 1] * w11);
      oData[op + 2] = Math.round(sData[p00 + 2] * w00 + sData[p10 + 2] * w10 + sData[p01 + 2] * w01 + sData[p11 + 2] * w11);
      oData[op + 3] = 255;
    }
  }

  return outImg;
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image. Please check the file and try again.'));
    img.src = src.startsWith('blob:') || src.startsWith('data:') ? src : encodeURI(src);
  });
}

/**
 * Checks whether a 4-point quadrilateral is strictly convex (same non-zero cross-product
 * sign at every vertex), guaranteeing a fold-free, invertible planar homography.
 */
export function isStrictlyConvexQuad(quad: FloorQuad, minArea = 0.002): boolean {
  let sign = 0;
  let doubleArea = 0;

  for (let i = 0; i < 4; i++) {
    const p0 = quad[i];
    const p1 = quad[(i + 1) % 4];
    const p2 = quad[(i + 2) % 4];

    const dx1 = p1.x - p0.x;
    const dy1 = p1.y - p0.y;
    const dx2 = p2.x - p1.x;
    const dy2 = p2.y - p1.y;
    const cross = dx1 * dy2 - dy1 * dx2;

    if (Math.abs(cross) < 1e-5) return false;
    const currentSign = cross > 0 ? 1 : -1;
    if (sign === 0) sign = currentSign;
    else if (sign !== currentSign) return false;

    doubleArea += p0.x * p1.y - p1.x * p0.y;
  }

  return Math.abs(doubleArea) * 0.5 >= minArea;
}

/**
 * Constrains dragging of a single corner so the quadrilateral stays strictly convex
 * and never twists, folds, or flips the perspective vanishing line inside the floor.
 */
export function constrainConvexCorner(
  currentQuad: FloorQuad,
  cornerIndex: number,
  targetPoint: Point2D,
): FloorQuad {
  const clamped: Point2D = {
    x: Math.min(0.995, Math.max(0.005, targetPoint.x)),
    y: Math.min(0.995, Math.max(0.005, targetPoint.y)),
  };

  const direct: FloorQuad = [...currentQuad] as FloorQuad;
  direct[cornerIndex] = clamped;
  if (isStrictlyConvexQuad(direct)) {
    return direct;
  }

  const start = currentQuad[cornerIndex];
  let low = 0;
  let high = 1;
  let best = start;

  for (let iter = 0; iter < 14; iter++) {
    const mid = (low + high) * 0.5;
    const probe: Point2D = {
      x: start.x + (clamped.x - start.x) * mid,
      y: start.y + (clamped.y - start.y) * mid,
    };
    const testQuad: FloorQuad = [...currentQuad] as FloorQuad;
    testQuad[cornerIndex] = probe;
    if (isStrictlyConvexQuad(testQuad)) {
      best = probe;
      low = mid;
    } else {
      high = mid;
    }
  }

  const result: FloorQuad = [...currentQuad] as FloorQuad;
  result[cornerIndex] = best;
  return result;
}

/**
 * Solves 8-DOF planar homography H mapping unit square (0,0)-(1,0)-(1,1)-(0,1)
 * to destination quad points [p0, p1, p2, p3] in pixel coordinates.
 */
export function solveUnitSquareHomography(dst: FloorQuad): Float64Array | null {
  const src: FloorQuad = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
  ];

  const A: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const sx = src[i].x;
    const sy = src[i].y;
    const dx = dst[i].x;
    const dy = dst[i].y;
    A.push([sx, sy, 1, 0, 0, 0, -dx * sx, -dx * sy, dx]);
    A.push([0, 0, 0, sx, sy, 1, -dy * sx, -dy * sy, dy]);
  }

  const n = 8;
  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(A[col][col]);
    for (let row = col + 1; row < n; row++) {
      const val = Math.abs(A[row][col]);
      if (val > maxVal) {
        maxVal = val;
        pivotRow = row;
      }
    }
    if (maxVal < 1e-10) {
      return null;
    }
    if (pivotRow !== col) {
      const tmp = A[col];
      A[col] = A[pivotRow];
      A[pivotRow] = tmp;
    }
    const pivot = A[col][col];
    for (let j = col; j <= n; j++) {
      A[col][j] /= pivot;
    }
    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = A[row][col];
      if (Math.abs(factor) < 1e-12) continue;
      for (let j = col; j <= n; j++) {
        A[row][j] -= factor * A[col][j];
      }
    }
  }

  const h = new Float64Array(9);
  for (let i = 0; i < 8; i++) {
    h[i] = A[i][8];
  }
  h[8] = 1;
  return h;
}

export function invert3x3(m: Float64Array): Float64Array | null {
  const a = m[0], b = m[1], c = m[2];
  const d = m[3], e = m[4], f = m[5];
  const g = m[6], h = m[7], i = m[8];

  const c00 = e * i - f * h;
  const c01 = -(d * i - f * g);
  const c02 = d * h - e * g;
  const c10 = -(b * i - c * h);
  const c11 = a * i - c * g;
  const c12 = -(a * h - b * g);
  const c20 = b * f - c * e;
  const c21 = -(a * f - c * d);
  const c22 = a * e - b * d;

  const det = a * c00 + b * c01 + c * c02;
  if (Math.abs(det) < 1e-12) return null;
  const invDet = 1 / det;

  return new Float64Array([
    c00 * invDet, c10 * invDet, c20 * invDet,
    c01 * invDet, c11 * invDet, c21 * invDet,
    c02 * invDet, c12 * invDet, c22 * invDet,
  ]);
}

function rgbToLab(r: number, g: number, b: number): [number, number, number] {
  let sr = r / 255;
  let sg = g / 255;
  let sb = b / 255;

  sr = sr > 0.04045 ? Math.pow((sr + 0.055) / 1.055, 2.4) : sr / 12.92;
  sg = sg > 0.04045 ? Math.pow((sg + 0.055) / 1.055, 2.4) : sg / 12.92;
  sb = sb > 0.04045 ? Math.pow((sb + 0.055) / 1.055, 2.4) : sb / 12.92;

  const x = (sr * 0.4124564 + sg * 0.3575761 + sb * 0.1804375) / 0.95047;
  const y = sr * 0.2126729 + sg * 0.7151522 + sb * 0.0721750;
  const z = (sr * 0.0193339 + sg * 0.1191920 + sb * 0.9503041) / 1.08883;

  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const fx = f(x);
  const fy = f(y);
  const fz = f(z);

  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

/**
 * Client-side Color (CIE Lab) + Sobel-Edge region growing for floor estimation.
 */
export function detectFloorRegion(
  room: RoomImageBuffer,
  seedNormalized?: Point2D,
): FloorDetectionResult {
  const analysisW = Math.min(260, room.width);
  const analysisH = Math.max(40, Math.round((room.height / room.width) * analysisW));

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = room.width;
  srcCanvas.height = room.height;
  const srcCtx = srcCanvas.getContext('2d');
  if (!srcCtx) {
    return fallbackDetection(room.width, room.height);
  }
  srcCtx.putImageData(room.imageData, 0, 0);

  const smallCanvas = document.createElement('canvas');
  smallCanvas.width = analysisW;
  smallCanvas.height = analysisH;
  const smallCtx = smallCanvas.getContext('2d', { willReadFrequently: true });
  if (!smallCtx) {
    return fallbackDetection(room.width, room.height);
  }
  smallCtx.drawImage(srcCanvas, 0, 0, analysisW, analysisH);
  const smallData = smallCtx.getImageData(0, 0, analysisW, analysisH).data;

  const total = analysisW * analysisH;
  const L = new Float32Array(total);
  const A = new Float32Array(total);
  const B = new Float32Array(total);

  for (let i = 0, p = 0; i < total; i++, p += 4) {
    const [l, a, b] = rgbToLab(smallData[p], smallData[p + 1], smallData[p + 2]);
    L[i] = l;
    A[i] = a;
    B[i] = b;
  }

  const edges = new Float32Array(total);
  for (let y = 1; y < analysisH - 1; y++) {
    for (let x = 1; x < analysisW - 1; x++) {
      const idx = y * analysisW + x;
      const gx =
        -L[idx - analysisW - 1] + L[idx - analysisW + 1] -
        2 * L[idx - 1] + 2 * L[idx + 1] -
        L[idx + analysisW - 1] + L[idx + analysisW + 1];
      const gy =
        -L[idx - analysisW - 1] - 2 * L[idx - analysisW] - L[idx - analysisW + 1] +
        L[idx + analysisW - 1] + 2 * L[idx + analysisW] + L[idx + analysisW + 1];
      edges[idx] = Math.hypot(gx, gy);
    }
  }

  let seedX: number;
  let seedY: number;

  if (seedNormalized) {
    seedX = Math.min(analysisW - 2, Math.max(1, Math.round(seedNormalized.x * analysisW)));
    seedY = Math.min(analysisH - 2, Math.max(1, Math.round(seedNormalized.y * analysisH)));
  } else {
    const candidates: Array<[number, number]> = [
      [Math.round(analysisW * 0.5), Math.round(analysisH * 0.84)],
      [Math.round(analysisW * 0.38), Math.round(analysisH * 0.82)],
      [Math.round(analysisW * 0.62), Math.round(analysisH * 0.82)],
      [Math.round(analysisW * 0.5), Math.round(analysisH * 0.72)],
    ];
    let bestScore = Infinity;
    seedX = candidates[0][0];
    seedY = candidates[0][1];
    for (const [cx, cy] of candidates) {
      let edgeSum = 0;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const px = Math.min(analysisW - 1, Math.max(0, cx + dx));
          const py = Math.min(analysisH - 1, Math.max(0, cy + dy));
          edgeSum += edges[py * analysisW + px];
        }
      }
      if (edgeSum < bestScore) {
        bestScore = edgeSum;
        seedX = cx;
        seedY = cy;
      }
    }
  }

  let seedL = 0;
  let seedA = 0;
  let seedB = 0;
  let count = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const px = Math.min(analysisW - 1, Math.max(0, seedX + dx));
      const py = Math.min(analysisH - 1, Math.max(0, seedY + dy));
      const idx = py * analysisW + px;
      seedL += L[idx];
      seedA += A[idx];
      seedB += B[idx];
      count++;
    }
  }
  seedL /= count;
  seedA /= count;
  seedB /= count;

  const visited = new Uint8Array(total);
  const region = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const startIdx = seedY * analysisW + seedX;
  queue[tail++] = startIdx;
  visited[startIdx] = 1;
  region[startIdx] = 1;

  const minYFloor = seedNormalized ? Math.floor(analysisH * 0.18) : Math.floor(analysisH * 0.34);
  const maxColorDist = 17.5;
  const maxEdgeBarrier = 36;
  const dx4 = [-1, 1, 0, 0];
  const dy4 = [0, 0, -1, 1];

  while (head < tail) {
    const curr = queue[head++];
    const cx = curr % analysisW;
    const cy = (curr - cx) / analysisW;

    for (let d = 0; d < 4; d++) {
      const nx = cx + dx4[d];
      const ny = cy + dy4[d];
      if (nx < 0 || nx >= analysisW || ny < minYFloor || ny >= analysisH) continue;
      const nIdx = ny * analysisW + nx;
      if (visited[nIdx]) continue;
      visited[nIdx] = 1;

      if (edges[nIdx] > maxEdgeBarrier) continue;

      const dL = L[nIdx] - seedL;
      const dA = A[nIdx] - seedA;
      const dB = B[nIdx] - seedB;
      const dist = Math.sqrt(0.18 * dL * dL + dA * dA + dB * dB);

      const locL = L[nIdx] - L[curr];
      const locA = A[nIdx] - A[curr];
      const locB = B[nIdx] - B[curr];
      const locDist = Math.sqrt(0.35 * locL * locL + locA * locA + locB * locB);

      if (dist <= maxColorDist && locDist <= 9.5) {
        region[nIdx] = 1;
        queue[tail++] = nIdx;
      }
    }
  }

  const dilated = new Uint8Array(total);
  for (let y = 1; y < analysisH - 1; y++) {
    for (let x = 1; x < analysisW - 1; x++) {
      const idx = y * analysisW + x;
      let hit = 0;
      for (let dy = -1; dy <= 1 && !hit; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (region[(y + dy) * analysisW + (x + dx)]) {
            hit = 1;
            break;
          }
        }
      }
      dilated[idx] = hit;
    }
  }
  const closed = new Uint8Array(total);
  let activeCount = 0;
  for (let y = 1; y < analysisH - 1; y++) {
    for (let x = 1; x < analysisW - 1; x++) {
      const idx = y * analysisW + x;
      let all = 1;
      for (let dy = -1; dy <= 1 && all; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dilated[(y + dy) * analysisW + (x + dx)]) {
            all = 0;
            break;
          }
        }
      }
      closed[idx] = all;
      if (all) activeCount++;
    }
  }

  const coverageRatio = activeCount / total;

  let topY = analysisH;
  let bottomY = 0;
  for (let y = 0; y < analysisH; y++) {
    let rowHits = 0;
    for (let x = 0; x < analysisW; x++) {
      if (closed[y * analysisW + x]) rowHits++;
    }
    if (rowHits >= Math.max(6, analysisW * 0.05)) {
      if (y < topY) topY = y;
      if (y > bottomY) bottomY = y;
    }
  }

  let suggestedQuad: FloorQuad;
  let confidence: FloorDetectionResult['confidence'] = 'low';

  if (coverageRatio >= 0.05 && bottomY - topY >= analysisH * 0.1) {
    const span = bottomY - topY;
    const sampleTopY = Math.min(analysisH - 1, Math.round(topY + span * 0.08));
    const sampleBotY = Math.max(0, Math.round(bottomY - span * 0.05));

    const findRowBounds = (rowY: number): [number, number] => {
      let minX = analysisW;
      let maxX = 0;
      for (let y = Math.max(0, rowY - 2); y <= Math.min(analysisH - 1, rowY + 2); y++) {
        for (let x = 0; x < analysisW; x++) {
          if (closed[y * analysisW + x]) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
          }
        }
      }
      if (maxX <= minX) return [Math.round(analysisW * 0.2), Math.round(analysisW * 0.8)];
      return [minX, maxX];
    };

    const [tlX, trX] = findRowBounds(sampleTopY);
    const [blX, brX] = findRowBounds(sampleBotY);

    const clamp01 = (v: number) => Math.min(0.98, Math.max(0.02, v));
    const candidate: FloorQuad = [
      { x: clamp01(tlX / analysisW), y: clamp01(topY / analysisH) },
      { x: clamp01(trX / analysisW), y: clamp01(topY / analysisH) },
      { x: clamp01(brX / analysisW), y: clamp01(bottomY / analysisH) },
      { x: clamp01(blX / analysisW), y: clamp01(bottomY / analysisH) },
    ];
    suggestedQuad = isStrictlyConvexQuad(candidate) ? candidate : defaultFloorQuad();
    confidence = coverageRatio > 0.12 ? 'good' : 'moderate';
  } else {
    suggestedQuad = defaultFloorQuad();
    confidence = 'low';
  }

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = analysisW;
  maskCanvas.height = analysisH;
  const maskCtx = maskCanvas.getContext('2d');
  const fullMask = new Uint8Array(room.width * room.height);

  if (maskCtx) {
    const smallMaskImg = maskCtx.createImageData(analysisW, analysisH);
    for (let i = 0, p = 0; i < total; i++, p += 4) {
      const v = closed[i] ? 255 : 0;
      smallMaskImg.data[p] = v;
      smallMaskImg.data[p + 1] = v;
      smallMaskImg.data[p + 2] = v;
      smallMaskImg.data[p + 3] = 255;
    }
    maskCtx.putImageData(smallMaskImg, 0, 0);

    const upCanvas = document.createElement('canvas');
    upCanvas.width = room.width;
    upCanvas.height = room.height;
    const upCtx = upCanvas.getContext('2d', { willReadFrequently: true });
    if (upCtx) {
      upCtx.filter = 'blur(3px)';
      upCtx.drawImage(maskCanvas, 0, 0, room.width, room.height);
      const upData = upCtx.getImageData(0, 0, room.width, room.height).data;
      for (let i = 0, p = 0; i < fullMask.length; i++, p += 4) {
        fullMask[i] = upData[p];
      }
    }
  }

  return {
    mask: fullMask,
    suggestedQuad,
    coverageRatio,
    confidence,
  };
}

export function defaultFloorQuad(): FloorQuad {
  return [
    { x: 0.22, y: 0.60 },
    { x: 0.78, y: 0.60 },
    { x: 0.94, y: 0.94 },
    { x: 0.06, y: 0.94 },
  ];
}

function fallbackDetection(width: number, height: number): FloorDetectionResult {
  const mask = new Uint8Array(width * height);
  mask.fill(255);
  return {
    mask,
    suggestedQuad: defaultFloorQuad(),
    coverageRatio: 0,
    confidence: 'low',
  };
}

/**
 * Rasterizes an exact polygon clipping mask (normalized points) at working resolution
 * with crisp 1px anti-aliased edge feathering and zero pixel leakage outside.
 */
export function rasterizePolygonMask(
  points: Point2D[],
  width: number,
  height: number,
  featherPx = 1.0,
): Uint8Array {
  const mask = new Uint8Array(width * height);
  if (points.length < 3) {
    return mask;
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return mask;
  }

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);
  if (featherPx > 0) {
    ctx.filter = `blur(${featherPx}px)`;
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(points[0].x * width, points[0].y * height);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i].x * width, points[i].y * height);
  }
  ctx.closePath();
  ctx.fill();

  const data = ctx.getImageData(0, 0, width, height).data;
  for (let i = 0, p = 0; i < mask.length; i++, p += 4) {
    mask[i] = data[p];
  }
  return mask;
}

/**
 * Applies a soft circular brush stroke onto a Uint8Array occlusion mask.
 * value = 0 preserves original furniture/room; value = 255 restores carpet.
 */
export function paintBrushStroke(
  mask: Uint8Array,
  width: number,
  height: number,
  from: Point2D,
  to: Point2D,
  radiusPx: number,
  targetValue: 0 | 255,
): void {
  const x0 = from.x * width;
  const y0 = from.y * height;
  const x1 = to.x * width;
  const y1 = to.y * height;
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(1, Math.ceil(dist / Math.max(2, radiusPx * 0.25)));
  const r2 = radiusPx * radiusPx;

  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const cx = x0 + (x1 - x0) * t;
    const cy = y0 + (y1 - y0) * t;
    const minX = Math.max(0, Math.floor(cx - radiusPx));
    const maxX = Math.min(width - 1, Math.ceil(cx + radiusPx));
    const minY = Math.max(0, Math.floor(cy - radiusPx));
    const maxY = Math.min(height - 1, Math.ceil(cy + radiusPx));

    for (let y = minY; y <= maxY; y++) {
      const dy = y - cy;
      const dy2 = dy * dy;
      const rowOffset = y * width;
      for (let x = minX; x <= maxX; x++) {
        const dx = x - cx;
        const d2 = dx * dx + dy2;
        if (d2 > r2) continue;
        const falloff = 1 - Math.sqrt(d2) / radiusPx;
        const strength = Math.min(1, falloff * 1.4);
        const idx = rowOffset + x;
        mask[idx] = Math.round(mask[idx] * (1 - strength) + targetValue * strength);
      }
    }
  }
}

function wrapRepeat(v: number): number {
  return ((v % 1) + 1) % 1;
}

/**
 * Renders the carpet strictly inside the selected floor polygon using exact
 * 8-DOF planar homography, strict polygon clipping, aspect-ratio preservation,
 * real room shadow/lighting modulation, opacity, and brightness/contrast tuning.
 */
export function renderCarpetComposite(
  targetCanvas: HTMLCanvasElement,
  room: RoomImageBuffer,
  carpet: ImageData,
  quadNormalized: FloorQuad,
  params: CarpetRenderParams,
  options: {
    autoFloorMask?: Uint8Array | null;
    useAutoFloorMask?: boolean;
    polygonMask?: Uint8Array | null;
    brushMask?: Uint8Array | null;
  } = {},
): void {
  const { width, height } = room;
  if (targetCanvas.width !== width || targetCanvas.height !== height) {
    targetCanvas.width = width;
    targetCanvas.height = height;
  }
  const ctx = targetCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return;

  const pixelQuad: FloorQuad = [
    { x: quadNormalized[0].x * width, y: quadNormalized[0].y * height },
    { x: quadNormalized[1].x * width, y: quadNormalized[1].y * height },
    { x: quadNormalized[2].x * width, y: quadNormalized[2].y * height },
    { x: quadNormalized[3].x * width, y: quadNormalized[3].y * height },
  ];

  const H = solveUnitSquareHomography(pixelQuad);
  const Hinv = H ? invert3x3(H) : null;
  if (!Hinv) {
    ctx.putImageData(room.imageData, 0, 0);
    return;
  }

  // Exact polygon clipping mask guarantees zero pixels render outside the selected quad
  const quadClipMask = rasterizePolygonMask(quadNormalized, width, height, 1.0);

  const out = new ImageData(new Uint8ClampedArray(room.imageData.data), width, height);
  const outData = out.data;
  const origData = room.imageData.data;
  const origLum = room.luminance;

  const minX = Math.max(0, Math.floor(Math.min(pixelQuad[0].x, pixelQuad[1].x, pixelQuad[2].x, pixelQuad[3].x)) - 2);
  const maxX = Math.min(width - 1, Math.ceil(Math.max(pixelQuad[0].x, pixelQuad[1].x, pixelQuad[2].x, pixelQuad[3].x)) + 2);
  const minY = Math.max(0, Math.floor(Math.min(pixelQuad[0].y, pixelQuad[1].y, pixelQuad[2].y, pixelQuad[3].y)) - 2);
  const maxY = Math.min(height - 1, Math.ceil(Math.max(pixelQuad[0].y, pixelQuad[1].y, pixelQuad[2].y, pixelQuad[3].y)) + 2);

  const m0 = Hinv[0], m1 = Hinv[1], m2 = Hinv[2];
  const m3 = Hinv[3], m4 = Hinv[4], m5 = Hinv[5];
  const m6 = Hinv[6], m7 = Hinv[7], m8 = Hinv[8];

  const topWidth = Math.hypot(pixelQuad[1].x - pixelQuad[0].x, pixelQuad[1].y - pixelQuad[0].y);
  const botWidth = Math.hypot(pixelQuad[2].x - pixelQuad[3].x, pixelQuad[2].y - pixelQuad[3].y);
  const leftLen = Math.hypot(pixelQuad[3].x - pixelQuad[0].x, pixelQuad[3].y - pixelQuad[0].y);
  const rightLen = Math.hypot(pixelQuad[2].x - pixelQuad[1].x, pixelQuad[2].y - pixelQuad[1].y);
  const avgQuadW = Math.max(1, (topWidth + botWidth) * 0.5);
  const avgQuadH = Math.max(1, (leftLen + rightLen) * 0.5);
  const quadAspect = Math.max(0.4, Math.min(2.5, avgQuadW / avgQuadH));

  let lumSum = 0;
  let lumCount = 0;
  for (let y = minY; y <= maxY; y += 4) {
    for (let x = minX; x <= maxX; x += 4) {
      const idx = y * width + x;
      if (quadClipMask[idx] < 128) continue;
      if (options.useAutoFloorMask && options.autoFloorMask && options.autoFloorMask[idx] < 128) {
        continue;
      }
      lumSum += origLum[idx];
      lumCount++;
    }
  }
  const refFloorLum = Math.max(42, Math.min(220, lumCount > 0 ? lumSum / lumCount : 128));

  const rad = (-params.rotationDeg * Math.PI) / 180;
  const cosR = Math.cos(rad);
  const sinR = Math.sin(rad);

  const cW = carpet.width;
  const cH = carpet.height;
  const cData = carpet.data;
  const cWm1 = cW - 1;
  const cHm1 = cH - 1;
  const texAspect = cW / Math.max(1, cH);

  const isAreaRug = params.fitMode === 'area-rug';
  const halfRugW = Math.max(0.15, Math.min(0.5, params.carpetWidth * 0.5));
  const halfRugL = Math.max(0.15, Math.min(0.5, params.carpetLength * 0.5));
  const shadowStrength = params.shadowBlend / 100;
  const userOpacity = Math.max(0, Math.min(1, params.opacity / 100));
  const brightnessShift = params.brightness * 2.2;
  const contrastFactor = (100 + params.contrast) / 100;
  const highQuality = params.quality === 'high';

  const autoMask = options.useAutoFloorMask ? options.autoFloorMask : null;
  const polyMask = options.polygonMask ?? null;
  const brushMask = options.brushMask ?? null;

  for (let y = minY; y <= maxY; y++) {
    const rowOff = y * width;
    const xM1 = m1 * y + m2;
    const yM4 = m4 * y + m5;
    const wM7 = m7 * y + m8;

    for (let x = minX; x <= maxX; x++) {
      const idx = rowOff + x;

      // Strict polygon clipping first: zero pixels may render outside the polygon
      const clipVal = quadClipMask[idx];
      if (clipVal === 0) continue;

      let maskAlpha = (clipVal / 255) * userOpacity;
      if (autoMask) maskAlpha *= autoMask[idx] / 255;
      if (polyMask) maskAlpha *= polyMask[idx] / 255;
      if (brushMask) maskAlpha *= brushMask[idx] / 255;
      if (maskAlpha <= 0.004) continue;

      const hw = m6 * x + wM7;
      if (hw <= 1e-5) continue;
      const invW = 1 / hw;
      const u = (m0 * x + xM1) * invW;
      const v = (m3 * x + yM4) * invW;

      if (u < -0.005 || u > 1.005 || v < -0.005 || v > 1.005) continue;

      const du = u - 0.5 - params.offsetX;
      const dv = v - 0.5 - params.offsetY;
      const ru = du * cosR - dv * sinR;
      const rv = du * sinR + dv * cosR;

      let tu: number;
      let tv: number;
      let shapeAlpha = 1;

      if (isAreaRug) {
        const dxEdge = halfRugW - Math.abs(ru);
        const dyEdge = halfRugL - Math.abs(rv);
        const minDist = Math.min(dxEdge, dyEdge);

        if (minDist < -0.016) continue;
        if (minDist < 0) {
          const t = 1 + minDist / 0.016;
          const shadowDip = 1 - 0.24 * t * t * maskAlpha;
          const p = idx * 4;
          outData[p] = Math.round(origData[p] * shadowDip);
          outData[p + 1] = Math.round(origData[p + 1] * shadowDip);
          outData[p + 2] = Math.round(origData[p + 2] * shadowDip);
          continue;
        }
        if (minDist < 0.005) {
          shapeAlpha = minDist / 0.005;
        }

        const scaleRug = Math.max(0.5, params.textureScale);
        tu = wrapRepeat((ru / (halfRugW * 2) + 0.5) * (scaleRug > 1.35 ? scaleRug / 1.35 : 1));
        tv = wrapRepeat((rv / (halfRugL * 2) + 0.5) * (scaleRug > 1.35 ? scaleRug / 1.35 : 1));
      } else {
        const repeatU = Math.max(0.5, params.textureScale * quadAspect);
        const repeatV = Math.max(0.5, params.textureScale * texAspect);
        tu = wrapRepeat((ru + 0.5) * repeatU);
        tv = wrapRepeat((rv + 0.5) * repeatV);
      }

      const finalAlpha = shapeAlpha * maskAlpha;
      if (finalAlpha <= 0.004) continue;

      let cr: number;
      let cg: number;
      let cb: number;

      if (highQuality) {
        const fx = tu * cWm1;
        const fy = tv * cHm1;
        const ix = Math.min(cWm1 - 1, Math.max(0, Math.floor(fx)));
        const iy = Math.min(cHm1 - 1, Math.max(0, Math.floor(fy)));
        const tx = fx - ix;
        const ty = fy - iy;
        const p00 = (iy * cW + ix) * 4;
        const p10 = p00 + 4;
        const p01 = p00 + cW * 4;
        const p11 = p01 + 4;
        const w00 = (1 - tx) * (1 - ty);
        const w10 = tx * (1 - ty);
        const w01 = (1 - tx) * ty;
        const w11 = tx * ty;
        cr = cData[p00] * w00 + cData[p10] * w10 + cData[p01] * w01 + cData[p11] * w11;
        cg = cData[p00 + 1] * w00 + cData[p10 + 1] * w10 + cData[p01 + 1] * w01 + cData[p11 + 1] * w11;
        cb = cData[p00 + 2] * w00 + cData[p10 + 2] * w10 + cData[p01 + 2] * w01 + cData[p11 + 2] * w11;
      } else {
        const ix = Math.min(cWm1, Math.max(0, Math.round(tu * cWm1)));
        const iy = Math.min(cHm1, Math.max(0, Math.round(tv * cHm1)));
        const cp = (iy * cW + ix) * 4;
        cr = cData[cp];
        cg = cData[cp + 1];
        cb = cData[cp + 2];
      }

      if (params.brightness !== 0 || params.contrast !== 0) {
        cr = (cr - 128) * contrastFactor + 128 + brightnessShift;
        cg = (cg - 128) * contrastFactor + 128 + brightnessShift;
        cb = (cb - 128) * contrastFactor + 128 + brightnessShift;
      }

      const relLum = origLum[idx] / refFloorLum;
      const clampedRel = Math.max(0.32, Math.min(1.48, relLum));
      const litFactor = 1 + (clampedRel - 1) * shadowStrength;

      const edgeDist = Math.min(u, 1 - u, v, 1 - v);
      const edgeAO = edgeDist < 0.025 ? 0.88 + 0.12 * (edgeDist / 0.025) : 1;

      const p = idx * 4;
      const ambientTint = shadowStrength * 0.08;
      const litR = Math.min(255, Math.max(0, cr * litFactor * edgeAO * (1 - ambientTint) + origData[p] * ambientTint));
      const litG = Math.min(255, Math.max(0, cg * litFactor * edgeAO * (1 - ambientTint) + origData[p + 1] * ambientTint));
      const litB = Math.min(255, Math.max(0, cb * litFactor * edgeAO * (1 - ambientTint) + origData[p + 2] * ambientTint));

      const invA = 1 - finalAlpha;
      outData[p] = Math.round(origData[p] * invA + litR * finalAlpha);
      outData[p + 1] = Math.round(origData[p + 1] * invA + litG * finalAlpha);
      outData[p + 2] = Math.round(origData[p + 2] * invA + litB * finalAlpha);
    }
  }

  ctx.putImageData(out, 0, 0);
}
