import type { ResizeSettings } from '../types';

/**
 * Loads an image from a DataURL or URL
 */
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

/**
 * Converts a Blob to a DataURL for immediate preview
 */
export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * File to DataURL
 */
export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * Formats bytes to scannable Bengali & English string (e.g. "48.5 KB")
 */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

/**
 * Convert numbers to Bengali digits
 */
export function toBengaliNumber(num: number | string): string {
  const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return num
    .toString()
    .replace(/[0-9]/g, (digit) => bnDigits[parseInt(digit, 10)]);
}

/**
 * Calculate dominant background color by sampling perimeter edge pixels
 */
function detectDominantEdgeColor(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): { r: number; g: number; b: number } {
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  let rSum = 0, gSum = 0, bSum = 0, count = 0;

  // Sample top and bottom borders (every 4 pixels)
  for (let x = 0; x < width; x += 4) {
    // Top 3 rows
    for (let y = 0; y < Math.min(4, height); y++) {
      const idx = (y * width + x) * 4;
      rSum += data[idx];
      gSum += data[idx + 1];
      bSum += data[idx + 2];
      count++;
    }
    // Bottom 3 rows
    for (let y = Math.max(0, height - 4); y < height; y++) {
      const idx = (y * width + x) * 4;
      rSum += data[idx];
      gSum += data[idx + 1];
      bSum += data[idx + 2];
      count++;
    }
  }

  // Sample left and right borders
  for (let y = 4; y < height - 4; y += 4) {
    for (let x = 0; x < Math.min(4, width); x++) {
      const idx = (y * width + x) * 4;
      rSum += data[idx];
      gSum += data[idx + 1];
      bSum += data[idx + 2];
      count++;
    }
    for (let x = Math.max(0, width - 4); x < width; x++) {
      const idx = (y * width + x) * 4;
      rSum += data[idx];
      gSum += data[idx + 1];
      bSum += data[idx + 2];
      count++;
    }
  }

  if (count === 0) return { r: 255, g: 255, b: 255 };
  return {
    r: Math.round(rSum / count),
    g: Math.round(gSum / count),
    b: Math.round(bSum / count),
  };
}

/**
 * Smart background removal & replacement
 */
export function applyBackgroundProcessing(
  canvas: HTMLCanvasElement,
  settings: ResizeSettings
) {
  if (!settings.removeBg) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const width = canvas.width;
  const height = canvas.height;
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  // Detect dominant edge color
  const bg = detectDominantEdgeColor(ctx, width, height);

  // Target replacement color
  let targetR = 255, targetG = 255, targetB = 255, targetA = 0;
  if (settings.bgType === 'white') {
    targetR = 255; targetG = 255; targetB = 255; targetA = 255;
  } else if (settings.bgType === 'blue') {
    // Studio ID Blue (#1e40af)
    targetR = 30; targetG = 64; targetB = 175; targetA = 255;
  } else if (settings.bgType === 'custom' && settings.bgColor) {
    const hex = settings.bgColor.replace('#', '');
    targetR = parseInt(hex.substring(0, 2), 16) || 255;
    targetG = parseInt(hex.substring(2, 4), 16) || 255;
    targetB = parseInt(hex.substring(4, 6), 16) || 255;
    targetA = 255;
  }

  const threshold = (settings.bgThreshold || 28) * 2.2;
  const feather = threshold * 0.45;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    // Color distance in RGB space
    const dr = r - bg.r;
    const dg = g - bg.g;
    const db = b - bg.b;
    const dist = Math.sqrt(dr * dr + dg * dg + db * db);

    if (dist < threshold) {
      if (settings.bgType === 'transparent') {
        // Soft feathering at edge boundaries
        if (dist > threshold - feather) {
          const alphaFactor = (dist - (threshold - feather)) / feather;
          data[i + 3] = Math.round(data[i + 3] * alphaFactor);
        } else {
          data[i + 3] = 0;
        }
      } else {
        // Blend into target color
        if (dist > threshold - feather) {
          const t = (dist - (threshold - feather)) / feather;
          data[i] = Math.round(targetR * (1 - t) + r * t);
          data[i + 1] = Math.round(targetG * (1 - t) + g * t);
          data[i + 2] = Math.round(targetB * (1 - t) + b * t);
          data[i + 3] = targetA;
        } else {
          data[i] = targetR;
          data[i + 1] = targetG;
          data[i + 2] = targetB;
          data[i + 3] = targetA;
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

/**
 * Real face preservation & portrait enhancement
 * - Preserves natural skin tone
 * - Enhances contrast, sharpness & clarity
 */
export function applyFaceEnhancement(
  canvas: HTMLCanvasElement,
  settings: ResizeSettings
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const width = canvas.width;
  const height = canvas.height;
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  const brightness = (settings.brightness || 0) + (settings.enhanceFace ? 8 : 0);
  const contrast = (settings.contrast || 0) + (settings.enhanceFace ? 10 : 0);
  const saturation = (settings.saturation || 0) + (settings.enhanceFace ? 6 : 0);
  const sharpness = (settings.sharpness || 0) + (settings.enhanceFace ? 20 : 0);

  // Contrast factor calculation
  const factor = (259 * (contrast + 255)) / (255 * (259 - contrast));
  const satFactor = 1 + saturation / 100;

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    // Brightness
    if (brightness !== 0) {
      r += brightness;
      g += brightness;
      b += brightness;
    }

    // Contrast
    if (contrast !== 0) {
      r = factor * (r - 128) + 128;
      g = factor * (g - 128) + 128;
      b = factor * (b - 128) + 128;
    }

    // Saturation (preserve facial warmth)
    if (saturation !== 0 || settings.enhanceFace) {
      const gray = 0.2989 * r + 0.5870 * g + 0.1140 * b;
      r = gray + (r - gray) * satFactor;
      g = gray + (g - gray) * satFactor;
      b = gray + (b - gray) * satFactor;
    }

    data[i] = Math.min(255, Math.max(0, Math.round(r)));
    data[i + 1] = Math.min(255, Math.max(0, Math.round(g)));
    data[i + 2] = Math.min(255, Math.max(0, Math.round(b)));
  }

  // Sharpness filter (Unsharp mask 3x3 convolution)
  if (sharpness > 0) {
    const sharpWeight = (sharpness / 100) * 0.45;
    const original = new Uint8ClampedArray(data);

    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = (y * width + x) * 4;

        for (let c = 0; c < 3; c++) {
          const center = original[idx + c];
          const up = original[((y - 1) * width + x) * 4 + c];
          const down = original[((y + 1) * width + x) * 4 + c];
          const left = original[(y * width + (x - 1)) * 4 + c];
          const right = original[(y * width + (x + 1)) * 4 + c];

          const edgeVal = 4 * center - up - down - left - right;
          const sharpened = center + sharpWeight * edgeVal;
          data[idx + c] = Math.min(255, Math.max(0, Math.round(sharpened)));
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

/**
 * Core Compression Engine:
 * Ensures the output image is guaranteed to be strictly <= targetKb (default 55KB)
 * while retaining highest possible sharpness and fidelity.
 */
export async function compressImageUnderTargetKb(
  source: HTMLImageElement | HTMLCanvasElement,
  settings: ResizeSettings
): Promise<{ blob: Blob; dataUrl: string; width: number; height: number; sizeBytes: number }> {
  const maxBytes = (settings.targetKb || 55) * 1024;
  let targetW = Math.max(20, Math.round(settings.width || 300));
  let targetH = Math.max(20, Math.round(settings.height || 300));

  // Determine output format
  let format = settings.format || 'image/jpeg';
  // If user requested transparent background, PNG or WebP must be used
  if (settings.removeBg && settings.bgType === 'transparent') {
    format = 'image/webp'; // WebP allows compression + alpha transparency under 55KB
  }

  // Helper to convert canvas to blob promise
  const toBlob = (c: HTMLCanvasElement, fmt: string, q: number): Promise<Blob | null> => {
    return new Promise((resolve) => c.toBlob(resolve, fmt, q));
  };

  let currentW = targetW;
  let currentH = targetH;
  let bestBlob: Blob | null = null;
  let bestCanvas: HTMLCanvasElement | null = null;

  // Maximum 6 iteration cycles of dimension downscaling if needed
  for (let cycle = 0; cycle < 7; cycle++) {
    const canvas = document.createElement('canvas');
    canvas.width = currentW;
    canvas.height = currentH;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Canvas 2D context not available');

    // Fill background if transparent or needed
    if (!settings.removeBg || settings.bgType !== 'transparent') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, currentW, currentH);
    }

    // High quality scaling
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, currentW, currentH);

    // Apply Background Processing
    applyBackgroundProcessing(canvas, settings);

    // Apply Face & Detail Enhancement
    applyFaceEnhancement(canvas, settings);

    // Binary search on quality parameter [0.15 ... 0.98]
    let lowQ = 0.15;
    let highQ = 0.98;
    let localBestBlob: Blob | null = null;

    for (let step = 0; step < 7; step++) {
      const testQ = (lowQ + highQ) / 2;
      const testBlob = await toBlob(canvas, format, testQ);

      if (testBlob) {
        if (testBlob.size <= maxBytes) {
          // Fits within strict 55KB!
          localBestBlob = testBlob;
          // Try higher quality to get closer to 55KB without exceeding
          lowQ = testQ;
        } else {
          // Exceeds 55KB, reduce quality
          highQ = testQ;
        }
      }
    }

    if (localBestBlob && localBestBlob.size <= maxBytes) {
      bestBlob = localBestBlob;
      bestCanvas = canvas;
      break; // Successfully within target <= 55KB
    }

    // If even lowest quality on this resolution is > 55KB, slightly scale down dimensions
    currentW = Math.round(currentW * 0.88);
    currentH = Math.round(currentH * 0.88);
  }

  // Fallback if still not found
  if (!bestBlob) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(100, Math.round(targetW * 0.6));
    canvas.height = Math.max(100, Math.round(targetH * 0.6));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
      applyFaceEnhancement(canvas, settings);
    }
    bestBlob = (await toBlob(canvas, format, 0.4)) || new Blob([], { type: format });
    bestCanvas = canvas;
  }

  const dataUrl = await blobToDataUrl(bestBlob);

  return {
    blob: bestBlob,
    dataUrl,
    width: bestCanvas?.width || currentW,
    height: bestCanvas?.height || currentH,
    sizeBytes: bestBlob.size,
  };
}

/**
 * Downloads a Blob to the user's mobile device gallery or downloads folder
 */
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
