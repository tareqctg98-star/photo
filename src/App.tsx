/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
} from 'lucide-react';
import type { ImageFileItem, ThemeMode } from './types';
import { Header } from './components/Header';
import { ImageUploader } from './components/ImageUploader';
import { SingleEditor } from './components/SingleEditor';
import { BatchProcessor } from './components/BatchProcessor';
import { NIDScanner } from './components/NIDScanner';
import { PWAInstallBanner } from './components/PWAInstallBanner';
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

      {/* Mobile Sticky Install Prompt Banner */}
      <PWAInstallBanner theme={theme} />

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
            <div className="space-y-6 animate-in fade-in pt-2">
              {/* Uploader Section */}
              <div className="max-w-2xl mx-auto">
                <ImageUploader
                  onImagesSelected={handleSingleImageSelected}
                  multiple={false}
                  theme={theme}
                />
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

          <div className="text-[11px] text-amber-300 font-semibold px-3 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 shadow-xs">
            ডিজাইনার: MD Tareq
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
