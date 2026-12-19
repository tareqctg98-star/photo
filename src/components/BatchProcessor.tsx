import React, { useState, useEffect, forwardRef, useImperativeHandle } from 'react';
import {
  Layers,
  Download,
  Trash2,
  Play,
  CheckCircle,
  FileArchive,
  RefreshCw,
  Plus,
  Zap,
  ArrowRight,
  Sliders
} from 'lucide-react';
import JSZip from 'jszip';
import type { ImageFileItem, ResizeSettings, ThemeMode, PresetItem } from '../types';
import {
  compressImageUnderTargetKb,
  formatFileSize,
  downloadBlob,
  loadImage,
  fileToDataUrl
} from '../utils/imageCompressor';
import { PHOTO_PRESETS } from '../utils/presets';
import { ImageUploader } from './ImageUploader';

export interface BatchProcessorHandle {
  download: () => Promise<boolean>;
  clear: () => boolean;
}

interface BatchProcessorProps {
  initialItems?: ImageFileItem[];
  theme: ThemeMode;
  onNotify: (msg: string, type?: 'success' | 'info') => void;
  onStateChange?: (state: { count: number; doneCount: number }) => void;
}

export const BatchProcessor = forwardRef<BatchProcessorHandle, BatchProcessorProps>(({
  initialItems = [],
  theme,
  onNotify,
  onStateChange,
}, ref) => {
  const [items, setItems] = useState<ImageFileItem[]>(initialItems);
  const [targetKb, setTargetKb] = useState<number>(55);
  const [selectedPreset, setSelectedPreset] = useState<string>('govt-job-photo');
  const [customW, setCustomW] = useState<number>(300);
  const [customH, setCustomH] = useState<number>(300);
  const [enhanceFace, setEnhanceFace] = useState<boolean>(true);
  const [isProcessingAll, setIsProcessingAll] = useState<boolean>(false);
  const [progress, setProgress] = useState<{ current: number; total: number }>({ current: 0, total: 0 });

  // Add more files to batch
  const handleAddFiles = async (files: File[]) => {
    const newItems: ImageFileItem[] = [];
    for (const file of files) {
      try {
        const dataUrl = await fileToDataUrl(file);
        const img = await loadImage(dataUrl);
        newItems.push({
          id: `${file.name}-${Date.now()}-${Math.random()}`,
          file,
          name: file.name,
          originalSize: file.size,
          originalWidth: img.width,
          originalHeight: img.height,
          dataUrl,
          status: 'idle',
        });
      } catch (e) {
        console.error('Error loading file:', e);
      }
    }
    setItems((prev) => [...prev, ...newItems]);
    onNotify(`${files.length}টি ছবি ব্যাচে যুক্ত করা হয়েছে`);
  };

  // Preset selector
  const handlePresetChange = (presetId: string) => {
    setSelectedPreset(presetId);
    const p = PHOTO_PRESETS.find((x) => x.id === presetId);
    if (p) {
      setCustomW(p.width);
      setCustomH(p.height);
      setTargetKb(p.targetKb);
    }
  };

  // Process all items in batch
  const processAll = async () => {
    if (items.length === 0) return;
    setIsProcessingAll(true);
    setProgress({ current: 0, total: items.length });

    const updated = [...items];

    for (let i = 0; i < updated.length; i++) {
      const item = updated[i];
      item.status = 'processing';
      setItems([...updated]);

      try {
        const img = await loadImage(item.dataUrl);
        const batchSettings: ResizeSettings = {
          targetKb,
          strictMax: true,
          width: customW,
          height: customH,
          keepAspectRatio: false,
          format: 'image/jpeg',
          autoDownloadOnCut: false,
          removeBg: false,
          bgType: 'white',
          bgColor: '#ffffff',
          bgThreshold: 28,
          enhanceFace,
          brightness: 5,
          contrast: 10,
          sharpness: 30,
          saturation: 5,
        };

        const result = await compressImageUnderTargetKb(img, batchSettings);
        item.processedBlob = result.blob;
        item.processedDataUrl = result.dataUrl;
        item.processedSize = result.sizeBytes;
        item.processedWidth = result.width;
        item.processedHeight = result.height;
        item.status = 'done';
      } catch (err) {
        item.status = 'error';
        item.errorMessage = 'প্রসেসিং ব্যর্থ';
      }

      setProgress({ current: i + 1, total: updated.length });
      setItems([...updated]);
    }

    setIsProcessingAll(false);
    onNotify(`সবগুলো ${items.length}টি ছবি ৫৫ কেবি সাইজের নিচে রূপান্তর সম্পন্ন! 🎉`, 'success');
  };

  // Download all as ZIP
  const downloadAllZip = async () => {
    const doneItems = items.filter((x) => x.status === 'done' && x.processedBlob);
    if (doneItems.length === 0) {
      onNotify('ডাউনলোড করার মতো কোনো প্রসেস করা ছবি নেই। প্রথমে রূপান্তর করুন।');
      return false;
    }

    const zip = new JSZip();
    doneItems.forEach((item, index) => {
      const baseName = item.name.replace(/\.[^/.]+$/, '');
      const filename = `${index + 1}_${baseName}_55kb.jpg`;
      if (item.processedBlob) {
        zip.file(filename, item.processedBlob);
      }
    });

    const content = await zip.generateAsync({ type: 'blob' });
    downloadBlob(content, `photo-resizer-55kb-batch-${Date.now()}.zip`);
    onNotify('সব ছবি একসাথে জিপ (ZIP) ফাইলে ডাউনলোড শুরু হয়েছে!', 'success');
    return true;
  };

  // Remove single item
  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((x) => x.id !== id));
  };

  const doneCount = items.filter((x) => x.status === 'done').length;

  useEffect(() => {
    onStateChange?.({ count: items.length, doneCount });
  }, [items.length, doneCount, onStateChange]);

  useImperativeHandle(ref, () => ({
    download: downloadAllZip,
    clear: () => {
      const hadItems = items.length > 0;
      setItems([]);
      return hadItems;
    },
  }));

  return (
    <div className="w-full space-y-6 animate-in fade-in duration-300">
      {/* If empty, show uploader */}
      {items.length === 0 ? (
        <div className="max-w-2xl mx-auto py-6">
          <div className="text-center mb-6">
            <h2 className={`text-xl sm:text-2xl font-black mb-2 ${theme === 'gold' ? 'gold-text' : 'text-white'}`}>
              এক সাথে একাধিক ছবি প্রসেসিং (ব্যাচ মোড)
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              ৫টি, ১০টি বা তার বেশি ছবি একসাথে নির্বাচন করুন — প্রতিটি ছবি ৫৫ কেবি সাইজের ভেতর অপ্টিমাইজ হবে।
            </p>
          </div>
          <ImageUploader onImagesSelected={handleAddFiles} multiple={true} theme={theme} />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Top Control Bar for Batch */}
          <div className={`p-4 sm:p-5 rounded-3xl border shadow-xl ${
            theme === 'gold' ? 'gold-card border-amber-500/30' : 'bg-slate-900 border-slate-800'
          }`}>
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <span>ব্যাচ প্রসেসিং তালিকা ({items.length}টি ছবি)</span>
                    <span className="px-2 py-0.5 rounded-full text-xs bg-amber-500/20 text-amber-400 border border-amber-500/30">
                      সর্বোচ্চ {targetKb} KB
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    {doneCount} / {items.length} টি ছবি প্রস্তুত সম্পন্ন
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={processAll}
                  disabled={isProcessingAll}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold shadow-md transition active:scale-95 disabled:opacity-50 ${
                    theme === 'gold'
                      ? 'gold-gradient text-slate-950 hover:brightness-110 shadow-amber-500/20'
                      : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                  }`}
                >
                  {isProcessingAll ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>প্রসেস হচ্ছে ({progress.current}/{progress.total})...</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      <span>সবগুলো ৫৫KB-তে রূপান্তর করুন</span>
                    </>
                  )}
                </button>

                {doneCount > 0 && (
                  <button
                    type="button"
                    onClick={downloadAllZip}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold shadow-md transition active:scale-95"
                  >
                    <FileArchive className="w-4 h-4" />
                    <span>সবগুলো জিপ (ZIP) ডাউনলোড</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setItems([])}
                  title="তালিকা খালি করুন"
                  className="p-2.5 rounded-xl bg-slate-800 hover:bg-red-950/60 hover:text-red-400 text-slate-400 transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Batch Options (Resolution & Presets) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-3 pt-4 text-xs">
              <div>
                <span className="text-slate-400 block mb-1 font-semibold">স্ট্যান্ডার্ড প্রিসেট:</span>
                <select
                  value={selectedPreset}
                  onChange={(e) => handlePresetChange(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:border-amber-500 font-medium"
                >
                  {PHOTO_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nameBangla} ({p.width}×{p.height})
                    </option>
                  ))}
                  <option value="custom">কাস্টম সাইজ</option>
                </select>
              </div>

              <div>
                <span className="text-slate-400 block mb-1 font-semibold">রেজোলিউশন (পিক্সেল):</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={customW}
                    onChange={(e) => setCustomW(parseInt(e.target.value, 10) || 100)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2 py-2 text-center font-mono text-white"
                  />
                  <span className="text-slate-500">×</span>
                  <input
                    type="number"
                    value={customH}
                    onChange={(e) => setCustomH(parseInt(e.target.value, 10) || 100)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-2 py-2 text-center font-mono text-white"
                  />
                </div>
              </div>

              <div>
                <span className="text-slate-400 block mb-1 font-semibold">সর্বোচ্চ ফাইলের সাইজ:</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={targetKb}
                    onChange={(e) => setTargetKb(parseInt(e.target.value, 10) || 55)}
                    className="w-20 bg-slate-950 border border-slate-800 rounded-xl px-2 py-2 text-center font-mono text-amber-400 font-bold"
                  />
                  <span className="text-slate-400 font-mono">KB MAX</span>
                </div>
              </div>

              <div className="flex items-end">
                <label className="flex items-center gap-2 cursor-pointer bg-slate-950 p-2.5 rounded-xl border border-slate-800 w-full select-none">
                  <input
                    type="checkbox"
                    checked={enhanceFace}
                    onChange={(e) => setEnhanceFace(e.target.checked)}
                    className="w-4 h-4 rounded text-amber-500 bg-slate-800 border-slate-700"
                  />
                  <span className="text-xs text-amber-300 font-medium">রিয়াল ফেস ঠিক রেখে শার্প করা</span>
                </label>
              </div>
            </div>
          </div>

          {/* Grid of Images */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {items.map((item, idx) => (
              <div
                key={item.id}
                className={`relative rounded-2xl border p-3 flex flex-col justify-between overflow-hidden shadow-md transition-all ${
                  item.status === 'done'
                    ? 'border-emerald-500/40 bg-slate-900/90'
                    : 'border-slate-800 bg-slate-900/50'
                }`}
              >
                <div className="relative w-full h-44 bg-slate-950 rounded-xl overflow-hidden mb-2 flex items-center justify-center">
                  <img
                    src={item.processedDataUrl || item.dataUrl}
                    alt={item.name}
                    className="max-h-full max-w-full object-contain"
                  />

                  {/* Top Badge: Status */}
                  <div className="absolute top-2 left-2">
                    {item.status === 'done' ? (
                      <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-950/80 border border-emerald-500/60 text-emerald-300 font-bold text-[10px]">
                        <CheckCircle className="w-3 h-3 text-emerald-400" />
                        <span>৫৫KB সম্পন্ন</span>
                      </span>
                    ) : item.status === 'processing' ? (
                      <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-950/80 border border-amber-500/60 text-amber-300 font-bold text-[10px]">
                        <RefreshCw className="w-3 h-3 animate-spin" />
                        <span>প্রসেস হচ্ছে</span>
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-md bg-slate-800/80 text-slate-300 text-[10px]">
                        অপেক্ষমাণ
                      </span>
                    )}
                  </div>

                  {/* Remove Button */}
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/70 text-slate-300 hover:text-red-400 hover:bg-black transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Details */}
                <div className="space-y-1 text-xs">
                  <p className="font-semibold text-white truncate" title={item.name}>
                    {idx + 1}. {item.name}
                  </p>

                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>মূল: {formatFileSize(item.originalSize)}</span>
                    <ArrowRight className="w-3 h-3 text-amber-500" />
                    <span className="font-bold text-emerald-400">
                      {item.processedSize ? formatFileSize(item.processedSize) : '—'}
                    </span>
                  </div>
                </div>

                {/* Download Button for individual card */}
                {item.status === 'done' && item.processedBlob && (
                  <button
                    type="button"
                    onClick={() => downloadBlob(item.processedBlob!, `photo-55kb-${item.name}`)}
                    className="mt-3 w-full flex items-center justify-center gap-1.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold border border-amber-500/30 transition active:scale-95"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>ডাউনলোড ({formatFileSize(item.processedSize!)})</span>
                  </button>
                )}
              </div>
            ))}

            {/* Add More Card */}
            <div
              onClick={() => {
                const input = document.createElement('input');
                input.type = 'file';
                input.multiple = true;
                input.accept = 'image/*';
                input.onchange = (e) => {
                  const files = (e.target as HTMLInputElement).files;
                  if (files) handleAddFiles(Array.from(files));
                };
                input.click();
              }}
              className="min-h-[220px] rounded-2xl border-2 border-dashed border-slate-700 hover:border-amber-500/60 bg-slate-950/40 hover:bg-slate-900/60 flex flex-col items-center justify-center p-4 cursor-pointer text-center transition group"
            >
              <div className="p-3 rounded-full bg-slate-800 text-amber-400 group-hover:scale-110 transition-transform mb-2">
                <Plus className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold text-slate-300 group-hover:text-amber-300">
                আরও ছবি যুক্ত করুন
              </span>
              <span className="text-[10px] text-slate-500 mt-0.5">গ্যালারি বা ফাইল থেকে</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

BatchProcessor.displayName = 'BatchProcessor';
