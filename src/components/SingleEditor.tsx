import React, { useState, useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import {
  Crop as CropIcon,
  Download,
  RotateCcw,
  Sparkles,
  Scissors,
  Check,
  AlertCircle,
  Eye,
  Sliders,
  Maximize2,
  Lock,
  Unlock,
  Palette,
  UserCheck,
  Zap,
  ArrowRight,
  Info
} from 'lucide-react';
import type { ImageFileItem, ResizeSettings, ThemeMode, PresetItem } from '../types';
import {
  compressImageUnderTargetKb,
  formatFileSize,
  downloadBlob,
  loadImage,
  toBengaliNumber
} from '../utils/imageCompressor';
import { PresetsBar } from './PresetsBar';
import { CropModal } from './CropModal';

export interface SingleEditorHandle {
  download: () => boolean;
  openSizeCustom: () => void;
}

interface SingleEditorProps {
  imageItem: ImageFileItem;
  theme: ThemeMode;
  onClear: () => void;
  onNotify: (msg: string, type?: 'success' | 'info') => void;
}

export const SingleEditor = forwardRef<SingleEditorHandle, SingleEditorProps>(({
  imageItem,
  theme,
  onClear,
  onNotify,
}, ref) => {
  // Working image source (original or cropped)
  const [currentSrc, setCurrentSrc] = useState<string>(imageItem.dataUrl);

  // Settings
  const [settings, setSettings] = useState<ResizeSettings>({
    targetKb: 55, // Strictly 55KB default
    strictMax: true,
    width: imageItem.originalWidth || 300,
    height: imageItem.originalHeight || 300,
    keepAspectRatio: true,
    format: 'image/jpeg',
    autoDownloadOnCut: true, // auto save to gallery upon cut
    removeBg: false,
    bgType: 'white',
    bgColor: '#ffffff',
    bgThreshold: 28,
    enhanceFace: true, // Preserve & enhance face
    brightness: 5,
    contrast: 10,
    sharpness: 35,
    saturation: 5,
  });

  // State
  const [aspectRatioValue, setAspectRatioValue] = useState<number>(
    (imageItem.originalWidth || 1) / (imageItem.originalHeight || 1)
  );
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [processedResult, setProcessedResult] = useState<{
    blob: Blob;
    dataUrl: string;
    width: number;
    height: number;
    sizeBytes: number;
  } | null>(null);

  const [activeAspectPreset, setActiveAspectPreset] = useState<'1:1' | 'passport' | 'sign' | 'free' | 'nid'>('1:1');
  const [activePresetId, setActivePresetId] = useState<string>('govt-job-photo');
  const [isCropOpen, setIsCropOpen] = useState<boolean>(false);
  const [previewTab, setPreviewTab] = useState<'processed' | 'original'>('processed');
  const [activeSettingsTab, setActiveSettingsTab] = useState<'size' | 'bg' | 'face'>('size');

  // Debounce ref for live slider processing
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const settingsPanelRef = useRef<HTMLDivElement>(null);

  // Initial setup: automatically choose 300x300 or aspect-proportional dimensions
  useEffect(() => {
    const origW = imageItem.originalWidth || 800;
    const origH = imageItem.originalHeight || 800;
    const ratio = origW / origH;
    setAspectRatioValue(ratio);

    // If close to square, set 300x300 as default
    if (ratio >= 0.8 && ratio <= 1.25) {
      setSettings((s) => ({ ...s, width: 300, height: 300 }));
    } else {
      const targetW = Math.min(origW, 600);
      const targetH = Math.round(targetW / ratio);
      setSettings((s) => ({ ...s, width: targetW, height: targetH }));
    }
  }, [imageItem]);

  // Main processing function
  const runCompression = async (srcToUse: string, settingsToUse: ResizeSettings) => {
    setIsProcessing(true);
    try {
      const img = await loadImage(srcToUse);
      const res = await compressImageUnderTargetKb(img, settingsToUse);
      setProcessedResult(res);
      return res;
    } catch (err) {
      console.error('Processing error:', err);
      onNotify('ছবি প্রসেসিংয়ে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
    } finally {
      setIsProcessing(false);
    }
  };

  // Re-run compression when settings or source change
  useEffect(() => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      runCompression(currentSrc, settings);
    }, 180);

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [currentSrc, settings]);

  // Handle Preset Selection with instant smart center-crop
  const handleSelectPreset = async (preset: PresetItem) => {
    setActivePresetId(preset.id);
    try {
      // Perform intelligent center-crop to preset aspect ratio
      const img = await loadImage(imageItem.dataUrl);
      const targetRatio = preset.width / preset.height;
      const imgRatio = img.width / img.height;

      let cropW = img.width;
      let cropH = img.height;
      let cropX = 0;
      let cropY = 0;

      if (imgRatio > targetRatio) {
        cropW = Math.round(img.height * targetRatio);
        cropX = Math.round((img.width - cropW) / 2);
      } else {
        cropH = Math.round(img.width / targetRatio);
        cropY = Math.round((img.height - cropH) / 2);
      }

      const canvas = document.createElement('canvas');
      canvas.width = cropW;
      canvas.height = cropH;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
        const croppedDataUrl = canvas.toDataURL('image/jpeg', 0.95);
        setCurrentSrc(croppedDataUrl);
      }

      let aspectP: '1:1' | 'passport' | 'sign' | 'free' | 'nid' = '1:1';
      if (preset.id === 'govt-job-photo' || preset.id === 'profile') aspectP = '1:1';
      else if (preset.id === 'govt-job-sign') aspectP = 'sign';
      else if (preset.id === 'passport' || preset.id === 'stamp') aspectP = 'passport';
      else if (preset.id === 'nid') aspectP = 'nid';
      setActiveAspectPreset(aspectP);

      const newSettings: ResizeSettings = {
        ...settings,
        width: preset.width,
        height: preset.height,
        targetKb: preset.targetKb,
        keepAspectRatio: false,
      };
      setSettings(newSettings);
      onNotify(`✓ প্রিসেট সক্রিয়: ${preset.nameBangla} (${preset.width}×${preset.height} px)`, 'success');
    } catch (err) {
      console.error('Preset crop error:', err);
    }
  };

  // Dimension Handlers
  const handleWidthChange = (newW: number) => {
    const val = Math.max(10, newW);
    if (settings.keepAspectRatio && aspectRatioValue > 0) {
      const newH = Math.round(val / aspectRatioValue);
      setSettings((s) => ({ ...s, width: val, height: newH }));
    } else {
      setSettings((s) => ({ ...s, width: val }));
    }
  };

  const handleHeightChange = (newH: number) => {
    const val = Math.max(10, newH);
    if (settings.keepAspectRatio && aspectRatioValue > 0) {
      const newW = Math.round(val * aspectRatioValue);
      setSettings((s) => ({ ...s, width: newW, height: val }));
    } else {
      setSettings((s) => ({ ...s, height: val }));
    }
  };

  // Crop Complete
  const handleCropComplete = async (croppedDataUrl: string) => {
    setCurrentSrc(croppedDataUrl);
    setIsCropOpen(false);

    // Update aspect ratio based on cropped image
    const croppedImg = await loadImage(croppedDataUrl);
    const newRatio = croppedImg.width / croppedImg.height;
    setAspectRatioValue(newRatio);

    const updatedSettings: ResizeSettings = {
      ...settings,
      width: croppedImg.width > 600 ? 300 : croppedImg.width,
      height: croppedImg.width > 600 ? Math.round(300 / newRatio) : croppedImg.height,
    };
    setSettings(updatedSettings);

    // Run compression immediately
    const res = await runCompression(croppedDataUrl, updatedSettings);

    // If auto-download on cut is enabled, automatically download to mobile gallery!
    if (settings.autoDownloadOnCut && res) {
      const filename = `photo-55kb-${Date.now()}.jpg`;
      downloadBlob(res.blob, filename);
      onNotify('কাটিং সফল! ৫৫ কেবি সাইজে মোবাইল গ্যালারিতে অটো ডাউনলোড সম্পন্ন হয়েছে 🎉', 'success');
    } else {
      onNotify('কাটিং সফলভাবে সম্পন্ন হয়েছে!');
    }
  };

  // Download Action
  const handleDownload = () => {
    if (!processedResult) return false;
    const ext = settings.removeBg && settings.bgType === 'transparent' ? 'webp' : 'jpg';
    const filename = `${imageItem.name.replace(/\.[^/.]+$/, '')}-resized-55kb.${ext}`;
    downloadBlob(processedResult.blob, filename);
    onNotify('ছবিটি সফলভাবে ডাউনলোড হয়েছে!', 'success');
    return true;
  };

  useImperativeHandle(ref, () => ({
    download: handleDownload,
    openSizeCustom: () => {
      setActiveSettingsTab('size');
      settingsPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
  }));

  const isWithinLimit = (processedResult?.sizeBytes || 0) <= settings.targetKb * 1024;

  return (
    <div className="w-full space-y-6 animate-in fade-in duration-300">
      {/* Top Presets Bar */}
      <PresetsBar
        currentWidth={settings.width}
        currentHeight={settings.height}
        onSelectPreset={handleSelectPreset}
        theme={theme}
      />

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Image Previews & Actions (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Preview Card */}
          <div className={`p-4 sm:p-5 rounded-3xl border flex flex-col items-center shadow-xl ${
            theme === 'gold' ? 'gold-card border-amber-500/30' : 'bg-slate-900 border-slate-800'
          }`}>
            {/* Header of Preview Card */}
            <div className="w-full flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-300">লাইভ প্রিভিউ:</span>
                <div className="flex bg-slate-950/80 p-0.5 rounded-xl border border-slate-800">
                  <button
                    onClick={() => setPreviewTab('processed')}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                      previewTab === 'processed'
                        ? 'gold-gradient text-slate-950 shadow-xs'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    নতুন আউটপুট (৫৫KB)
                  </button>
                  <button
                    onClick={() => setPreviewTab('original')}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                      previewTab === 'original'
                        ? 'bg-slate-700 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    আসল ছবি
                  </button>
                </div>
              </div>

              {/* Status Badge */}
              {processedResult && (
                <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
                  isWithinLimit
                    ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/40'
                    : 'bg-amber-950/60 text-amber-300 border border-amber-500/40'
                }`}>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{formatFileSize(processedResult.sizeBytes)}</span>
                  <span className="text-[10px] text-emerald-400/80">(৫৫ KB এর মধ্যে)</span>
                </div>
              )}
            </div>

            {/* Image Canvas Box */}
            <div className="relative w-full min-h-[300px] max-h-[460px] bg-slate-950/80 rounded-2xl flex items-center justify-center p-3 overflow-hidden border border-slate-800/80">
              {/* Checkerboard background for transparency preview */}
              <div
                className="absolute inset-0 opacity-15 pointer-events-none"
                style={{
                  backgroundImage:
                    'radial-gradient(circle, #cbd5e1 10%, transparent 11%), radial-gradient(circle, #cbd5e1 10%, transparent 11%)',
                  backgroundSize: '16px 16px',
                  backgroundPosition: '0 0, 8px 8px',
                }}
              />

              {isProcessing && (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/60 backdrop-blur-xs">
                  <div className="w-9 h-9 rounded-full border-3 border-amber-400 border-t-transparent animate-spin mb-2" />
                  <span className="text-xs text-amber-300 font-bold">৫৫ কেবি সাইজে অপ্টিমাইজ হচ্ছে...</span>
                </div>
              )}

              {previewTab === 'processed' ? (
                processedResult ? (
                  <img
                    src={processedResult.dataUrl}
                    alt="প্রসেস করা ছবি"
                    className="max-h-[420px] max-w-full object-contain rounded-lg shadow-xl"
                  />
                ) : (
                  <div className="text-slate-500 text-sm">প্রসেস হচ্ছে...</div>
                )
              ) : (
                <img
                  src={imageItem.dataUrl}
                  alt="মূল ছবি"
                  className="max-h-[420px] max-w-full object-contain rounded-lg shadow-xl"
                />
              )}
            </div>

            {/* Comparison Metrics Strip */}
            <div className="w-full mt-4 p-3 rounded-2xl bg-slate-950/60 border border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-slate-400">মূল সাইজ:</span>
                <span className="font-mono text-slate-200 font-semibold">
                  {formatFileSize(imageItem.originalSize)} ({imageItem.originalWidth}×{imageItem.originalHeight})
                </span>
              </div>

              <ArrowRight className="w-4 h-4 text-amber-400 hidden sm:block" />

              <div className="flex items-center gap-2">
                <span className="text-amber-400 font-semibold">নতুন সাইজ:</span>
                <span className="font-mono text-emerald-400 font-bold">
                  {processedResult ? formatFileSize(processedResult.sizeBytes) : '...'} ({settings.width}×{settings.height})
                </span>
              </div>
            </div>

            {/* Quick Action Buttons Row */}
            <div className="w-full mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setIsCropOpen(true)}
                className={`flex items-center justify-center gap-2 py-3 px-3 rounded-2xl text-xs sm:text-sm font-bold border transition active:scale-95 ${
                  theme === 'gold'
                    ? 'border-amber-500/50 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
                    : 'border-slate-700 bg-slate-800 text-white hover:bg-slate-700'
                }`}
              >
                <Scissors className="w-4 h-4 text-amber-400" />
                <span>কাটিং ও ক্রপ করুন</span>
              </button>

              <button
                type="button"
                onClick={handleDownload}
                disabled={!processedResult}
                className={`col-span-1 sm:col-span-2 flex items-center justify-center gap-2 py-3 px-4 rounded-2xl text-xs sm:text-sm font-bold shadow-lg transition active:scale-95 disabled:opacity-50 ${
                  theme === 'gold'
                    ? 'gold-gradient text-slate-950 hover:brightness-110 shadow-amber-500/20'
                    : 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 hover:from-amber-400 hover:to-amber-500'
                }`}
              >
                <Download className="w-4 h-4" />
                <span>গ্যালারিতে ডাউনলোড ({processedResult ? formatFileSize(processedResult.sizeBytes) : '৫৫ KB'})</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Customization Controls (5 cols) */}
        <div ref={settingsPanelRef} className="lg:col-span-5 space-y-4 scroll-mt-36">
          <div className={`p-4 sm:p-5 rounded-3xl border shadow-xl ${
            theme === 'gold' ? 'gold-card border-amber-500/30' : 'bg-slate-900 border-slate-800'
          }`}>
            {/* Control Tabs */}
            <div className="grid grid-cols-3 gap-1 bg-slate-950/80 p-1 rounded-2xl border border-slate-800 mb-5">
              <button
                onClick={() => setActiveSettingsTab('size')}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition ${
                  activeSettingsTab === 'size'
                    ? 'gold-gradient text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>সাইজ ও KB</span>
              </button>

              <button
                onClick={() => setActiveSettingsTab('bg')}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition ${
                  activeSettingsTab === 'bg'
                    ? 'gold-gradient text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                <span>ব্যাকগ্রাউন্ড</span>
              </button>

              <button
                onClick={() => setActiveSettingsTab('face')}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition ${
                  activeSettingsTab === 'face'
                    ? 'gold-gradient text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>ফেস ডিজাইন</span>
              </button>
            </div>

            {/* TAB 1: Size & KB Settings */}
            {activeSettingsTab === 'size' && (
              <div className="space-y-4">
                {/* 55KB Strict Condition Banner */}
                <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Zap className="w-5 h-5 text-amber-400 shrink-0" />
                    <div>
                      <h4 className="text-xs font-bold text-amber-300">৫৫ কেবি সর্বোচ্চ লিমিট সক্রিয়</h4>
                      <p className="text-[10px] text-slate-400">ছবি কখনো ৫৫ কেবি অতিক্রম করবে না</p>
                    </div>
                  </div>
                  <span className="px-2 py-1 rounded-lg bg-amber-500 text-slate-950 font-black text-xs">
                    {settings.targetKb} KB MAX
                  </span>
                </div>

                {/* Target KB Slider / Adjustment */}
                <div>
                  <div className="flex items-center justify-between text-xs font-semibold mb-1">
                    <span className="text-slate-300">ফাইলের সর্বোচ্চ সাইজ (KB):</span>
                    <span className="font-mono text-amber-400">{settings.targetKb} KB</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    step="5"
                    value={settings.targetKb}
                    onChange={(e) => setSettings({ ...settings, targetKb: parseInt(e.target.value, 10) })}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 mt-1 font-mono">
                    <span>২০ KB</span>
                    <span className="text-amber-400 font-bold">৫৫ KB (ডিফল্ট)</span>
                    <span>১০০ KB</span>
                  </div>
                </div>

                {/* Width & Height Inputs */}
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-bold text-slate-300">রেজোলিউশন (পিক্সেল):</label>
                    <button
                      type="button"
                      onClick={() => setSettings({ ...settings, keepAspectRatio: !settings.keepAspectRatio })}
                      className="flex items-center gap-1 text-[11px] text-amber-400 hover:underline"
                    >
                      {settings.keepAspectRatio ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                      <span>{settings.keepAspectRatio ? 'রেশিও লক করা' : 'স্বাধীন সাইজ'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="text-[11px] text-slate-400 mb-1 block">প্রস্থ (Width):</span>
                      <div className="relative">
                        <input
                          type="number"
                          value={settings.width}
                          onChange={(e) => handleWidthChange(parseInt(e.target.value, 10) || 0)}
                          className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-sm text-white font-mono focus:outline-none"
                        />
                        <span className="absolute right-3 top-2.5 text-[11px] text-slate-500">px</span>
                      </div>
                    </div>

                    <div>
                      <span className="text-[11px] text-slate-400 mb-1 block">উচ্চতা (Height):</span>
                      <div className="relative">
                        <input
                          type="number"
                          value={settings.height}
                          onChange={(e) => handleHeightChange(parseInt(e.target.value, 10) || 0)}
                          className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-sm text-white font-mono focus:outline-none"
                        />
                        <span className="absolute right-3 top-2.5 text-[11px] text-slate-500">px</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Auto download to mobile gallery checkbox */}
                <div className="pt-2 border-t border-slate-800">
                  <label className="flex items-start gap-2.5 cursor-pointer p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 hover:border-amber-500/40 transition">
                    <input
                      type="checkbox"
                      checked={settings.autoDownloadOnCut}
                      onChange={(e) => setSettings({ ...settings, autoDownloadOnCut: e.target.checked })}
                      className="mt-0.5 w-4 h-4 rounded text-amber-500 focus:ring-amber-400 bg-slate-800 border-slate-700"
                    />
                    <div className="text-xs">
                      <span className="font-bold text-amber-300 block">কাটিং শেষে অটো গ্যালারিতে সেভ</span>
                      <span className="text-slate-400 text-[11px]">
                        ছবি ক্রপ ও কাটিং করার পরপরই ৫৫ কেবি সাইজে মোবাইল গ্যালারি / ডাউনলোডে জমা হবে।
                      </span>
                    </div>
                  </label>
                </div>
              </div>
            )}

            {/* TAB 2: Background Removal Settings */}
            {activeSettingsTab === 'bg' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-white">অটো ব্যাকগ্রাউন্ড রিমুভার</h4>
                    <p className="text-[10px] text-slate-400">ব্যাকগ্রাউন্ড শনাক্ত করে স্বচ্ছ বা রঙ পরিবর্তন করুন</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSettings({ ...settings, removeBg: !settings.removeBg })}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      settings.removeBg ? 'bg-amber-500' : 'bg-slate-700'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        settings.removeBg ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {settings.removeBg && (
                  <div className="space-y-4 pt-3 border-t border-slate-800 animate-in fade-in">
                    <div>
                      <span className="text-xs font-bold text-slate-300 mb-2 block">ব্যাকগ্রাউন্ড পছন্দ করুন:</span>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setSettings({ ...settings, bgType: 'transparent' })}
                          className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 transition ${
                            settings.bgType === 'transparent'
                              ? 'gold-gradient text-slate-950 font-bold'
                              : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          <div className="w-4 h-4 rounded border border-slate-600 bg-slate-700 opacity-60" />
                          <span>স্বচ্ছ (Transparent)</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setSettings({ ...settings, bgType: 'white' })}
                          className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 transition ${
                            settings.bgType === 'white'
                              ? 'gold-gradient text-slate-950 font-bold'
                              : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          <div className="w-4 h-4 rounded border border-slate-300 bg-white" />
                          <span>পাসপোর্ট সাদা (White)</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setSettings({ ...settings, bgType: 'blue' })}
                          className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 transition ${
                            settings.bgType === 'blue'
                              ? 'gold-gradient text-slate-950 font-bold'
                              : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          <div className="w-4 h-4 rounded bg-blue-700" />
                          <span>স্টুডিও নীল (Blue)</span>
                        </button>

                        <div className="flex items-center gap-2 bg-slate-950 p-1.5 px-2.5 rounded-xl border border-slate-800">
                          <input
                            type="color"
                            value={settings.bgColor}
                            onChange={(e) => setSettings({ ...settings, bgType: 'custom', bgColor: e.target.value })}
                            className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent"
                          />
                          <span className="text-xs text-slate-300">কাস্টম কালার</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-semibold mb-1">
                        <span className="text-slate-300">রিমুভার সংবেদনশীলতা (Sensitivity):</span>
                        <span className="text-amber-400 font-mono">{settings.bgThreshold}</span>
                      </div>
                      <input
                        type="range"
                        min="10"
                        max="60"
                        value={settings.bgThreshold}
                        onChange={(e) => setSettings({ ...settings, bgThreshold: parseInt(e.target.value, 10) })}
                        className="w-full accent-amber-500 cursor-pointer"
                      />
                      <span className="text-[10px] text-slate-500 mt-1 block">
                        ছবি অনুযায়ী ব্যাকগ্রাউন্ড নিখুঁতভাবে কাটতে স্লাইডারটি ডানে-বামে সরান
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: Real Face Enhancement Settings */}
            {activeSettingsTab === 'face' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <UserCheck className="w-5 h-5 text-amber-400" />
                    <div>
                      <h4 className="text-xs font-bold text-white">রিয়াল ফেস ঠিক রেখে ডিজাইন</h4>
                      <p className="text-[10px] text-slate-400">চেহারার স্বাভাবিক সৌন্দর্য ও শার্পনেস বজায় রাখা</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSettings({ ...settings, enhanceFace: !settings.enhanceFace })}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      settings.enhanceFace ? 'bg-amber-500' : 'bg-slate-700'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                        settings.enhanceFace ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-800">
                  {/* Brightness Slider */}
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-300">উজ্জ্বলতা (Brightness):</span>
                      <span className="font-mono text-amber-400">{settings.brightness}</span>
                    </div>
                    <input
                      type="range"
                      min="-30"
                      max="30"
                      value={settings.brightness}
                      onChange={(e) => setSettings({ ...settings, brightness: parseInt(e.target.value, 10) })}
                      className="w-full accent-amber-500 cursor-pointer"
                    />
                  </div>

                  {/* Contrast Slider */}
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-300">কন্ট্রাস্ট (Contrast):</span>
                      <span className="font-mono text-amber-400">{settings.contrast}</span>
                    </div>
                    <input
                      type="range"
                      min="-30"
                      max="40"
                      value={settings.contrast}
                      onChange={(e) => setSettings({ ...settings, contrast: parseInt(e.target.value, 10) })}
                      className="w-full accent-amber-500 cursor-pointer"
                    />
                  </div>

                  {/* Sharpness Slider */}
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-300">শার্পনেস ও ক্লিয়ারিটি (Sharpness):</span>
                      <span className="font-mono text-amber-400">{settings.sharpness}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="80"
                      value={settings.sharpness}
                      onChange={(e) => setSettings({ ...settings, sharpness: parseInt(e.target.value, 10) })}
                      className="w-full accent-amber-500 cursor-pointer"
                    />
                    <span className="text-[10px] text-slate-500 block mt-0.5">
                      চোখ, ভ্রূ ও চেহারার প্রতিটি অংশ স্পষ্ট থাকবে
                    </span>
                  </div>

                  {/* Saturation Slider */}
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-300">স্কিন টোন ও কালার (Vibrance):</span>
                      <span className="font-mono text-amber-400">{settings.saturation}</span>
                    </div>
                    <input
                      type="range"
                      min="-20"
                      max="30"
                      value={settings.saturation}
                      onChange={(e) => setSettings({ ...settings, saturation: parseInt(e.target.value, 10) })}
                      className="w-full accent-amber-500 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Bottom Reset & Switch Photo */}
            <div className="pt-4 mt-5 border-t border-slate-800 flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => {
                  setSettings({
                    targetKb: 55,
                    strictMax: true,
                    width: 300,
                    height: 300,
                    keepAspectRatio: true,
                    format: 'image/jpeg',
                    autoDownloadOnCut: true,
                    removeBg: false,
                    bgType: 'white',
                    bgColor: '#ffffff',
                    bgThreshold: 28,
                    enhanceFace: true,
                    brightness: 5,
                    contrast: 10,
                    sharpness: 35,
                    saturation: 5,
                  });
                  onNotify('সেটিংস রিসেট করা হয়েছে');
                }}
                className="flex items-center gap-1.5 text-slate-400 hover:text-white transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>ডিফল্ট ৫৫KB রিস্টোর</span>
              </button>

              <button
                type="button"
                onClick={onClear}
                className="text-amber-400 hover:underline font-semibold"
              >
                নতুন ছবি নির্বাচন করুন
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Crop Modal */}
      <CropModal
        isOpen={isCropOpen}
        imageSrc={currentSrc}
        theme={theme}
        autoDownloadOnCut={settings.autoDownloadOnCut}
        onAutoDownloadChange={(val) => setSettings({ ...settings, autoDownloadOnCut: val })}
        onClose={() => setIsCropOpen(false)}
        onCropComplete={handleCropComplete}
        initialAspect={activeAspectPreset}
        title={`ছবি কাটিং ও ক্রপ টুল (${settings.width}×${settings.height} px)`}
      />
    </div>
  );
});

SingleEditor.displayName = 'SingleEditor';
