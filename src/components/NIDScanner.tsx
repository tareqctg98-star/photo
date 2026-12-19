import React, { useState, useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import {
  CreditCard,
  Camera,
  UploadCloud,
  Sparkles,
  Download,
  Scissors,
  CheckCircle2,
  Trash2,
  FileText,
  ShieldAlert,
  ArrowDown,
  Layers,
  Zap,
  RefreshCw,
  Printer,
  RotateCw,
  Sliders,
  Check,
  Crop as CropIcon
} from 'lucide-react';
import type { ThemeMode, NIDFilterMode, NIDLayoutMode, NIDPageFormat, NIDCaptureMode } from '../types';
import { generateSinglePageNID } from '../utils/camScanner';
import {
  compressImageUnderTargetKb,
  formatFileSize,
  downloadBlob,
  loadImage,
  fileToDataUrl
} from '../utils/imageCompressor';
import { CamScannerCornerCrop } from './CamScannerCornerCrop';
import { CropModal, type AspectPreset } from './CropModal';

export interface NIDScannerHandle {
  download: () => boolean;
  clear: () => boolean;
}

interface NIDScannerProps {
  theme: ThemeMode;
  onNotify: (msg: string, type?: 'success' | 'info') => void;
  onStateChange?: (state: { hasImages: boolean; hasOutput: boolean }) => void;
}

export const NIDScanner = forwardRef<NIDScannerHandle, NIDScannerProps>(({ theme, onNotify, onStateChange }, ref) => {
  // Capture Mode
  const [captureMode, setCaptureMode] = useState<NIDCaptureMode>('dual_separate');

  // Images
  const [frontDataUrl, setFrontDataUrl] = useState<string | null>(null);
  const [backDataUrl, setBackDataUrl] = useState<string | null>(null);
  const [singlePhotoDataUrl, setSinglePhotoDataUrl] = useState<string | null>(null);

  // Settings
  const [filter, setFilter] = useState<NIDFilterMode>('magic');
  const [layout, setLayout] = useState<NIDLayoutMode>('vertical_center');
  const [pageFormat, setPageFormat] = useState<NIDPageFormat>('a4');
  const [cardScale, setCardScale] = useState<number>(1.15); // 1.0, 1.15, 1.3
  const [cardSpacing, setCardSpacing] = useState<number>(75);
  const [showBorder, setShowBorder] = useState<boolean>(true);
  const [showSignatureBox, setShowSignatureBox] = useState<boolean>(true);
  const [includeWatermark, setIncludeWatermark] = useState<boolean>(false);
  const [watermarkText, setWatermarkText] = useState<string>('শুধুমাত্র অফিশিয়াল ব্যবহারের জন্য');
  const [strict55Kb, setStrict55Kb] = useState<boolean>(true);
  const [targetKb, setTargetKb] = useState<number>(55);

  // 4-Corner CamScanner Perspective Warp Modal state
  const [perspectiveCropTarget, setPerspectiveCropTarget] = useState<'front' | 'back' | 'single' | null>(null);
  const [perspectiveRawSrc, setPerspectiveRawSrc] = useState<string | null>(null);

  // Standard Rectangular Crop Modal state
  const [rectCropTarget, setRectCropTarget] = useState<'front' | 'back' | 'single' | null>(null);
  const [rectCropRawSrc, setRectCropRawSrc] = useState<string | null>(null);
  const [rectCropInitialAspect, setRectCropInitialAspect] = useState<AspectPreset>('nid');
  const [rectCropTitle, setRectCropTitle] = useState<string>('এনআইডি কার্ড কাটিং ও ক্রপ');

  // Single page result
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [singlePageBlob, setSinglePageBlob] = useState<Blob | null>(null);
  const [singlePagePreview, setSinglePagePreview] = useState<string | null>(null);
  const [singlePageSize, setSinglePageSize] = useState<number>(0);

  // Native Inputs
  const frontInputRef = useRef<HTMLInputElement>(null);
  const backInputRef = useRef<HTMLInputElement>(null);
  const frontCameraRef = useRef<HTMLInputElement>(null);
  const backCameraRef = useRef<HTMLInputElement>(null);
  const singlePhotoInputRef = useRef<HTMLInputElement>(null);
  const singlePhotoCameraRef = useRef<HTMLInputElement>(null);

  // Handle file selection
  const handleFileSelect = async (
    e: React.ChangeEvent<HTMLInputElement>,
    side: 'front' | 'back' | 'single'
  ) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const dataUrl = await fileToDataUrl(file);
      // Immediately open standard rectangular crop tool for instant easy cropping
      openRectCrop(dataUrl, side, 'nid', side === 'front' ? 'এনআইডি সামনের দিক কাটিং ও ক্রপ' : side === 'back' ? 'এনআইডি পেছনের দিক কাটিং ও ক্রপ' : 'উভয় পিঠ কাটিং ও ক্রপ');
      e.target.value = '';
    }
  };

  // Open Standard Rectangular Crop
  const openRectCrop = (src: string, side: 'front' | 'back' | 'single', aspect: AspectPreset = 'nid', titleText?: string) => {
    setRectCropRawSrc(src);
    setRectCropTarget(side);
    setRectCropInitialAspect(aspect);
    setRectCropTitle(titleText || (side === 'front' ? 'এনআইডি সামনের দিক কাটিং ও ক্রপ' : 'এনআইডি পেছনের দিক কাটিং ও ক্রপ'));
  };

  // Open 4-Point Perspective Warp
  const openPerspectiveCrop = (src: string, side: 'front' | 'back' | 'single') => {
    setPerspectiveRawSrc(src);
    setPerspectiveCropTarget(side);
  };

  // Rotate a card by 90 degrees
  const rotateCard = async (side: 'front' | 'back' | 'single') => {
    const src = side === 'front' ? frontDataUrl : side === 'back' ? backDataUrl : singlePhotoDataUrl;
    if (!src) return;
    try {
      const img = await loadImage(src);
      const canvas = document.createElement('canvas');
      canvas.width = img.height;
      canvas.height = img.width;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate((90 * Math.PI) / 180);
        ctx.drawImage(img, -img.width / 2, -img.height / 2);
        const rotatedUrl = canvas.toDataURL('image/jpeg', 0.95);
        if (side === 'front') setFrontDataUrl(rotatedUrl);
        else if (side === 'back') setBackDataUrl(rotatedUrl);
        else setSinglePhotoDataUrl(rotatedUrl);
        onNotify('কার্ড ৯০° ঘোরানো হয়েছে');
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Standard Rectangular Crop Complete
  const handleRectCropComplete = (croppedDataUrl: string) => {
    if (rectCropTarget === 'front') {
      setFrontDataUrl(croppedDataUrl);
      onNotify('সামনের দিক সফলভাবে ক্রপ সম্পন্ন!');
      if (!backDataUrl && captureMode === 'dual_separate') {
        setTimeout(() => {
          onNotify('এবার পেছনের দিকের ছবি তুলুন বা ক্রপ করুন 📲', 'info');
        }, 800);
      }
    } else if (rectCropTarget === 'back') {
      setBackDataUrl(croppedDataUrl);
      onNotify('পেছনের দিক সফলভাবে ক্রপ সম্পন্ন!');
    } else if (rectCropTarget === 'single') {
      setSinglePhotoDataUrl(croppedDataUrl);
      setFrontDataUrl(croppedDataUrl);
      onNotify('ছবি সফলভাবে ক্রপ সম্পন্ন!');
    }
    setRectCropTarget(null);
    setRectCropRawSrc(null);
  };

  // 4-Corner Perspective Warp Complete
  const handlePerspectiveCropComplete = (warpedDataUrl: string) => {
    if (perspectiveCropTarget === 'front') {
      setFrontDataUrl(warpedDataUrl);
      onNotify('সামনের দিক ৪-পয়েন্ট সোজা ও ক্রপ সম্পন্ন!');
    } else if (perspectiveCropTarget === 'back') {
      setBackDataUrl(warpedDataUrl);
      onNotify('পেছনের দিক ৪-পয়েন্ট সোজা ও ক্রপ সম্পন্ন!');
    } else if (perspectiveCropTarget === 'single') {
      setSinglePhotoDataUrl(warpedDataUrl);
      setFrontDataUrl(warpedDataUrl);
      onNotify('৪-পয়েন্ট পার্সপেক্টিভ ক্রপ সম্পন্ন!');
    }
    setPerspectiveCropTarget(null);
    setPerspectiveRawSrc(null);
  };

  // Composite single page generator
  const buildSinglePage = async () => {
    const fUrl = captureMode === 'single_photo' ? singlePhotoDataUrl : frontDataUrl;
    const bUrl = captureMode === 'single_photo' ? null : backDataUrl;

    if (!fUrl && !bUrl) {
      setSinglePageBlob(null);
      setSinglePagePreview(null);
      setSinglePageSize(0);
      return;
    }

    setIsProcessing(true);
    try {
      const frontImg = fUrl ? await loadImage(fUrl) : null;
      const backImg = bUrl ? await loadImage(bUrl) : null;

      const compositeCanvas = await generateSinglePageNID({
        frontImg,
        backImg,
        filter,
        layout,
        pageFormat,
        cardScale,
        cardSpacing,
        showBorder,
        showSignatureBox,
        includeWatermark,
        watermarkText,
      });

      const limitToUse = strict55Kb ? targetKb : 400;
      const compressed = await compressImageUnderTargetKb(compositeCanvas, {
        targetKb: limitToUse,
        strictMax: strict55Kb,
        width: compositeCanvas.width,
        height: compositeCanvas.height,
        keepAspectRatio: true,
        format: 'image/jpeg',
        autoDownloadOnCut: false,
        removeBg: false,
        bgType: 'white',
        bgColor: '#ffffff',
        bgThreshold: 28,
        enhanceFace: false,
        brightness: 0,
        contrast: 0,
        sharpness: 0,
        saturation: 0,
      });

      setSinglePageBlob(compressed.blob);
      setSinglePagePreview(compressed.dataUrl);
      setSinglePageSize(compressed.sizeBytes);
    } catch (err) {
      console.error('Failed to build single page NID:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  useEffect(() => {
    buildSinglePage();
  }, [
    frontDataUrl,
    backDataUrl,
    singlePhotoDataUrl,
    captureMode,
    filter,
    layout,
    pageFormat,
    cardScale,
    cardSpacing,
    showBorder,
    showSignatureBox,
    includeWatermark,
    watermarkText,
    strict55Kb,
    targetKb,
  ]);

  // Report readiness state to parent menu bar
  useEffect(() => {
    onStateChange?.({
      hasImages: Boolean(frontDataUrl || backDataUrl || singlePhotoDataUrl),
      hasOutput: Boolean(singlePageBlob),
    });
  }, [frontDataUrl, backDataUrl, singlePhotoDataUrl, singlePageBlob, onStateChange]);

  // Download Action
  const handleDownload = () => {
    if (!singlePageBlob) return false;
    const filename = `NID-Photocopy-SinglePage-${strict55Kb ? '55kb' : 'HD'}-${Date.now()}.jpg`;
    downloadBlob(singlePageBlob, filename);
    onNotify('এক পৃষ্ঠায় এনআইডি কার্ড সফলভাবে ডাউনলোড হয়েছে!', 'success');
    return true;
  };

  // Clear Action
  const handleClearAll = () => {
    const hadAny = Boolean(frontDataUrl || backDataUrl || singlePhotoDataUrl || singlePageBlob);
    setFrontDataUrl(null);
    setBackDataUrl(null);
    setSinglePhotoDataUrl(null);
    setSinglePageBlob(null);
    setSinglePagePreview(null);
    setSinglePageSize(0);
    setRectCropTarget(null);
    setRectCropRawSrc(null);
    setPerspectiveCropTarget(null);
    setPerspectiveRawSrc(null);
    return hadAny;
  };

  useImperativeHandle(ref, () => ({
    download: handleDownload,
    clear: handleClearAll,
  }));

  // Print Action
  const handlePrint = () => {
    if (!singlePagePreview) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    printWindow.document.write(`
      <html>
        <head>
          <title>NID Card Photocopy - Print</title>
          <style>
            @page { size: A4; margin: 0; }
            body { margin: 0; padding: 0; display: flex; justify-content: center; align-items: center; background: #fff; }
            img { width: 100%; height: auto; max-height: 100vh; object-fit: contain; }
          </style>
        </head>
        <body>
          <img src="${singlePagePreview}" onload="window.print();window.close();" />
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Load realistic Sample NID (Front & Back)
  const loadSampleNIDCards = () => {
    const fCanvas = document.createElement('canvas');
    fCanvas.width = 856;
    fCanvas.height = 540;
    const fCtx = fCanvas.getContext('2d');
    if (!fCtx) return;

    fCtx.fillStyle = '#F8FAFC';
    fCtx.fillRect(0, 0, 856, 540);

    fCtx.fillStyle = '#065F46';
    fCtx.fillRect(0, 0, 856, 95);

    fCtx.fillStyle = '#DC2626';
    fCtx.beginPath();
    fCtx.arc(70, 48, 28, 0, Math.PI * 2);
    fCtx.fill();

    fCtx.fillStyle = '#FFFFFF';
    fCtx.font = 'bold 26px "Hind Siliguri", sans-serif';
    fCtx.fillText('গণপ্রজাতন্ত্রী বাংলাদেশ সরকার', 120, 42);
    fCtx.font = '16px "Hind Siliguri", sans-serif';
    fCtx.fillText('Government of the People\'s Republic of Bangladesh / National ID Card', 120, 72);

    fCtx.fillStyle = '#E2E8F0';
    fCtx.fillRect(50, 130, 200, 250);
    fCtx.strokeStyle = '#94A3B8';
    fCtx.lineWidth = 2;
    fCtx.strokeRect(50, 130, 200, 250);

    fCtx.fillStyle = '#334155';
    fCtx.beginPath();
    fCtx.arc(150, 220, 50, 0, Math.PI * 2);
    fCtx.fill();
    fCtx.beginPath();
    fCtx.ellipse(150, 320, 75, 55, 0, 0, Math.PI * 2);
    fCtx.fill();

    fCtx.fillStyle = '#0F172A';
    fCtx.font = 'bold 22px "Hind Siliguri", sans-serif';
    fCtx.fillText('নাম: মোঃ তারেক রহমান', 280, 170);
    fCtx.font = '16px "Hind Siliguri", sans-serif';
    fCtx.fillText('Name: MD TAREQ RAHMAN', 280, 200);

    fCtx.font = 'bold 18px "Hind Siliguri", sans-serif';
    fCtx.fillText('পিতা: আব্দুল করিম', 280, 245);
    fCtx.fillText('মাতা: ফাতেমা বেগম', 280, 285);
    fCtx.fillText('Date of Birth: 15 Oct 1998', 280, 325);

    fCtx.fillStyle = '#EAB308';
    fCtx.beginPath();
    fCtx.roundRect(710, 130, 95, 75, 8);
    fCtx.fill();

    fCtx.fillStyle = '#BE123C';
    fCtx.fillRect(50, 440, 756, 60);
    fCtx.fillStyle = '#FFFFFF';
    fCtx.font = 'bold 28px monospace';
    fCtx.textAlign = 'center';
    fCtx.fillText('NID NO: 8749 2468 5879', 428, 480);
    fCtx.textAlign = 'start';

    const bCanvas = document.createElement('canvas');
    bCanvas.width = 856;
    bCanvas.height = 540;
    const bCtx = bCanvas.getContext('2d');
    if (!bCtx) return;

    bCtx.fillStyle = '#F8FAFC';
    bCtx.fillRect(0, 0, 856, 540);

    bCtx.fillStyle = '#1E293B';
    bCtx.font = '17px "Hind Siliguri", sans-serif';
    bCtx.fillText('এই কার্ডটি গণপ্রজাতন্ত্রী বাংলাদেশ সরকারের সম্পত্তি। কার্ডটি পাওয়া গেলে', 50, 60);
    bCtx.fillText('নিকটস্থ পোস্ট অফিসে জমা দেওয়ার জন্য অনুরোধ করা হলো।', 50, 90);

    bCtx.font = 'bold 19px "Hind Siliguri", sans-serif';
    bCtx.fillText('ঠিকানা: বাসা/হোল্ডিং: ১২, গ্রাম/রাস্তা: আগ্রাবাদ, ডাকঘর: চট্টগ্রাম - ৪০০০', 50, 150);
    bCtx.fillText('রক্তের গ্রুপ / Blood Group: O (+ve)', 50, 195);

    bCtx.strokeStyle = '#94A3B8';
    bCtx.strokeRect(50, 230, 300, 110);
    bCtx.fillStyle = '#64748B';
    bCtx.font = '13px "Hind Siliguri", sans-serif';
    bCtx.fillText('প্রদানকারী কর্তৃপক্ষের স্বাক্ষর', 60, 330);

    bCtx.fillStyle = '#000000';
    for (let x = 50; x < 806; x += 12) {
      const barW = (x % 5 === 0 ? 8 : 4);
      bCtx.fillRect(x, 400, barW, 90);
    }

    setCaptureMode('dual_separate');
    setFrontDataUrl(fCanvas.toDataURL('image/jpeg', 0.95));
    setBackDataUrl(bCanvas.toDataURL('image/jpeg', 0.95));
    onNotify('নমুনা স্মার্ট কার্ডের উভয় পিঠ লোড হয়েছে! এবার যেকোনো ক্রপ টুল দিয়ে কাটিং করতে পারবেন।');
  };

  return (
    <div className="w-full space-y-6 animate-in fade-in duration-300">
      {/* Hidden file & camera inputs */}
      <input ref={frontInputRef} type="file" accept="image/*" onChange={(e) => handleFileSelect(e, 'front')} className="hidden" />
      <input ref={backInputRef} type="file" accept="image/*" onChange={(e) => handleFileSelect(e, 'back')} className="hidden" />
      <input ref={frontCameraRef} type="file" accept="image/*" capture="environment" onChange={(e) => handleFileSelect(e, 'front')} className="hidden" />
      <input ref={backCameraRef} type="file" accept="image/*" capture="environment" onChange={(e) => handleFileSelect(e, 'back')} className="hidden" />
      <input ref={singlePhotoInputRef} type="file" accept="image/*" onChange={(e) => handleFileSelect(e, 'single')} className="hidden" />
      <input ref={singlePhotoCameraRef} type="file" accept="image/*" capture="environment" onChange={(e) => handleFileSelect(e, 'single')} className="hidden" />

      {/* Main CamScanner Studio Header */}
      <div className={`p-4 sm:p-5 rounded-3xl border shadow-xl ${
        theme === 'gold' ? 'gold-card border-amber-500/40' : 'bg-slate-900 border-slate-800'
      }`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-2xl ${
              theme === 'gold' ? 'gold-gradient text-slate-950 shadow-md' : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
            }`}>
              <CreditCard className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className={`text-lg sm:text-xl font-black ${theme === 'gold' ? 'gold-text' : 'text-white'}`}>
                  NID কার্ড স্ক্যানার ও কাটিং টুল
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  ক্যাম স্ক্যানার ৪-পয়েন্ট ও ক্রপ টুল
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                এনআইডি কার্ডের ছবি তুলে সরাসরি <span className="text-amber-400 font-bold">কাটিং / ক্রপ</span> করুন এবং <span className="text-amber-400 font-bold">এক পৃষ্ঠায় ফটোকপি</span> তৈরি করুন।
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadSampleNIDCards}
              className="flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 text-xs font-semibold transition active:scale-95"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>নমুনা NID দিয়ে টেস্ট</span>
            </button>
          </div>
        </div>

        {/* Compact Preset Pills Bar for NID Scanner (100% Working!) */}
        <div className="mt-4 pt-3 border-t border-slate-800">
          <div className="flex items-center justify-between mb-1.5 px-0.5">
            <label className="text-[11px] sm:text-xs font-bold text-slate-300 flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-amber-400" />
              <span>এক ক্লিকে NID লেআউট ও কাটিং প্রিসেট:</span>
            </label>
            <span className="text-[10px] text-amber-400 font-mono">ক্লিক করলেই সক্রিয়</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-1.5">
            <button
              type="button"
              onClick={() => { setLayout('vertical_center'); setPageFormat('a4'); onNotify('✓ A4 ফটোকপি পেজ (মাঝখানে উপর-নিচ) সেট করা হয়েছে'); }}
              className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl border text-left text-xs transition active:scale-95 ${
                layout === 'vertical_center' && pageFormat === 'a4'
                  ? 'gold-gradient text-slate-950 font-bold border-amber-400 shadow-xs'
                  : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <div className="flex flex-col">
                <span className="font-bold text-[11px]">A4 ফটোকপি</span>
                <span className="text-[10px] opacity-75 font-mono">মাঝখানে স্ট্যাক</span>
              </div>
              {layout === 'vertical_center' && pageFormat === 'a4' && <Check className="w-3 h-3 stroke-[3]" />}
            </button>

            <button
              type="button"
              onClick={() => { setLayout('vertical_top'); setPageFormat('a4'); onNotify('✓ A4 উপরে স্ট্যাক সেট করা হয়েছে (স্ট্যাপল মার্জিন সহ)'); }}
              className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl border text-left text-xs transition active:scale-95 ${
                layout === 'vertical_top' && pageFormat === 'a4'
                  ? 'gold-gradient text-slate-950 font-bold border-amber-400 shadow-xs'
                  : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <div className="flex flex-col">
                <span className="font-bold text-[11px]">A4 উপরে</span>
                <span className="text-[10px] opacity-75 font-mono">সিল/স্ট্যাপল</span>
              </div>
              {layout === 'vertical_top' && pageFormat === 'a4' && <Check className="w-3 h-3 stroke-[3]" />}
            </button>

            <button
              type="button"
              onClick={() => { setLayout('side_by_side'); setPageFormat('a4'); onNotify('✓ A4 পাশাপাশি লেআউট সেট করা হয়েছে'); }}
              className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl border text-left text-xs transition active:scale-95 ${
                layout === 'side_by_side' && pageFormat === 'a4'
                  ? 'gold-gradient text-slate-950 font-bold border-amber-400 shadow-xs'
                  : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <div className="flex flex-col">
                <span className="font-bold text-[11px]">A4 পাশাপাশি</span>
                <span className="text-[10px] opacity-75 font-mono">উভয় পিঠ এক সারিতে</span>
              </div>
              {layout === 'side_by_side' && pageFormat === 'a4' && <Check className="w-3 h-3 stroke-[3]" />}
            </button>

            <button
              type="button"
              onClick={() => { setLayout('vertical_center'); setPageFormat('card_only'); onNotify('✓ কমপ্যাক্ট কার্ড শিট সেট করা হয়েছে'); }}
              className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl border text-left text-xs transition active:scale-95 ${
                pageFormat === 'card_only'
                  ? 'gold-gradient text-slate-950 font-bold border-amber-400 shadow-xs'
                  : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <div className="flex flex-col">
                <span className="font-bold text-[11px]">কার্ড শিট</span>
                <span className="text-[10px] opacity-75 font-mono">কেবল ২ কার্ড</span>
              </div>
              {pageFormat === 'card_only' && <Check className="w-3 h-3 stroke-[3]" />}
            </button>

            {/* Quick Action to crop face from NID */}
            <button
              type="button"
              onClick={() => {
                const src = frontDataUrl || singlePhotoDataUrl;
                if (!src) {
                  onNotify('প্রথমে সামনের দিক আপলোড করুন বা নমুনা NID নিন');
                  return;
                }
                openRectCrop(src, frontDataUrl ? 'front' : 'single', '1:1', 'NID কার্ড থেকে ছবি কাটা (৩০০×৩০০)');
              }}
              className="flex items-center justify-between px-2.5 py-1.5 rounded-xl border text-left text-xs bg-slate-900/80 border-amber-500/40 text-amber-300 hover:bg-amber-950/40 transition active:scale-95"
            >
              <div className="flex flex-col">
                <span className="font-bold text-[11px]">👤 ছবি কাটা</span>
                <span className="text-[10px] opacity-75 font-mono text-white">৩০০×৩০০ px</span>
              </div>
              <Scissors className="w-3 h-3 text-amber-400" />
            </button>

            {/* Quick Action to crop signature from NID */}
            <button
              type="button"
              onClick={() => {
                const src = backDataUrl || frontDataUrl || singlePhotoDataUrl;
                if (!src) {
                  onNotify('প্রথমে পেছনের দিক আপলোড করুন বা নমুনা NID নিন');
                  return;
                }
                openRectCrop(src, backDataUrl ? 'back' : 'front', 'sign', 'NID কার্ড থেকে স্বাক্ষর কাটা (৩০০×৮০)');
              }}
              className="flex items-center justify-between px-2.5 py-1.5 rounded-xl border text-left text-xs bg-slate-900/80 border-amber-500/40 text-amber-300 hover:bg-amber-950/40 transition active:scale-95"
            >
              <div className="flex flex-col">
                <span className="font-bold text-[11px]">✍️ স্বাক্ষর কাটা</span>
                <span className="text-[10px] opacity-75 font-mono text-white">৩০০×৮০ px</span>
              </div>
              <Scissors className="w-3 h-3 text-amber-400" />
            </button>
          </div>
        </div>
      </div>

      {/* Capture Section with Always-Visible Crop Tools */}
      {captureMode === 'dual_separate' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Front Side Card Box */}
          <div className={`p-4 rounded-3xl border flex flex-col justify-between ${
            theme === 'gold' ? 'gold-card border-amber-500/30' : 'bg-slate-900/80 border-slate-800'
          }`}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-amber-500 text-slate-950 font-black text-xs flex items-center justify-center">১</span>
                <h3 className="font-bold text-sm text-white">এনআইডি কার্ডের সামনের দিক (Front)</h3>
              </div>
              {frontDataUrl && (
                <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-500/40">
                  <CheckCircle2 className="w-3.5 h-3.5" /> প্রস্তুত
                </span>
              )}
            </div>

            {frontDataUrl ? (
              <div className="space-y-3">
                <div className="relative rounded-2xl overflow-hidden border border-slate-700 bg-slate-950 flex items-center justify-center min-h-[170px] p-2">
                  <img src={frontDataUrl} alt="NID Front" className="max-h-[190px] w-auto object-contain rounded-lg shadow-md" />
                </div>

                {/* Always-Visible Touch-Friendly Crop Toolbar */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => openRectCrop(frontDataUrl, 'front', 'nid', 'সামনের দিক কাটিং ও ক্রপ টুল')}
                    className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl gold-gradient text-slate-950 font-bold text-xs shadow-sm active:scale-95"
                  >
                    <Scissors className="w-3.5 h-3.5" />
                    <span>কাটিং / ক্রপ</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openPerspectiveCrop(frontDataUrl, 'front')}
                    className="flex items-center justify-center gap-1 py-2 px-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold text-xs border border-amber-500/30 active:scale-95"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>৪-পয়েন্ট সোজা</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => rotateCard('front')}
                    className="flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs border border-slate-700 active:scale-95"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>ঘোরান</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFrontDataUrl(null)}
                    className="flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-red-950/40 hover:bg-red-900/60 text-red-400 font-semibold text-xs border border-red-800/40 active:scale-95"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>নতুন নিন</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="min-h-[180px] rounded-2xl border-2 border-dashed border-slate-700 flex flex-col items-center justify-center p-4 text-center bg-slate-950/40">
                <CreditCard className="w-10 h-10 text-slate-500 mb-2" />
                <p className="text-xs text-slate-400 mb-3">সামনের অংশের ছবি তুলুন বা গ্যালারি থেকে নিন</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => frontCameraRef.current?.click()}
                    className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl gold-gradient text-slate-950 font-bold text-xs active:scale-95 shadow-md"
                  >
                    <Camera className="w-4 h-4" />
                    <span>ক্যামেরা দিয়ে ছবি তুলুন</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => frontInputRef.current?.click()}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
                  >
                    <UploadCloud className="w-4 h-4 text-amber-400" />
                    <span>গ্যালারি</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Back Side Card Box */}
          <div className={`p-4 rounded-3xl border flex flex-col justify-between ${
            theme === 'gold' ? 'gold-card border-amber-500/30' : 'bg-slate-900/80 border-slate-800'
          }`}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-amber-500 text-slate-950 font-black text-xs flex items-center justify-center">২</span>
                <h3 className="font-bold text-sm text-white">এনআইডি কার্ডের পেছনের দিক (Back)</h3>
              </div>
              {backDataUrl && (
                <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-500/40">
                  <CheckCircle2 className="w-3.5 h-3.5" /> প্রস্তুত
                </span>
              )}
            </div>

            {backDataUrl ? (
              <div className="space-y-3">
                <div className="relative rounded-2xl overflow-hidden border border-slate-700 bg-slate-950 flex items-center justify-center min-h-[170px] p-2">
                  <img src={backDataUrl} alt="NID Back" className="max-h-[190px] w-auto object-contain rounded-lg shadow-md" />
                </div>

                {/* Always-Visible Touch-Friendly Crop Toolbar */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => openRectCrop(backDataUrl, 'back', 'nid', 'পেছনের দিক কাটিং ও ক্রপ টুল')}
                    className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl gold-gradient text-slate-950 font-bold text-xs shadow-sm active:scale-95"
                  >
                    <Scissors className="w-3.5 h-3.5" />
                    <span>কাটিং / ক্রপ</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openPerspectiveCrop(backDataUrl, 'back')}
                    className="flex items-center justify-center gap-1 py-2 px-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold text-xs border border-amber-500/30 active:scale-95"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>৪-পয়েন্ট সোজা</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => rotateCard('back')}
                    className="flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs border border-slate-700 active:scale-95"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>ঘোরান</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBackDataUrl(null)}
                    className="flex items-center justify-center gap-1 py-2 px-2 rounded-xl bg-red-950/40 hover:bg-red-900/60 text-red-400 font-semibold text-xs border border-red-800/40 active:scale-95"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>নতুন নিন</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="min-h-[180px] rounded-2xl border-2 border-dashed border-slate-700 flex flex-col items-center justify-center p-4 text-center bg-slate-950/40">
                <CreditCard className="w-10 h-10 text-slate-500 mb-2" />
                <p className="text-xs text-slate-400 mb-3">পেছনের অংশের ছবি তুলুন (বারকোড স্পষ্ট রাখুন)</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => backCameraRef.current?.click()}
                    className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl gold-gradient text-slate-950 font-bold text-xs active:scale-95 shadow-md"
                  >
                    <Camera className="w-4 h-4" />
                    <span>ক্যামেরা দিয়ে ছবি তুলুন</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => backInputRef.current?.click()}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
                  >
                    <UploadCloud className="w-4 h-4 text-amber-400" />
                    <span>গ্যালারি</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Single Photo (Both Sides in 1 shot) */
        <div className={`p-5 rounded-3xl border ${
          theme === 'gold' ? 'gold-card border-amber-500/30' : 'bg-slate-900 border-slate-800'
        }`}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-bold text-sm text-white">এক ফ্রেমে উভয় পিঠের ছবি</h3>
            {singlePhotoDataUrl && (
              <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-500/40">
                <CheckCircle2 className="w-3.5 h-3.5" /> প্রস্তুত
              </span>
            )}
          </div>

          {singlePhotoDataUrl ? (
            <div className="space-y-3">
              <div className="relative rounded-2xl overflow-hidden border border-slate-700 bg-slate-950 flex items-center justify-center min-h-[220px] p-2">
                <img src={singlePhotoDataUrl} alt="Single Photo NID" className="max-h-[260px] w-auto object-contain rounded-lg shadow-md" />
              </div>

              {/* Toolbar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => openRectCrop(singlePhotoDataUrl, 'single', 'free', 'ছবি কাটিং ও ক্রপ টুল')}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl gold-gradient text-slate-950 font-bold text-xs active:scale-95"
                >
                  <Scissors className="w-3.5 h-3.5" />
                  <span>কাটিং / ক্রপ</span>
                </button>
                <button
                  type="button"
                  onClick={() => openPerspectiveCrop(singlePhotoDataUrl, 'single')}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-800 text-amber-300 font-semibold text-xs border border-amber-500/30 active:scale-95"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>৪-পয়েন্ট সোজা</span>
                </button>
                <button
                  type="button"
                  onClick={() => rotateCard('single')}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-800 text-slate-300 font-semibold text-xs border border-slate-700"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>ঘোরান</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSinglePhotoDataUrl(null)}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-red-950/40 text-red-400 font-semibold text-xs border border-red-800/40"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>মুছে ফেলুন</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="min-h-[200px] rounded-2xl border-2 border-dashed border-slate-700 flex flex-col items-center justify-center p-6 text-center bg-slate-950/40">
              <Camera className="w-12 h-12 text-amber-400 mb-2" />
              <h4 className="text-sm font-bold text-white mb-1">উভয় পিঠ পাশাপাশি রেখে একটি ছবি তুলুন</h4>
              <p className="text-xs text-slate-400 mb-4 max-w-md">
                এনআইডি কার্ডের সামনের ও পেছনের দিক পাশাপাশি রেখে ছবি তুলুন, ক্রপ টুল দিয়ে কেটে এক পৃষ্ঠায় সাজিয়ে নিন।
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => singlePhotoCameraRef.current?.click()}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl gold-gradient text-slate-950 font-bold text-xs shadow-md active:scale-95"
                >
                  <Camera className="w-4 h-4" />
                  <span>ক্যামেরা ওপেন করুন</span>
                </button>
                <button
                  type="button"
                  onClick={() => singlePhotoInputRef.current?.click()}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
                >
                  <UploadCloud className="w-4 h-4 text-amber-400" />
                  <span>ছবি আপলোড</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Generated Single Page Layout Studio */}
      {(frontDataUrl || backDataUrl || singlePhotoDataUrl) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-in fade-in">
          {/* Controls Column (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className={`p-4 sm:p-5 rounded-3xl border shadow-xl ${
              theme === 'gold' ? 'gold-card border-amber-500/30' : 'bg-slate-900 border-slate-800'
            }`}>
              <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-amber-400" />
                <span>ফটোকপি ও পেজ কাস্টমাইজেশন</span>
              </h3>

              {/* CamScanner Filter Presets */}
              <div className="space-y-2 mb-4">
                <span className="text-xs font-bold text-slate-300 block">ক্যাম স্ক্যানার এফেক্ট:</span>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setFilter('magic')}
                    className={`p-2.5 rounded-xl border text-left font-bold flex items-center gap-2 transition ${
                      filter === 'magic'
                        ? 'gold-gradient text-slate-950 shadow-sm'
                        : 'bg-slate-950 border-slate-800 text-slate-300'
                    }`}
                  >
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span>ম্যাজিক কালার</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFilter('bw')}
                    className={`p-2.5 rounded-xl border text-left font-bold flex items-center gap-2 transition ${
                      filter === 'bw'
                        ? 'gold-gradient text-slate-950 shadow-sm'
                        : 'bg-slate-950 border-slate-800 text-slate-300'
                    }`}
                  >
                    <span>🖨️ ফটোকপি (B&W)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFilter('grayscale')}
                    className={`p-2.5 rounded-xl border text-left font-bold flex items-center gap-2 transition ${
                      filter === 'grayscale'
                        ? 'gold-gradient text-slate-950 shadow-sm'
                        : 'bg-slate-950 border-slate-800 text-slate-300'
                    }`}
                  >
                    <span>🌫️ অফিশিয়াল গ্রে</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFilter('sharp')}
                    className={`p-2.5 rounded-xl border text-left font-bold flex items-center gap-2 transition ${
                      filter === 'sharp'
                        ? 'gold-gradient text-slate-950 shadow-sm'
                        : 'bg-slate-950 border-slate-800 text-slate-300'
                    }`}
                  >
                    <span>🔍 সুপার শার্প</span>
                  </button>
                </div>
              </div>

              {/* Layout Alignment */}
              <div className="space-y-2 mb-4">
                <span className="text-xs font-bold text-slate-300 block">এক পৃষ্ঠায় কার্ডের বিন্যাস (Layout):</span>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => { setLayout('vertical_center'); setPageFormat('a4'); }}
                    className={`p-2.5 rounded-xl border text-left font-semibold transition ${
                      layout === 'vertical_center' && pageFormat === 'a4'
                        ? 'gold-gradient text-slate-950 font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-300'
                    }`}
                  >
                    <div>📄 A4 মাঝে উপর-নিচ</div>
                    <div className="text-[10px] opacity-75">সবচেয়ে জনপ্রিয় ফটোকপি</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => { setLayout('vertical_top'); setPageFormat('a4'); }}
                    className={`p-2.5 rounded-xl border text-left font-semibold transition ${
                      layout === 'vertical_top' && pageFormat === 'a4'
                        ? 'gold-gradient text-slate-950 font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-300'
                    }`}
                  >
                    <div>📌 A4 উপরে স্ট্যাক</div>
                    <div className="text-[10px] opacity-75">আবেদনে স্ট্যাপল করার জন্য</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => { setLayout('side_by_side'); setPageFormat('a4'); }}
                    className={`p-2.5 rounded-xl border text-left font-semibold transition ${
                      layout === 'side_by_side' && pageFormat === 'a4'
                        ? 'gold-gradient text-slate-950 font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-300'
                    }`}
                  >
                    <div>↔️ A4 পাশাপাশি</div>
                    <div className="text-[10px] opacity-75">উভয় পিঠ এক সারিতে</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => { setLayout('vertical_center'); setPageFormat('card_only'); }}
                    className={`p-2.5 rounded-xl border text-left font-semibold transition ${
                      pageFormat === 'card_only'
                        ? 'gold-gradient text-slate-950 font-bold'
                        : 'bg-slate-950 border-slate-800 text-slate-300'
                    }`}
                  >
                    <div>💳 কমপ্যাক্ট শিট</div>
                    <div className="text-[10px] opacity-75">A4 মার্জিন ছাড়া কেবল কার্ড</div>
                  </button>
                </div>
              </div>

              {/* Scale Slider */}
              <div className="space-y-1 mb-4">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-300">কার্ডের সাইজ স্কেল:</span>
                  <span className="text-amber-400 font-mono">
                    {cardScale === 1.0 ? '১০০% (আসল কার্ড সাইজ)' : cardScale === 1.15 ? '১১৫% (ফটোকপি সাইজ)' : '১৩০% (বড়)'}
                  </span>
                </div>
                <div className="flex gap-2">
                  {[1.0, 1.15, 1.3].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setCardScale(val)}
                      className={`flex-1 py-1.5 rounded-xl text-xs font-semibold border ${
                        cardScale === val
                          ? 'gold-gradient text-slate-950 border-amber-400 font-bold'
                          : 'bg-slate-950 border-slate-800 text-slate-300'
                      }`}
                    >
                      {val === 1.0 ? '১০০%' : val === 1.15 ? '১১৫%' : '১৩০%'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Official Options Toggles */}
              <div className="space-y-2.5 pt-3 border-t border-slate-800 text-xs">
                <label className="flex items-center justify-between cursor-pointer select-none">
                  <span className="text-slate-300">আবেদনকারীর স্বাক্ষর ও তারিখের বক্স</span>
                  <input
                    type="checkbox"
                    checked={showSignatureBox}
                    onChange={(e) => setShowSignatureBox(e.target.checked)}
                    className="w-4 h-4 rounded text-amber-500 bg-slate-800 border-slate-700"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer select-none">
                  <span className="text-slate-300">কার্ড কাটার দাগ / হালকা বর্ডার</span>
                  <input
                    type="checkbox"
                    checked={showBorder}
                    onChange={(e) => setShowBorder(e.target.checked)}
                    className="w-4 h-4 rounded text-amber-500 bg-slate-800 border-slate-700"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer select-none">
                  <span className="text-slate-300">নিরাপত্তা ওয়াটারমার্ক (Watermark)</span>
                  <input
                    type="checkbox"
                    checked={includeWatermark}
                    onChange={(e) => setIncludeWatermark(e.target.checked)}
                    className="w-4 h-4 rounded text-amber-500 bg-slate-800 border-slate-700"
                  />
                </label>

                {includeWatermark && (
                  <input
                    type="text"
                    value={watermarkText}
                    onChange={(e) => setWatermarkText(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-amber-300 font-medium"
                    placeholder="ওয়াটারমার্ক লেখা দিন"
                  />
                )}
              </div>

              {/* Strict 55 KB limit condition toggle */}
              <div className="mt-4 pt-3 border-t border-slate-800">
                <label className="flex items-start gap-2.5 cursor-pointer p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30">
                  <input
                    type="checkbox"
                    checked={strict55Kb}
                    onChange={(e) => setStrict55Kb(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded text-amber-500 bg-slate-800 border-slate-700"
                  />
                  <div className="text-xs">
                    <span className="font-bold text-amber-300 block">কঠোর ৫৫ কেবি সাইজ নিশ্চয়তা</span>
                    <span className="text-slate-400 text-[11px]">
                      সরকারি চাকরির আবেদন পোর্টালে সরাসরি আপলোডের উপযোগী (৫৫ KB এর মধ্যে সীমাবদ্ধ)।
                    </span>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Live Single-Page Output & Download (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            <div className={`p-4 sm:p-5 rounded-3xl border shadow-xl flex flex-col items-center ${
              theme === 'gold' ? 'gold-card border-amber-500/30' : 'bg-slate-900 border-slate-800'
            }`}>
              <div className="w-full flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-300">এক পৃষ্ঠায় চূড়ান্ত আউটপুট:</span>
                  <div className="flex gap-1.5">
                    {frontDataUrl && (
                      <button
                        type="button"
                        onClick={() => openRectCrop(frontDataUrl, 'front', 'nid', 'সামনের দিক ক্রপ')}
                        className="text-[10px] px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold flex items-center gap-1 hover:bg-amber-500/30"
                      >
                        <Scissors className="w-3 h-3" /> সামনের দিক ক্রপ
                      </button>
                    )}
                    {backDataUrl && (
                      <button
                        type="button"
                        onClick={() => openRectCrop(backDataUrl, 'back', 'nid', 'পেছনের দিক ক্রপ')}
                        className="text-[10px] px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30 font-bold flex items-center gap-1 hover:bg-amber-500/30"
                      >
                        <Scissors className="w-3 h-3" /> পেছনের দিক ক্রপ
                      </button>
                    )}
                  </div>
                </div>

                <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-500/40">
                  {formatFileSize(singlePageSize)} {strict55Kb ? '(৫৫ KB এর মধ্যে ✓)' : '(HD Print)'}
                </span>
              </div>

              {/* Preview Box */}
              <div className="relative w-full min-h-[420px] max-h-[560px] bg-slate-950 rounded-2xl flex items-center justify-center p-3 overflow-hidden border border-slate-800 shadow-inner">
                {isProcessing && (
                  <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/60 backdrop-blur-xs">
                    <RefreshCw className="w-9 h-9 text-amber-400 animate-spin mb-2" />
                    <span className="text-xs font-bold text-amber-300">ক্যাম স্ক্যানার প্রসেস হচ্ছে...</span>
                  </div>
                )}

                {singlePagePreview ? (
                  <img
                    src={singlePagePreview}
                    alt="এক পৃষ্ঠায় এনআইডি"
                    className="max-h-[520px] max-w-full object-contain rounded-md shadow-2xl border border-slate-800"
                  />
                ) : (
                  <div className="text-slate-500 text-xs">প্রস্তুত হচ্ছে...</div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="w-full mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={!singlePageBlob || isProcessing}
                  className={`flex items-center justify-center gap-2 py-3 px-4 rounded-2xl text-xs sm:text-sm font-bold shadow-lg transition active:scale-95 disabled:opacity-50 ${
                    theme === 'gold'
                      ? 'gold-gradient text-slate-950 hover:brightness-110 shadow-amber-500/30'
                      : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                  }`}
                >
                  <Download className="w-4 h-4" />
                  <span>গ্যালারিতে ডাউনলোড ({formatFileSize(singlePageSize)})</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrint}
                  disabled={!singlePagePreview || isProcessing}
                  className="flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs sm:text-sm font-bold border border-slate-700 transition active:scale-95"
                >
                  <Printer className="w-4 h-4 text-amber-400" />
                  <span>সরাসরি প্রিন্ট / PDF সংরক্ষণ</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 1. Standard Rectangular Crop Modal (for fast, easy, reliable NID cutting) */}
      {rectCropTarget && rectCropRawSrc && (
        <CropModal
          isOpen={true}
          imageSrc={rectCropRawSrc}
          theme={theme}
          onClose={() => {
            setRectCropTarget(null);
            setRectCropRawSrc(null);
          }}
          onCropComplete={handleRectCropComplete}
          initialAspect={rectCropInitialAspect}
          title={rectCropTitle}
        />
      )}

      {/* 2. CamScanner 4-Corner Perspective Warp Cropper Modal (for skewed/tilted camera photos) */}
      {perspectiveCropTarget && perspectiveRawSrc && (
        <CamScannerCornerCrop
          isOpen={true}
          imageSrc={perspectiveRawSrc}
          title={
            perspectiveCropTarget === 'front'
              ? 'এনআইডি কার্ডের সামনের দিক সোজা করা'
              : perspectiveCropTarget === 'back'
              ? 'এনআইডি কার্ডের পেছনের দিক সোজা করা'
              : 'এনআইডি কার্ড সোজা করা'
          }
          theme={theme}
          onClose={() => {
            setPerspectiveCropTarget(null);
            setPerspectiveRawSrc(null);
          }}
          onCropComplete={handlePerspectiveCropComplete}
        />
      )}
    </div>
  );
});

NIDScanner.displayName = 'NIDScanner';
