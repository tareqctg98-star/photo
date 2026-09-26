import React, { useRef } from 'react';
import { UploadCloud, Camera, Image as ImageIcon, Sparkles, PenTool } from 'lucide-react';
import type { ThemeMode } from '../types';

interface ImageUploaderProps {
  onImagesSelected: (files: File[]) => void;
  multiple?: boolean;
  theme: ThemeMode;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({
  onImagesSelected,
  multiple = false,
  theme,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onImagesSelected(Array.from(e.target.files));
      e.target.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onImagesSelected(Array.from(e.dataTransfer.files));
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  // Generate an instant sample passport portrait on canvas for quick testing
  const loadSamplePortrait = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 1500;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Studio Background (Light Soft Blue/Gray)
    const bgGrad = ctx.createLinearGradient(0, 0, 1200, 1500);
    bgGrad.addColorStop(0, '#E0E7FF');
    bgGrad.addColorStop(1, '#CBD5E1');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1200, 1500);

    // Shoulders / Suit Coat
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.moveTo(100, 1500);
    ctx.quadraticCurveTo(600, 1050, 1100, 1500);
    ctx.fill();

    // Shirt collar
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(480, 1100);
    ctx.lineTo(600, 1280);
    ctx.lineTo(720, 1100);
    ctx.lineTo(600, 1200);
    ctx.closePath();
    ctx.fill();

    // Neck
    ctx.fillStyle = '#E2A16F';
    ctx.fillRect(520, 920, 160, 200);

    // Head / Face
    ctx.fillStyle = '#F3BA8E';
    ctx.beginPath();
    ctx.ellipse(600, 720, 240, 310, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hair
    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.ellipse(600, 520, 260, 170, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(500, 720, 35, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(700, 720, 35, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#261C14';
    ctx.beginPath();
    ctx.arc(500, 720, 16, 0, Math.PI * 2);
    ctx.arc(700, 720, 16, 0, Math.PI * 2);
    ctx.fill();

    // Eyebrows
    ctx.strokeStyle = '#27272A';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(460, 680);
    ctx.quadraticCurveTo(500, 665, 545, 680);
    ctx.moveTo(655, 680);
    ctx.quadraticCurveTo(700, 665, 740, 680);
    ctx.stroke();

    // Nose
    ctx.strokeStyle = '#D9824C';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(600, 730);
    ctx.lineTo(600, 800);
    ctx.lineTo(625, 815);
    ctx.stroke();

    // Smile
    ctx.strokeStyle = '#A83B3B';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(600, 860, 45, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], 'sample-passport-portrait.jpg', { type: 'image/jpeg' });
        onImagesSelected([file]);
      }
    }, 'image/jpeg', 0.95);
  };

  // Generate an instant sample signature on canvas
  const loadSampleSignature = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 300;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 900, 300);

    // Calligraphic Signature
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(120, 180);
    ctx.bezierCurveTo(180, 80, 240, 60, 280, 170);
    ctx.bezierCurveTo(310, 240, 380, 100, 440, 130);
    ctx.bezierCurveTo(500, 160, 560, 70, 620, 180);
    ctx.bezierCurveTo(680, 260, 750, 120, 800, 150);
    ctx.moveTo(180, 220);
    ctx.lineTo(760, 210);
    ctx.stroke();

    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], 'sample-signature.jpg', { type: 'image/jpeg' });
        onImagesSelected([file]);
      }
    }, 'image/jpeg', 0.95);
  };

  return (
    <div className="w-full">
      {/* Hidden native inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple={multiple}
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Main Drag & Drop Card */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onClick={() => fileInputRef.current?.click()}
        className={`group relative flex flex-col items-center justify-center p-8 sm:p-12 rounded-3xl border-2 border-dashed cursor-pointer transition-all duration-300 text-center ${
          theme === 'gold'
            ? 'gold-card border-amber-500/40 hover:border-amber-400 hover:shadow-2xl hover:shadow-amber-500/20'
            : 'bg-slate-900/60 border-slate-700 hover:border-amber-500 hover:bg-slate-800/60'
        }`}
      >
        <div className={`p-4 rounded-3xl mb-4 transition-transform group-hover:scale-110 duration-200 ${
          theme === 'gold'
            ? 'gold-gradient text-slate-950 shadow-lg shadow-amber-500/30'
            : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
        }`}>
          <UploadCloud className="w-10 h-10 sm:w-12 sm:h-12" />
        </div>

        <h3 className="text-base sm:text-xl font-bold text-white mb-1">
          {multiple ? 'এক সাথে একাধিক ছবি আপলোড করুন' : 'ছবি নির্বাচন করতে এখানে ক্লিক করুন'}
        </h3>
        
        <p className="text-xs sm:text-sm text-slate-400 max-w-md mb-6">
          কম্পিউটার বা মোবাইল থেকে ছবি টেনে এনে ছেড়ে দিন (JPEG, PNG, WebP)
          <br />
          <span className="text-amber-400 font-semibold">কাটিং ও এডিটের পর অটোমেটিক ৫৫ কেবি সাইজের নিচে রূপান্তর হবে</span>
        </p>

        {/* Buttons Row */}
        <div className="flex flex-wrap items-center justify-center gap-3" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold shadow-md transition-all active:scale-95 ${
              theme === 'gold'
                ? 'gold-gradient text-slate-950 hover:brightness-110 shadow-amber-500/20'
                : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
            }`}
          >
            <ImageIcon className="w-4 h-4" />
            <span>গ্যালারি থেকে ছবি নিন</span>
          </button>

          <button
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs sm:text-sm font-semibold transition active:scale-95"
          >
            <Camera className="w-4 h-4 text-amber-400" />
            <span>সরাসরি ছবি তুলুন</span>
          </button>
        </div>
      </div>

      {/* Quick Test Samples */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
        <span className="flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          ছবি না থাকলে টেস্ট করুন:
        </span>

        <button
          type="button"
          onClick={loadSamplePortrait}
          className="px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-amber-300 border border-amber-500/30 text-xs font-medium transition active:scale-95 flex items-center gap-1.5"
        >
          <span>👤 নমুনা পাসপোর্ট ছবি</span>
        </button>

        <button
          type="button"
          onClick={loadSampleSignature}
          className="px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-amber-300 border border-amber-500/30 text-xs font-medium transition active:scale-95 flex items-center gap-1.5"
        >
          <PenTool className="w-3 h-3" />
          <span>✍️ নমুনা স্বাক্ষর</span>
        </button>
      </div>
    </div>
  );
};
