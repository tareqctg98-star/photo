export interface Point2D {
  x: number;
  y: number;
}

export interface QuadCorners {
  tl: Point2D; // Top-Left
  tr: Point2D; // Top-Right
  br: Point2D; // Bottom-Right
  bl: Point2D; // Bottom-Left
}

/**
 * Maps a quadrilateral region of an image into a rectangular canvas
 * using fine-grained triangle affine subdivision (GPU-accelerated in Canvas 2D)
 */
export function warpPerspective(
  sourceCanvasOrImage: HTMLCanvasElement | HTMLImageElement,
  corners: QuadCorners,
  destWidth: number,
  destHeight: number,
  gridDivisions = 24
): HTMLCanvasElement {
  const output = document.createElement('canvas');
  output.width = destWidth;
  output.height = destHeight;
  const ctx = output.getContext('2d');
  if (!ctx) return output;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Bilinear interpolation function to find point in source quad given (u, v) in [0, 1]
  const getSourcePoint = (u: number, v: number): Point2D => {
    const topX = corners.tl.x + u * (corners.tr.x - corners.tl.x);
    const topY = corners.tl.y + u * (corners.tr.y - corners.tl.y);
    const botX = corners.bl.x + u * (corners.br.x - corners.bl.x);
    const botY = corners.bl.y + u * (corners.br.y - corners.bl.y);

    return {
      x: topX + v * (botX - topX),
      y: topY + v * (botY - topY),
    };
  };

  const steps = gridDivisions;
  const dw = destWidth / steps;
  const dh = destHeight / steps;

  for (let y = 0; y < steps; y++) {
    for (let x = 0; x < steps; x++) {
      const u0 = x / steps;
      const v0 = y / steps;
      const u1 = (x + 1) / steps;
      const v1 = (y + 1) / steps;

      // 4 corners of current grid cell in source
      const p00 = getSourcePoint(u0, v0);
      const p10 = getSourcePoint(u1, v0);
      const p01 = getSourcePoint(u0, v1);
      const p11 = getSourcePoint(u1, v1);

      // Destination coordinates
      const dx0 = x * dw;
      const dy0 = y * dh;
      const dx1 = (x + 1) * dw;
      const dy1 = (y + 1) * dh;

      // Draw 2 triangles per cell
      drawTriangle(ctx, sourceCanvasOrImage, p00, p10, p01, dx0, dy0, dx1, dy0, dx0, dy1);
      drawTriangle(ctx, sourceCanvasOrImage, p10, p11, p01, dx1, dy0, dx1, dy1, dx0, dy1);
    }
  }

  return output;
}

/**
 * Affine maps a triangle from source to destination canvas
 */
function drawTriangle(
  ctx: CanvasRenderingContext2D,
  img: HTMLCanvasElement | HTMLImageElement,
  sp0: Point2D, sp1: Point2D, sp2: Point2D,
  dp0x: number, dp0y: number,
  dp1x: number, dp1y: number,
  dp2x: number, dp2y: number
) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(dp0x, dp0y);
  ctx.lineTo(dp1x, dp1y);
  ctx.lineTo(dp2x, dp2y);
  ctx.closePath();
  ctx.clip();

  // Compute affine transform matrix
  const denom = (sp0.x * (sp1.y - sp2.y) + sp1.x * (sp2.y - sp0.y) + sp2.x * (sp0.y - sp1.y));
  if (Math.abs(denom) < 0.0001) {
    ctx.restore();
    return;
  }

  const m11 = -(sp0.y * (dp1x - dp2x) + sp1.y * (dp2x - dp0x) + sp2.y * (dp0x - dp1x)) / denom;
  const m12 = (sp0.y * (dp1y - dp2y) + sp1.y * (dp2y - dp0y) + sp2.y * (dp0y - dp1y)) / denom;
  const m21 = (sp0.x * (dp1x - dp2x) + sp1.x * (dp2x - dp0x) + sp2.x * (dp0x - dp1x)) / denom;
  const m22 = -(sp0.x * (dp1y - dp2y) + sp1.x * (dp2y - dp0y) + sp2.x * (dp0y - dp1y)) / denom;
  const dx = (sp0.x * (sp1.y * dp2x - sp2.y * dp1x) + sp0.y * (sp2.x * dp1x - sp1.x * dp2x) + (sp1.x * sp2.y - sp2.x * sp1.y) * dp0x) / denom;
  const dy = (sp0.x * (sp1.y * dp2y - sp2.y * dp1y) + sp0.y * (sp2.x * dp1y - sp1.x * dp2y) + (sp1.x * sp2.y - sp2.x * sp1.y) * dp0y) / denom;

  ctx.transform(m11, m12, m21, m22, dx, dy);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}
