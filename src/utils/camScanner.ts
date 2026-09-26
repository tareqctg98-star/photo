import type { NIDFilterMode, NIDLayoutMode, NIDPageFormat } from '../types';

/**
 * Standard NID Card Aspect Ratio: 85.6mm x 53.98mm ~= 1.5858 (width / height)
 */
export const NID_ASPECT_RATIO = 85.6 / 53.98;

/**
 * Applies authentic CamScanner-style filters to an image canvas
 */
export function applyCamScannerFilter(
  canvas: HTMLCanvasElement,
  filter: NIDFilterMode
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  if (filter === 'magic') {
    // CamScanner "Magic Color" (ম্যাজিক কালার):
    // 1. Removes phone shadows & desk tint
    // 2. Whitens paper/card background cleanly
    // 3. Deepens text, signature, and Bengali font contrast
    // 4. Maintains vibrant green/red Bangladesh govt emblem & photo
    for (let i = 0; i < d.length; i += 4) {
      let r = d[i];
      let g = d[i + 1];
      let b = d[i + 2];

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      // Whitening light areas (removes shadow and desk noise)
      if (lum > 130) {
        const factor = (lum - 130) / 125;
        r = Math.min(255, r + factor * 70 + 25);
        g = Math.min(255, g + factor * 70 + 25);
        b = Math.min(255, b + factor * 70 + 25);
      } else {
        // Deepen text and lines
        r = Math.max(0, r * 0.82 - 8);
        g = Math.max(0, g * 0.82 - 8);
        b = Math.max(0, b * 0.82 - 8);
      }

      // Mild saturation boost for photo & emblem
      const avg = (r + g + b) / 3;
      r = avg + (r - avg) * 1.2;
      g = avg + (g - avg) * 1.2;
      b = avg + (b - avg) * 1.2;

      d[i] = Math.min(255, Math.max(0, Math.round(r)));
      d[i + 1] = Math.min(255, Math.max(0, Math.round(g)));
      d[i + 2] = Math.min(255, Math.max(0, Math.round(b)));
    }
    applyUnsharpMask(d, w, h, 0.45);
    ctx.putImageData(imgData, 0, 0);

  } else if (filter === 'bw') {
    // CamScanner "B&W Photocopy" (ফটোকপি মোড)
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      const gray = 0.299 * r + 0.587 * g + 0.114 * b;

      // Threshold with soft text edges
      let val: number;
      if (gray > 140) {
        val = 255;
      } else if (gray < 85) {
        val = 0;
      } else {
        val = Math.round((gray - 85) * (255 / 55));
      }

      d[i] = val;
      d[i + 1] = val;
      d[i + 2] = val;
    }
    applyUnsharpMask(d, w, h, 0.5);
    ctx.putImageData(imgData, 0, 0);

  } else if (filter === 'grayscale') {
    // Official Smooth Grayscale Photocopy
    for (let i = 0; i < d.length; i += 4) {
      const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      // Increase contrast
      const enhanced = Math.min(255, Math.max(0, (gray - 128) * 1.3 + 128 + 15));
      d[i] = enhanced;
      d[i + 1] = enhanced;
      d[i + 2] = enhanced;
    }
    applyUnsharpMask(d, w, h, 0.35);
    ctx.putImageData(imgData, 0, 0);

  } else if (filter === 'sharp') {
    // Super Sharp mode
    for (let i = 0; i < d.length; i += 4) {
      d[i] = Math.min(255, Math.max(0, (d[i] - 128) * 1.15 + 138));
      d[i + 1] = Math.min(255, Math.max(0, (d[i + 1] - 128) * 1.15 + 138));
      d[i + 2] = Math.min(255, Math.max(0, (d[i + 2] - 128) * 1.15 + 138));
    }
    applyUnsharpMask(d, w, h, 0.65);
    ctx.putImageData(imgData, 0, 0);
  }
}

/**
 * Fast Unsharp Mask sharpening for text clarity
 */
function applyUnsharpMask(
  d: Uint8ClampedArray,
  w: number,
  h: number,
  strength: number
) {
  const orig = new Uint8ClampedArray(d);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        const center = orig[idx + c];
        const top = orig[((y - 1) * w + x) * 4 + c];
        const bot = orig[((y + 1) * w + x) * 4 + c];
        const left = orig[(y * w + (x - 1)) * 4 + c];
        const right = orig[(y * w + (x + 1)) * 4 + c];

        const edge = 4 * center - top - bot - left - right;
        d[idx + c] = Math.min(255, Math.max(0, Math.round(center + strength * edge)));
      }
    }
  }
}

/**
 * Combines Front and Back NID cards onto a single professional document sheet
 */
export async function generateSinglePageNID(params: {
  frontImg: HTMLImageElement | null;
  backImg: HTMLImageElement | null;
  filter: NIDFilterMode;
  layout: NIDLayoutMode;
  pageFormat: NIDPageFormat;
  cardScale?: number;
  cardSpacing?: number;
  showBorder?: boolean;
  showSignatureBox?: boolean;
  includeWatermark?: boolean;
  watermarkText?: string;
}): Promise<HTMLCanvasElement> {
  const {
    frontImg,
    backImg,
    filter,
    layout = 'vertical_center',
    pageFormat = 'a4',
    cardScale = 1.15,
    cardSpacing = 75,
    showBorder = true,
    showSignatureBox = true,
    includeWatermark = false,
    watermarkText = 'শুধুমাত্র অফিশিয়াল ব্যবহারের জন্য',
  } = params;

  // Base card width on A4 page (at 1.0 scale: ~680px, at 1.15 scale: ~780px)
  const baseWidth = Math.round(680 * cardScale);
  const cardWidth = Math.min(960, Math.max(480, baseWidth));
  const cardHeight = Math.round(cardWidth / NID_ASPECT_RATIO);

  let canvasW: number;
  let canvasH: number;

  if (pageFormat === 'a4') {
    // Standard A4 aspect ratio 1: 1.414 (1200 x 1700 px)
    canvasW = 1200;
    canvasH = 1700;
  } else {
    // Compact sheet
    if (layout === 'side_by_side' && frontImg && backImg) {
      canvasW = cardWidth * 2 + 90;
      canvasH = cardHeight + 120;
    } else {
      canvasW = cardWidth + 80;
      canvasH = backImg ? cardHeight * 2 + cardSpacing + 130 : cardHeight + 110;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Cannot get canvas context');

  // Fill White Background (Clean Photocopy Paper)
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvasW, canvasH);

  // A4 Document Header
  if (pageFormat === 'a4') {
    // Header Title
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 26px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('গণপ্রজাতন্ত্রী বাংলাদেশ সরকার — জাতীয় পরিচয়পত্র ফটোকপি', canvasW / 2, 70);

    ctx.fillStyle = '#64748B';
    ctx.font = '15px "Hind Siliguri", sans-serif';
    ctx.fillText('National ID Card (Both Sides) Photocopy Format', canvasW / 2, 98);

    // Decorative divider
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(90, 118);
    ctx.lineTo(canvasW - 90, 118);
    ctx.stroke();
  }

  // Draw card helper
  const drawCard = (img: HTMLImageElement, x: number, y: number, label: string) => {
    const radius = 16;

    // Subtle card drop shadow
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.1)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 3;
    ctx.beginPath();
    ctx.roundRect(x, y, cardWidth, cardHeight, radius);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.restore();

    // Clip & Draw
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, cardWidth, cardHeight, radius);
    ctx.clip();
    ctx.drawImage(img, x, y, cardWidth, cardHeight);
    ctx.restore();

    // Card border
    if (showBorder) {
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(x, y, cardWidth, cardHeight, radius);
      ctx.stroke();
    }

    // Label below card
    ctx.fillStyle = '#475569';
    ctx.font = 'bold 15px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + cardWidth / 2, y + cardHeight + 24);
  };

  // Positions on A4
  if (pageFormat === 'a4') {
    if (layout === 'side_by_side' && frontImg && backImg) {
      // Scale down slightly to fit side-by-side on A4
      const hScale = Math.min(1.0, 500 / cardWidth);
      const hW = Math.round(cardWidth * hScale);
      const hH = Math.round(cardHeight * hScale);
      const gap = 40;
      const startX = (canvasW - (hW * 2 + gap)) / 2;
      const cardY = 320;

      // Temporary canvas to scale cards
      const tempF = document.createElement('canvas');
      tempF.width = hW; tempF.height = hH;
      tempF.getContext('2d')?.drawImage(frontImg, 0, 0, hW, hH);
      const tempB = document.createElement('canvas');
      tempB.width = hW; tempB.height = hH;
      tempB.getContext('2d')?.drawImage(backImg, 0, 0, hW, hH);

      // Draw Side-by-side
      const oldW = cardWidth;
      // Draw front
      ctx.drawImage(frontImg, startX, cardY, hW, hH);
      ctx.strokeStyle = '#94A3B8';
      ctx.strokeRect(startX, cardY, hW, hH);
      ctx.fillStyle = '#475569';
      ctx.font = 'bold 15px "Hind Siliguri", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('সামনের দিক (Front)', startX + hW / 2, cardY + hH + 24);

      // Draw back
      ctx.drawImage(backImg, startX + hW + gap, cardY, hW, hH);
      ctx.strokeStyle = '#94A3B8';
      ctx.strokeRect(startX + hW + gap, cardY, hW, hH);
      ctx.fillText('পেছনের দিক (Back)', startX + hW + gap + hW / 2, cardY + hH + 24);
    } else {
      // Vertical Stacking
      const cardX = (canvasW - cardWidth) / 2;
      let startY = 170;

      if (layout === 'vertical_center') {
        const totalHeightNeeded = backImg ? cardHeight * 2 + cardSpacing + 40 : cardHeight;
        startY = Math.max(160, (canvasH - totalHeightNeeded) / 2 - 30);
      } else if (layout === 'vertical_top') {
        startY = 170; // Top-aligned leaving bottom for staple/seal
      }

      if (frontImg) {
        drawCard(frontImg, cardX, startY, '১. সামনের দিক (Front Side)');
      }

      if (backImg) {
        const backY = startY + cardHeight + cardSpacing;
        drawCard(backImg, cardX, backY, '২. পেছনের দিক (Back Side)');
      }
    }

    // Applicant Signature & Date Box (Standard BD Photocopy requirement)
    if (showSignatureBox) {
      const boxW = 320;
      const boxH = 95;
      const boxX = canvasW - boxW - 90;
      const boxY = canvasH - boxH - 75;

      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(boxX, boxY, boxW, boxH);
      ctx.setLineDash([]);

      ctx.fillStyle = '#64748B';
      ctx.font = '13px "Hind Siliguri", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('আবেদনকারী / কার্ডধারীর স্বাক্ষর ও তারিখ', boxX + boxW / 2, boxY + boxH - 12);
    }

    // Footer Info
    ctx.fillStyle = '#94A3B8';
    ctx.font = '13px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('ফটো রিসাইজার • ক্যাম স্ক্যানার NID ইঞ্জিন দ্বারা তৈরি', 90, canvasH - 50);
  } else {
    // Compact Sheet
    if (layout === 'side_by_side' && frontImg && backImg) {
      const cardY = 30;
      if (frontImg) drawCard(frontImg, 30, cardY, 'সামনের দিক');
      if (backImg) drawCard(backImg, 30 + cardWidth + 30, cardY, 'পেছনের দিক');
    } else {
      const cardX = (canvasW - cardWidth) / 2;
      if (frontImg) drawCard(frontImg, cardX, 30, 'সামনের দিক');
      if (backImg) {
        const backY = cardHeight + cardSpacing;
        drawCard(backImg, cardX, backY, 'পেছনের দিক');
      }
    }
  }

  // Apply CamScanner Filter across whole document
  applyCamScannerFilter(canvas, filter);

  // Security Watermark if enabled
  if (includeWatermark && watermarkText) {
    ctx.save();
    ctx.rotate((-28 * Math.PI) / 180);
    ctx.fillStyle = 'rgba(220, 38, 38, 0.16)';
    ctx.font = 'bold 36px "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';

    const stepY = 200;
    const stepX = 420;
    for (let y = -canvasH; y < canvasH * 2; y += stepY) {
      for (let x = -canvasW; x < canvasW * 2; x += stepX) {
        ctx.fillText(watermarkText, x, y);
      }
    }
    ctx.restore();
  }

  return canvas;
}
