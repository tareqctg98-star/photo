import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  X,
  Check,
  RotateCw,
  RotateCcw,
  Sparkles,
  Maximize2,
  ZoomIn,
  RefreshCw,
  Info
} from 'lucide-react';
import type { ThemeMode, NIDFilterMode } from '../types';
import { warpPerspective, type QuadCorners, type Point2D } from '../utils/perspectiveWarp';
import { applyCamScannerFilter } from '../utils/camScanner';

interface CamScannerCornerCropProps {
  isOpen: boolean;
  imageSrc: string;
  title: string;
  theme: ThemeMode;
  onClose: () => void;
  onCropComplete: (warpedDataUrl: string) => void;
}

export const CamScannerCornerCrop: React.FC<CamScannerCornerCropProps> = ({
  isOpen,
  imageSrc,
  title,
  theme,
  onClose,
  onCropComplete,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const magnifierCanvasRef = useRef<HTMLCanvasElement>(null);
  const [imageObj, setImageObj] = useState<HTMLImageElement | null>(null);

  const [rotation, setRotation] = useState<number>(0);
  const [filter, setFilter] = useState<NIDFilterMode>('magic');

  // Quad corners in normalized (0 to 1) coordinates relative to current rotated canvas
  const [corners, setCorners] = useState<QuadCorners>({
    tl: { x: 0.1, y: 0.18 },
    tr: { x: 0.9, y: 0.18 },
    br: { x: 0.9, y: 0.82 },
    bl: { x: 0.1, y: 0.82 },
  });

  // Active dragged corner
  const [activeCorner, setActiveCorner] = useState<keyof QuadCorners | null>(null);
  const [dragClientPos, setDragClientPos] = useState<{ x: number; y: number } | null>(null);

  // Load image
  useEffect(() => {
    if (!imageSrc || !isOpen) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      setImageObj(img);
      setRotation(0);
      autoFitCorners(img.width, img.height);
    };
    img.src = imageSrc;
  }, [imageSrc, isOpen]);

  // Auto fit corners in standard card ratio
  const autoFitCorners = (imgW: number, imgH: number) => {
    const cardAspect = 85.6 / 54;
    const ratio = imgW / imgH;

    let w = 0.84;
    let h = (w * ratio) / cardAspect;
    if (h > 0.82) {
      h = 0.82;
      w = (h * cardAspect) / ratio;
    }

    const x0 = (1 - w) / 2;
    const y0 = (1 - h) / 2;
    setCorners({
      tl: { x: x0, y: y0 },
      tr: { x: x0 + w, y: y0 },
      br: { x: x0 + w, y: y0 + h },
      bl: { x: x0, y: y0 + h },
    });
  };

  // Redraw source image onto canvas with rotation
  useEffect(() => {
    if (!imageObj || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const baseW = imageObj.width;
    const baseH = imageObj.height;
    const isRotatedQuarter = rotation % 180 !== 0;
    const cw = isRotatedQuarter ? baseH : baseW;
    const ch = isRotatedQuarter ? baseW : baseH;

    canvas.width = cw;
    canvas.height = ch;

    ctx.save();
    ctx.clearRect(0, 0, cw, ch);
    ctx.translate(cw / 2, ch / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.drawImage(imageObj, -baseW / 2, -baseH / 2);
    ctx.restore();
  }, [imageObj, rotation]);

  // Handle Touch/Pointer Dragging of 4 individual corners
  const handlePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    cornerKey: keyof QuadCorners
  ) => {
    e.stopPropagation();
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);

    setActiveCorner(cornerKey);
    setDragClientPos({ x: e.clientX, y: e.clientY });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activeCorner || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const nx = Math.min(Math.max(0.01, (e.clientX - rect.left) / rect.width), 0.99);
    const ny = Math.min(Math.max(0.01, (e.clientY - rect.top) / rect.height), 0.99);

    setCorners((prev) => ({
      ...prev,
      [activeCorner]: { x: nx, y: ny },
    }));

    setDragClientPos({ x: e.clientX, y: e.clientY });

    // Update Magnifier Loupe
    if (magnifierCanvasRef.current && canvasRef.current) {
      const magCanvas = magnifierCanvasRef.current;
      const magCtx = magCanvas.getContext('2d');
      const srcCanvas = canvasRef.current;

      if (magCtx) {
        magCtx.clearRect(0, 0, magCanvas.width, magCanvas.height);
        const srcPxX = nx * srcCanvas.width;
        const srcPxY = ny * srcCanvas.height;
        const sampleSize = 80;

        // Draw magnified area
        magCtx.drawImage(
          srcCanvas,
          srcPxX - sampleSize / 2,
          srcPxY - sampleSize / 2,
          sampleSize,
          sampleSize,
          0,
          0,
          magCanvas.width,
          magCanvas.height
        );

        // Draw Crosshair
        magCtx.strokeStyle = '#F59E0B';
        magCtx.lineWidth = 2;
        magCtx.beginPath();
        magCtx.moveTo(magCanvas.width / 2, 0);
        magCtx.lineTo(magCanvas.width / 2, magCanvas.height);
        magCtx.moveTo(0, magCanvas.height / 2);
        magCtx.lineTo(magCanvas.width, magCanvas.height / 2);
        magCtx.stroke();
      }
    }
  };

  const handlePointerUp = () => {
    setActiveCorner(null);
    setDragClientPos(null);
  };

  // Execute True 4-Point Perspective Warp
  const executePerspectiveWarp = () => {
    if (!canvasRef.current) return;
    const srcCanvas = canvasRef.current;

    const pixelCorners: QuadCorners = {
      tl: { x: corners.tl.x * srcCanvas.width, y: corners.tl.y * srcCanvas.height },
      tr: { x: corners.tr.x * srcCanvas.width, y: corners.tr.y * srcCanvas.height },
      br: { x: corners.br.x * srcCanvas.width, y: corners.br.y * srcCanvas.height },
      bl: { x: corners.bl.x * srcCanvas.width, y: corners.bl.y * srcCanvas.height },
    };

    // Standard high-definition NID card dimensions (856 × 540)
    const warpedCanvas = warpPerspective(srcCanvas, pixelCorners, 856, 540, 24);

    // Apply CamScanner filter
    applyCamScannerFilter(warpedCanvas, filter);

    const warpedDataUrl = warpedCanvas.toDataURL('image/jpeg', 0.95);
    onCropComplete(warpedDataUrl);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-2 sm:p-4 animate-in fade-in">
      <div className={`relative w-full max-w-4xl max-h-[96vh] flex flex-col rounded-3xl overflow-hidden shadow-2xl border ${
        theme === 'gold' ? 'gold-card border-amber-500/50' : 'bg-slate-900 border-slate-700'
      }`}>
        {/* Top Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-950/70">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className={`text-base font-bold ${theme === 'gold' ? 'gold-text' : 'text-white'}`}>
                {title} — ক্যাম স্ক্যানার ৪-পয়েন্ট পার্সপেক্টিভ ক্রপ
              </h3>
              <p className="text-[11px] text-slate-400">
                ছবি বাঁকা হলেও চার কোনা পিন টেনে সোজা ও নিখুঁত কার্ডে রূপান্তর করুন
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter Selection Strip */}
        <div className="flex items-center gap-2 p-2 px-4 bg-slate-950/80 border-b border-slate-800 overflow-x-auto text-xs no-scrollbar">
          <span className="font-semibold text-slate-400 whitespace-nowrap">ফিল্টার:</span>

          <button
            onClick={() => setFilter('magic')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition ${
              filter === 'magic'
                ? 'gold-gradient text-slate-950 shadow-sm'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>ম্যাজিক কালার (Magic Color)</span>
          </button>

          <button
            onClick={() => setFilter('bw')}
            className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition ${
              filter === 'bw'
                ? 'gold-gradient text-slate-950 shadow-sm'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            ফটোকপি (B&W)
          </button>

          <button
            onClick={() => setFilter('grayscale')}
            className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition ${
              filter === 'grayscale'
                ? 'gold-gradient text-slate-950 shadow-sm'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            গ্রেস্কেল (Gray)
          </button>

          <button
            onClick={() => setFilter('sharp')}
            className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition ${
              filter === 'sharp'
                ? 'gold-gradient text-slate-950 shadow-sm'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            সুপার শার্প (Sharp)
          </button>
        </div>

        {/* Viewport with 4 Interactive Corners */}
        <div className="relative flex-1 min-h-[320px] max-h-[52vh] bg-black/95 flex items-center justify-center p-3 select-none overflow-hidden">
          <div
            ref={containerRef}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className="relative max-w-full max-h-full flex items-center justify-center touch-none"
          >
            <canvas ref={canvasRef} className="max-w-full max-h-[48vh] object-contain shadow-2xl block rounded-lg pointer-events-none" />

            {/* SVG Connecting Polygon Lines */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none z-10">
              <polygon
                points={`
                  ${corners.tl.x * 100}%,${corners.tl.y * 100}%
                  ${corners.tr.x * 100}%,${corners.tr.y * 100}%
                  ${corners.br.x * 100}%,${corners.br.y * 100}%
                  ${corners.bl.x * 100}%,${corners.bl.y * 100}%
                `}
                fill="rgba(245, 158, 11, 0.18)"
                stroke="#F59E0B"
                strokeWidth="2.5"
                strokeDasharray="6 3"
              />
            </svg>

            {/* 4 Draggable Pin Handles with CamScanner Styling */}
            {(['tl', 'tr', 'br', 'bl'] as const).map((key) => {
              const pt = corners[key];
              const isCurrent = activeCorner === key;

              return (
                <div
                  key={key}
                  onPointerDown={(e) => handlePointerDown(e, key)}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 z-20 cursor-grab active:cursor-grabbing p-3 touch-none ${
                    isCurrent ? 'scale-125' : ''
                  }`}
                  style={{
                    left: `${pt.x * 100}%`,
                    top: `${pt.y * 100}%`,
                  }}
                >
                  <div className="relative flex items-center justify-center w-7 h-7 rounded-full bg-amber-400 border-3 border-black shadow-lg shadow-amber-500/50">
                    <div className="w-2 h-2 rounded-full bg-slate-950" />
                  </div>
                </div>
              );
            })}

            {/* CamScanner Magnifying Loupe (appears while dragging a corner) */}
            {activeCorner && (
              <div
                className="absolute z-30 pointer-events-none -translate-x-1/2 -translate-y-full mb-6 rounded-full border-4 border-amber-400 overflow-hidden shadow-2xl shadow-black bg-black"
                style={{
                  left: `${corners[activeCorner].x * 100}%`,
                  top: `${corners[activeCorner].y * 100}%`,
                  width: '110px',
                  height: '110px',
                }}
              >
                <canvas ref={magnifierCanvasRef} width={110} height={110} className="w-full h-full block" />
              </div>
            )}
          </div>
        </div>

        {/* Bottom Bar: Rotate, Auto-Fit, Submit */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 px-4 bg-slate-950/80 border-t border-slate-800 text-xs">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => setRotation((r) => (r - 90 + 360) % 360)}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center gap-1.5 transition"
            >
              <RotateCcw className="w-4 h-4" />
              <span className="hidden sm:inline">বাম দিকে ঘোরান</span>
            </button>
            <button
              onClick={() => setRotation((r) => (r + 90) % 360)}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center gap-1.5 transition"
            >
              <RotateCw className="w-4 h-4" />
              <span className="hidden sm:inline">ডান দিকে ঘোরান</span>
            </button>
            <button
              onClick={() => {
                if (canvasRef.current) autoFitCorners(canvasRef.current.width, canvasRef.current.height);
              }}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 flex items-center gap-1.5 transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>রিসেট চার কোনা</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 font-medium"
            >
              বাতিল
            </button>
            <button
              onClick={executePerspectiveWarp}
              className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl gold-gradient text-slate-950 font-bold shadow-md active:scale-95 transition"
            >
              <Check className="w-4 h-4" />
              <span>কার্ড সোজা ও স্ক্যান করুন</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
