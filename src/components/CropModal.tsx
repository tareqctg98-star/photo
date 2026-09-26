import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Check,
  RotateCw,
  RotateCcw,
  FlipHorizontal,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Crop as CropIcon,
  Sparkles
} from 'lucide-react';
import type { ThemeMode } from '../types';

export type AspectPreset = 'free' | '1:1' | 'passport' | 'sign' | 'nid' | '4:3' | '16:9';

interface CropModalProps {
  isOpen: boolean;
  imageSrc: string;
  theme: ThemeMode;
  autoDownloadOnCut?: boolean;
  onAutoDownloadChange?: (val: boolean) => void;
  onClose: () => void;
  onCropComplete: (croppedDataUrl: string) => void;
  initialAspect?: AspectPreset;
  title?: string;
}

export const CropModal: React.FC<CropModalProps> = ({
  isOpen,
  imageSrc,
  theme,
  autoDownloadOnCut = false,
  onAutoDownloadChange,
  onClose,
  onCropComplete,
  initialAspect = '1:1',
  title = 'ছবি কাটিং ও ক্রপ টুল',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [imageObj, setImageObj] = useState<HTMLImageElement | null>(null);

  // Transformations
  const [rotation, setRotation] = useState<number>(0);
  const [flipH, setFlipH] = useState<boolean>(false);
  const [zoom, setZoom] = useState<number>(1);
  const [aspect, setAspect] = useState<AspectPreset>(initialAspect);

  // Crop rectangle in normalized 0-1 coordinates relative to displayed canvas
  const [cropRect, setCropRect] = useState<{ x: number; y: number; w: number; h: number }>({
    x: 0.1,
    y: 0.1,
    w: 0.8,
    h: 0.8,
  });

  const isDraggingRef = useRef<boolean>(false);
  const dragHandleRef = useRef<'move' | 'nw' | 'ne' | 'sw' | 'se' | null>(null);
  const startPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const startCropRef = useRef<{ x: number; y: number; w: number; h: number }>({ x: 0, y: 0, w: 0, h: 0 });

  // Load image
  useEffect(() => {
    if (!imageSrc || !isOpen) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      setImageObj(img);
      setRotation(0);
      setFlipH(false);
      setZoom(1);
      // Initialize center crop with requested initial aspect
      applyAspectRatio(initialAspect || '1:1', img.width, img.height);
    };
    img.src = imageSrc;
  }, [imageSrc, isOpen, initialAspect]);

  const applyAspectRatio = (ratioType: AspectPreset, imgW?: number, imgH?: number) => {
    setAspect(ratioType);
    let targetRatio = 1;
    if (ratioType === '1:1') targetRatio = 1;
    else if (ratioType === 'passport') targetRatio = 35 / 45; // 0.777
    else if (ratioType === 'sign') targetRatio = 300 / 80;    // 3.75
    else if (ratioType === 'nid') targetRatio = 85.6 / 53.98; // 1.5858 (Standard Smart ID Card)
    else if (ratioType === '4:3') targetRatio = 4 / 3;
    else if (ratioType === '16:9') targetRatio = 16 / 9;
    else if (ratioType === 'free') {
      setCropRect({ x: 0.05, y: 0.05, w: 0.9, h: 0.9 });
      return;
    }

    // Calculate crop box fitting inside [0.05, 0.05, 0.9, 0.9]
    let w = 0.8;
    let h = w / targetRatio;
    if (h > 0.85) {
      h = 0.85;
      w = h * targetRatio;
    }
    const x = Math.max(0.02, (1 - w) / 2);
    const y = Math.max(0.02, (1 - h) / 2);
    setCropRect({ x, y, w, h });
  };

  // Redraw canvas with rotation, flip, and zoom
  useEffect(() => {
    if (!imageObj || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const baseW = imageObj.width;
    const baseH = imageObj.height;

    // Swap dimensions if rotation is 90 or 270
    const isRotatedQuarter = rotation % 180 !== 0;
    const cw = isRotatedQuarter ? baseH : baseW;
    const ch = isRotatedQuarter ? baseW : baseH;

    canvas.width = cw;
    canvas.height = ch;

    ctx.save();
    ctx.clearRect(0, 0, cw, ch);
    ctx.translate(cw / 2, ch / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(flipH ? -1 : 1, 1);
    ctx.drawImage(imageObj, -baseW / 2, -baseH / 2);
    ctx.restore();
  }, [imageObj, rotation, flipH]);

  // Touch and Mouse handlers for dragging/resizing crop box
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
      let nextW = Math.min(Math.max(0.08, start.w + dx), 1 - start.x);
      let nextH = Math.min(Math.max(0.08, start.h + dy), 1 - start.y);
      setCropRect({ ...start, w: nextW, h: nextH });
    } else if (handle === 'nw') {
      const nextX = Math.min(Math.max(0, start.x + dx), start.x + start.w - 0.08);
      const nextY = Math.min(Math.max(0, start.y + dy), start.y + start.h - 0.08);
      const nextW = start.x + start.w - nextX;
      const nextH = start.y + start.h - nextY;
      setCropRect({ x: nextX, y: nextY, w: nextW, h: nextH });
    }
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
    dragHandleRef.current = null;
  };

  // Perform Final Crop
  const executeCrop = () => {
    if (!canvasRef.current) return;
    const sourceCanvas = canvasRef.current;

    const cropX = Math.max(0, Math.round(cropRect.x * sourceCanvas.width));
    const cropY = Math.max(0, Math.round(cropRect.y * sourceCanvas.height));
    const cropW = Math.min(sourceCanvas.width - cropX, Math.round(cropRect.w * sourceCanvas.width));
    const cropH = Math.min(sourceCanvas.height - cropY, Math.round(cropRect.h * sourceCanvas.height));

    if (cropW <= 0 || cropH <= 0) return;

    const outCanvas = document.createElement('canvas');
    outCanvas.width = cropW;
    outCanvas.height = cropH;
    const ctx = outCanvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(sourceCanvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
    const croppedDataUrl = outCanvas.toDataURL('image/jpeg', 0.95);

    onCropComplete(croppedDataUrl);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-2 sm:p-4 animate-in fade-in">
      <div className={`relative w-full max-w-4xl max-h-[96vh] flex flex-col rounded-3xl overflow-hidden shadow-2xl border ${
        theme === 'gold' ? 'gold-card border-amber-500/40' : 'bg-slate-900 border-slate-700'
      }`}>
        {/* Top Modal Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400">
              <CropIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className={`text-base font-bold ${theme === 'gold' ? 'gold-text' : 'text-white'}`}>
                {title}
              </h2>
              <p className="text-[11px] text-slate-400">
                পছন্দের প্রিসেটে ক্রপ বক্স টানুন বা মুক্তভাবে সাইজ করুন
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Aspect Ratio Presets Bar */}
        <div className="flex items-center gap-1.5 p-2 px-3 overflow-x-auto border-b border-slate-800 bg-slate-950/40 no-scrollbar">
          <span className="text-xs font-semibold text-slate-400 mr-1 whitespace-nowrap">রেশিও প্রিসেট:</span>

          <button
            type="button"
            onClick={() => applyAspectRatio('nid')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              aspect === 'nid'
                ? 'gold-gradient text-slate-950 shadow-sm'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            💳 NID কার্ড (৮৫.৬×৫৪ মিমি)
          </button>

          <button
            type="button"
            onClick={() => applyAspectRatio('1:1')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              aspect === '1:1'
                ? 'gold-gradient text-slate-950 shadow-sm'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            ১:১ (৩০০×৩০০ চাকরির ছবি)
          </button>

          <button
            type="button"
            onClick={() => applyAspectRatio('sign')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              aspect === 'sign'
                ? 'gold-gradient text-slate-950 shadow-sm'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            ✍️ চাকরির স্বাক্ষর (৩০০×৮০)
          </button>

          <button
            type="button"
            onClick={() => applyAspectRatio('passport')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              aspect === 'passport'
                ? 'gold-gradient text-slate-950 shadow-sm'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            👤 পাসপোর্ট (৪৫×৩৫ মিমি)
          </button>

          <button
            type="button"
            onClick={() => applyAspectRatio('4:3')}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all ${
              aspect === '4:3'
                ? 'gold-gradient text-slate-950 font-bold'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            ৪:৩
          </button>

          <button
            type="button"
            onClick={() => applyAspectRatio('free')}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all ${
              aspect === 'free'
                ? 'gold-gradient text-slate-950 font-bold'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            ফ্রি ক্রপ (মুক্ত)
          </button>
        </div>

        {/* Main Crop Viewport */}
        <div className="relative flex-1 min-h-[280px] max-h-[50vh] sm:max-h-[56vh] bg-black/95 flex items-center justify-center p-3 select-none overflow-hidden">
          <div
            ref={containerRef}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className="relative max-w-full max-h-full flex items-center justify-center touch-none"
            style={{ transform: `scale(${zoom})`, transition: 'transform 0.15s ease-out' }}
          >
            {/* Source Canvas */}
            <canvas ref={canvasRef} className="max-w-full max-h-[46vh] object-contain shadow-lg block rounded-lg" />

            {/* Dark Mask Overlay around crop region */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                boxShadow: `0 0 0 9999px rgba(0, 0, 0, 0.72)`,
                left: `${cropRect.x * 100}%`,
                top: `${cropRect.y * 100}%`,
                width: `${cropRect.w * 100}%`,
                height: `${cropRect.h * 100}%`,
              }}
            />

            {/* Active Crop Box with Golden Handles */}
            <div
              onPointerDown={(e) => handlePointerDown(e, 'move')}
              className="absolute border-2 border-amber-400 cursor-move transition-shadow"
              style={{
                left: `${cropRect.x * 100}%`,
                top: `${cropRect.y * 100}%`,
                width: `${cropRect.w * 100}%`,
                height: `${cropRect.h * 100}%`,
                boxShadow: '0 0 15px rgba(255, 215, 0, 0.4)',
              }}
            >
              {/* Guidelines */}
              <div className="absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none opacity-40">
                <div className="border-r border-b border-amber-300" />
                <div className="border-r border-b border-amber-300" />
                <div className="border-b border-amber-300" />
                <div className="border-r border-b border-amber-300" />
                <div className="border-r border-b border-amber-300" />
                <div className="border-b border-amber-300" />
                <div className="border-r border-b border-amber-300" />
                <div className="border-r border-b border-amber-300" />
                <div />
              </div>

              {/* Corner Handles */}
              <div
                onPointerDown={(e) => handlePointerDown(e, 'nw')}
                className="absolute -top-3 -left-3 w-7 h-7 bg-amber-400 border-2 border-black rounded-full cursor-nwse-resize active:scale-125 transition-transform"
              />
              <div
                onPointerDown={(e) => handlePointerDown(e, 'se')}
                className="absolute -bottom-3 -right-3 w-7 h-7 bg-amber-400 border-2 border-black rounded-full cursor-nwse-resize active:scale-125 transition-transform"
              />

              {/* Center move indicator label */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none px-2 py-0.5 rounded bg-black/60 text-[10px] text-amber-300 font-bold backdrop-blur-xs">
                টেনে সরান
              </div>
            </div>
          </div>
        </div>

        {/* Toolbar: Rotate, Flip, Zoom */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 px-4 bg-slate-950/80 border-t border-slate-800 text-xs text-slate-300">
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              onClick={() => setRotation((r) => (r - 90 + 360) % 360)}
              title="বাম দিকে ৯০ ডিগ্রি ঘোরান"
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 transition"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={() => setRotation((r) => (r + 90) % 360)}
              title="ডান দিকে ৯০ ডিগ্রি ঘোরান"
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-200 transition"
            >
              <RotateCw className="w-4 h-4" />
            </button>
            <button
              onClick={() => setFlipH((f) => !f)}
              title="আড়াআড়ি উল্টান"
              className={`p-2 rounded-xl border transition ${
                flipH ? 'bg-amber-500/20 border-amber-500 text-amber-300' : 'bg-slate-800 border-transparent hover:bg-slate-700'
              }`}
            >
              <FlipHorizontal className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setZoom((z) => Math.max(0.6, z - 0.1))}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="w-10 text-center font-mono text-[11px] text-amber-400">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom((z) => Math.min(2.0, z + 0.1))}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Bottom Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-3 px-4 bg-slate-900 border-t border-slate-800">
          {onAutoDownloadChange ? (
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoDownloadOnCut}
                onChange={(e) => onAutoDownloadChange(e.target.checked)}
                className="w-4 h-4 rounded text-amber-500 focus:ring-amber-400 bg-slate-800 border-slate-700"
              />
              <span className="text-xs sm:text-sm font-medium text-amber-300">
                কাটিং সম্পন্ন হলে ৫৫ কেবি সাইজে <span className="font-bold underline">অটো গ্যালারিতে সেভ</span> করুন
              </span>
            </label>
          ) : (
            <div className="text-xs text-slate-400">
              কাটিং শেষে স্বয়ংক্রিয়ভাবে প্রসেস হবে
            </div>
          )}

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={onClose}
              className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs sm:text-sm font-medium transition"
            >
              বাতিল
            </button>
            <button
              onClick={executeCrop}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl gold-gradient text-slate-950 font-bold text-xs sm:text-sm shadow-md active:scale-95 transition"
            >
              <Check className="w-4 h-4" />
              <span>কাটিং সম্পন্ন করুন</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
