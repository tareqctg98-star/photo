import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Check,
  RotateCw,
  RotateCcw,
  Sparkles,
  Maximize2,
  Sliders,
  Crop as CropIcon
} from 'lucide-react';
import type { ThemeMode, NIDFilterMode } from '../types';
import { NID_ASPECT_RATIO, applyCamScannerFilter } from '../utils/camScanner';

interface NIDCardCropModalProps {
  isOpen: boolean;
  imageSrc: string;
  title: string;
  theme: ThemeMode;
  onClose: () => void;
  onCropComplete: (croppedDataUrl: string) => void;
}

export const NIDCardCropModal: React.FC<NIDCardCropModalProps> = ({
  isOpen,
  imageSrc,
  title,
  theme,
  onClose,
  onCropComplete,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [imageObj, setImageObj] = useState<HTMLImageElement | null>(null);

  const [rotation, setRotation] = useState<number>(0);
  const [filter, setFilter] = useState<NIDFilterMode>('magic');

  // Crop rectangle in normalized 0-1 coordinates
  const [cropRect, setCropRect] = useState<{ x: number; y: number; w: number; h: number }>({
    x: 0.08,
    y: 0.15,
    w: 0.84,
    h: 0.84 / NID_ASPECT_RATIO,
  });

  const isDraggingRef = useRef<boolean>(false);
  const dragHandleRef = useRef<'move' | 'nw' | 'ne' | 'sw' | 'se' | null>(null);
  const startPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const startCropRef = useRef<{ x: number; y: number; w: number; h: number }>({ x: 0, y: 0, w: 0, h: 0 });

  useEffect(() => {
    if (!imageSrc || !isOpen) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      setImageObj(img);
      setRotation(0);

      // Auto center box with NID aspect ratio
      const imgRatio = img.width / img.height;
      let w = 0.84;
      let h = (w * imgRatio) / NID_ASPECT_RATIO;
      if (h > 0.85) {
        h = 0.85;
        w = (h * NID_ASPECT_RATIO) / imgRatio;
      }
      const x = Math.max(0.02, (1 - w) / 2);
      const y = Math.max(0.02, (1 - h) / 2);
      setCropRect({ x, y, w, h });
    };
    img.src = imageSrc;
  }, [imageSrc, isOpen]);

  // Draw source image on canvas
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

  const handlePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    handle: 'move' | 'nw' | 'ne' | 'sw' | 'se'
  ) => {
    e.stopPropagation();
    e.preventDefault();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);

    isDraggingRef.current = true;
    dragHandleRef.current = handle;
    startPosRef.current = { x: e.clientX, y: e.clientY };
    startCropRef.current = { ...cropRect };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const dx = (e.clientX - startPosRef.current.x) / rect.width;
    const dy = (e.clientY - startPosRef.current.y) / rect.height;
    const handle = dragHandleRef.current;
    const start = startCropRef.current;

    if (handle === 'move') {
      const nextX = Math.min(Math.max(0, start.x + dx), 1 - start.w);
      const nextY = Math.min(Math.max(0, start.y + dy), 1 - start.h);
      setCropRect({ ...start, x: nextX, y: nextY });
    } else if (handle === 'se') {
      const nextW = Math.min(Math.max(0.15, start.w + dx), 1 - start.x);
      const nextH = Math.min(Math.max(0.15, start.h + dy), 1 - start.y);
      setCropRect({ ...start, w: nextW, h: nextH });
    } else if (handle === 'nw') {
      const nextX = Math.min(Math.max(0, start.x + dx), start.x + start.w - 0.15);
      const nextY = Math.min(Math.max(0, start.y + dy), start.y + start.h - 0.15);
      const nextW = start.x + start.w - nextX;
      const nextH = start.y + start.h - nextY;
      setCropRect({ x: nextX, y: nextY, w: nextW, h: nextH });
    }
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
    dragHandleRef.current = null;
  };

  // Perform Crop & Apply CamScanner Processing
  const executeCrop = () => {
    if (!canvasRef.current) return;
    const srcCanvas = canvasRef.current;

    const cropX = Math.max(0, Math.round(cropRect.x * srcCanvas.width));
    const cropY = Math.max(0, Math.round(cropRect.y * srcCanvas.height));
    const cropW = Math.min(srcCanvas.width - cropX, Math.round(cropRect.w * srcCanvas.width));
    const cropH = Math.min(srcCanvas.height - cropY, Math.round(cropRect.h * srcCanvas.height));

    if (cropW <= 0 || cropH <= 0) return;

    // Rescale to standard sharp NID resolution (856 x 540)
    const outCanvas = document.createElement('canvas');
    outCanvas.width = 856;
    outCanvas.height = 540;
    const ctx = outCanvas.getContext('2d');
    if (!ctx) return;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(srcCanvas, cropX, cropY, cropW, cropH, 0, 0, 856, 540);

    // Apply selected CamScanner filter
    applyCamScannerFilter(outCanvas, filter);

    const croppedDataUrl = outCanvas.toDataURL('image/jpeg', 0.95);
    onCropComplete(croppedDataUrl);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-2 sm:p-4 animate-in fade-in">
      <div className={`relative w-full max-w-4xl max-h-[96vh] flex flex-col rounded-3xl overflow-hidden shadow-2xl border ${
        theme === 'gold' ? 'gold-card border-amber-500/40' : 'bg-slate-900 border-slate-700'
      }`}>
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400">
              <CropIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className={`text-base font-bold ${theme === 'gold' ? 'gold-text' : 'text-white'}`}>
                {title} — ক্যাম স্ক্যানার ক্রপ
              </h3>
              <p className="text-[11px] text-slate-400">
                কার্ডের চার কোনা অনুযায়ী বক্সটি টেনে সঠিক সাইজে নিন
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

        {/* CamScanner Filter Presets Bar */}
        <div className="flex items-center gap-2 p-2 px-4 bg-slate-950/80 border-b border-slate-800 overflow-x-auto text-xs">
          <span className="font-semibold text-slate-400 whitespace-nowrap">ক্যাম স্ক্যানার ফিল্টার:</span>
          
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
            onClick={() => setFilter('sharp')}
            className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition ${
              filter === 'sharp'
                ? 'gold-gradient text-slate-950 shadow-sm'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            সুপার শার্প (Super Sharp)
          </button>

          <button
            onClick={() => setFilter('bw')}
            className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition ${
              filter === 'bw'
                ? 'gold-gradient text-slate-950 shadow-sm'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            ফটোকপি (B&W Photocopy)
          </button>

          <button
            onClick={() => setFilter('original')}
            className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition ${
              filter === 'original'
                ? 'gold-gradient text-slate-950 shadow-sm'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            অরিজিনাল (Natural)
          </button>
        </div>

        {/* Viewport Canvas */}
        <div className="relative flex-1 min-h-[300px] max-h-[52vh] bg-black/95 flex items-center justify-center p-3 select-none overflow-hidden">
          <div
            ref={containerRef}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className="relative max-w-full max-h-full flex items-center justify-center touch-none"
          >
            <canvas ref={canvasRef} className="max-w-full max-h-[48vh] object-contain shadow-2xl block rounded-lg" />

            {/* Dark Mask */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                boxShadow: `0 0 0 9999px rgba(0, 0, 0, 0.75)`,
                left: `${cropRect.x * 100}%`,
                top: `${cropRect.y * 100}%`,
                width: `${cropRect.w * 100}%`,
                height: `${cropRect.h * 100}%`,
              }}
            />

            {/* Active Card Box */}
            <div
              onPointerDown={(e) => handlePointerDown(e, 'move')}
              className="absolute border-2 border-amber-400 cursor-move rounded-xl transition-shadow"
              style={{
                left: `${cropRect.x * 100}%`,
                top: `${cropRect.y * 100}%`,
                width: `${cropRect.w * 100}%`,
                height: `${cropRect.h * 100}%`,
                boxShadow: '0 0 20px rgba(255, 215, 0, 0.45)',
              }}
            >
              {/* Center Smart Guide info */}
              <div className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/70 text-[10px] text-amber-300 font-bold backdrop-blur-xs">
                কার্ড ফ্রেম (৮৫.৬×৫৪ মিমি)
              </div>

              {/* Handles */}
              <div
                onPointerDown={(e) => handlePointerDown(e, 'nw')}
                className="absolute -top-3 -left-3 w-7 h-7 bg-amber-400 border-2 border-black rounded-full cursor-nwse-resize active:scale-125 transition-transform"
              />
              <div
                onPointerDown={(e) => handlePointerDown(e, 'se')}
                className="absolute -bottom-3 -right-3 w-7 h-7 bg-amber-400 border-2 border-black rounded-full cursor-nwse-resize active:scale-125 transition-transform"
              />
            </div>
          </div>
        </div>

        {/* Rotate and Controls */}
        <div className="flex items-center justify-between p-3 px-4 bg-slate-950/80 border-t border-slate-800 text-xs">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setRotation((r) => (r - 90 + 360) % 360)}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" />
              <span>ঘোরান (৯০°)</span>
            </button>
            <button
              onClick={() => setRotation((r) => (r + 90) % 360)}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
            >
              <RotateCw className="w-4 h-4" />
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
              onClick={executeCrop}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl gold-gradient text-slate-950 font-bold shadow-md active:scale-95"
            >
              <Check className="w-4 h-4" />
              <span>কার্ড ক্রপ ও স্ক্যান করুন</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
