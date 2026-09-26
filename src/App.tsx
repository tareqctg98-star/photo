/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  ShieldCheck,
  Zap,
  Smartphone,
  Layers,
  Crop,
  CheckCircle2,
  Sliders,
  HelpCircle,
  FileCheck
} from 'lucide-react';
import type { ImageFileItem, ThemeMode } from './types';
import { Header } from './components/Header';
import { ImageUploader } from './components/ImageUploader';
import { SingleEditor } from './components/SingleEditor';
import { BatchProcessor } from './components/BatchProcessor';
import { NIDScanner } from './components/NIDScanner';
import { fileToDataUrl, loadImage } from './utils/imageCompressor';

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>('gold'); // Gold mode default!
  const [activeTab, setActiveTab] = useState<'single' | 'nid' | 'batch'>('single');
  const [singleImage, setSingleImage] = useState<ImageFileItem | null>(null);
  const [batchImages, setBatchImages] = useState<ImageFileItem[]>([]);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' } | null>(null);

  // Notify toast
  const showNotification = (message: string, type: 'success' | 'info' = 'info') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 4000);
  };

  const toggleTheme = () => {
    setTheme((t) => (t === 'gold' ? 'dark' : 'gold'));
  };

  // Handle image upload from single mode
  const handleSingleImageSelected = async (files: File[]) => {
    if (files.length === 0) return;
    const file = files[0];
    try {
      const dataUrl = await fileToDataUrl(file);
      const img = await loadImage(dataUrl);
      setSingleImage({
        id: `${file.name}-${Date.now()}`,
        file,
        name: file.name,
        originalSize: file.size,
        originalWidth: img.width,
        originalHeight: img.height,
        dataUrl,
        status: 'idle',
      });
      showNotification('ছবি আপলোড সম্পন্ন! এবার ক্রপ বা এডিট করুন');
    } catch (err) {
      console.error(err);
      showNotification('ছবি লোড করতে সমস্যা হয়েছে');
    }
  };

  // Handle images uploaded to batch mode
  const handleBatchImagesSelected = async (files: File[]) => {
    const loadedItems: ImageFileItem[] = [];
    for (const file of files) {
      try {
        const dataUrl = await fileToDataUrl(file);
        const img = await loadImage(dataUrl);
        loadedItems.push({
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
        console.error(e);
      }
    }
    setBatchImages(loadedItems);
    setActiveTab('batch');
    showNotification(`${files.length}টি ছবি ব্যাচ মোডে সফলভাবে যুক্ত হয়েছে!`);
  };

  return (
    <div className={`min-h-screen transition-colors duration-300 ${
      theme === 'gold'
        ? 'bg-[#0B0907] text-slate-100'
        : 'bg-slate-950 text-slate-100'
    }`}>
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-18 right-4 z-50 animate-in fade-in slide-in-from-top-4 duration-300">
          <div className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-2xl text-xs sm:text-sm font-bold border backdrop-blur-md ${
            toast.type === 'success'
              ? 'bg-emerald-950/90 text-emerald-200 border-emerald-500/50 shadow-emerald-950/50'
              : 'bg-amber-950/90 text-amber-200 border-amber-500/50 shadow-amber-950/50'
          }`}>
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Main Header */}
      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        batchCount={batchImages.length}
      />

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-3 sm:px-6 py-6 sm:py-8">
        {activeTab === 'single' ? (
          singleImage ? (
            <SingleEditor
              imageItem={singleImage}
              theme={theme}
              onClear={() => setSingleImage(null)}
              onNotify={showNotification}
            />
          ) : (
            <div className="space-y-8 animate-in fade-in">
              {/* Hero Banner with Gold Accents */}
              <div className="text-center max-w-2xl mx-auto pt-2 sm:pt-4">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold mb-4 bg-amber-500/15 border border-amber-500/30 text-amber-300">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-spin" />
                  <span>সরকারি ও আন্তর্জাতিক চাকরির স্ট্যান্ডার্ড ছবি তৈরির সেরা টুল</span>
                </div>

                <h1 className={`text-2xl sm:text-4xl font-black tracking-tight mb-3 ${
                  theme === 'gold' ? 'gold-text' : 'text-white'
                }`}>
                  ছবি রিসাইজার ও রেজোলিউশন নিয়ন্ত্রণ
                </h1>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  ছবি আপলোড ও কাটিং করার সাথে সাথে <span className="text-amber-400 font-bold">৫৫ কেবি সাইজের ভেতর</span> রূপান্তর হয়ে স্বয়ংক্রিয়ভাবে গ্যালারিতে সেভ হবে। ব্যাকগ্রাউন্ড কাটুন এবং রিয়াল ফেস ঠিক রেখে স্পষ্ট ছবি তৈরি করুন।
                </p>
              </div>

              {/* Uploader Section */}
              <div className="max-w-2xl mx-auto">
                <ImageUploader
                  onImagesSelected={handleSingleImageSelected}
                  multiple={false}
                  theme={theme}
                />
              </div>

              {/* Highlight Features Cards (3 cards) */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 max-w-5xl mx-auto">
                {/* Feature 1 */}
                <div className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                  theme === 'gold' ? 'gold-card border-amber-500/25' : 'bg-slate-900/60 border-slate-800'
                }`}>
                  <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center mb-3">
                    <Zap className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-white mb-1">সর্বোচ্চ ৫৫ কেবি নিশ্চয়তা</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    বাংলাদেশি চাকরির পোর্টাল (Teletalk, PSC) ও ফরমের জন্য ছবির সাইজ কঠোরভাবে ৫৫ KB বা তার নিচে সীমাবদ্ধ রাখা হয়।
                  </p>
                </div>

                {/* Feature 2: NID Scanner Highlight */}
                <div
                  onClick={() => setActiveTab('nid')}
                  className={`p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer group hover:border-amber-400 ${
                    theme === 'gold' ? 'gold-card border-amber-500/35 shadow-lg shadow-amber-500/10' : 'bg-slate-900/60 border-slate-800'
                  }`}
                >
                  <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                    <Crop className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-white mb-1 group-hover:text-amber-300 flex items-center justify-between">
                    <span>ক্যাম স্ক্যানার NID কার্ড</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 font-bold">নতুন</span>
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    NID কার্ডের ছবি তুললেই ক্যাম স্ক্যানারের মতো অটো রিসাইজ ও ক্রপ হয়ে এক পৃষ্ঠায় (A4 শিট) ফটোকপি রেডি হয়ে যাবে।
                  </p>
                </div>

                {/* Feature 3 */}
                <div className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                  theme === 'gold' ? 'gold-card border-amber-500/25' : 'bg-slate-900/60 border-slate-800'
                }`}>
                  <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center mb-3">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-white mb-1">১০০% নিরাপদ ও অফলাইন</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    ছবি কোনো সার্ভারে পাঠানো হয় না। সবকিছু সম্পূর্ণ আপনার মোবাইলের ভিতরেই প্রসেস হয়, ইন্টারনেট ছাড়াও কাজ করে।
                  </p>
                </div>
              </div>
            </div>
          )
        ) : activeTab === 'nid' ? (
          <NIDScanner
            theme={theme}
            onNotify={showNotification}
          />
        ) : (
          <BatchProcessor
            initialItems={batchImages}
            theme={theme}
            onNotify={showNotification}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="mt-16 border-t border-slate-800/80 py-6 text-center text-xs text-slate-400">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-bold text-white">ফটো রিসাইজার</span>
            <span>•</span>
            <span className="text-amber-400">৫৫ কেবি লিমিট অপ্টিমাইজার</span>
          </div>

          <div className="flex items-center gap-4 text-[11px] text-slate-400">
            <span>অ্যান্ড্রয়েড ও আইওএস সাপোর্টেড</span>
            <span>•</span>
            <span>অফলাইন প্রগ্রেসিভ ওয়েব অ্যাপ (PWA)</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
