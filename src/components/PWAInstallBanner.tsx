import React, { useState } from 'react';
import { Smartphone, Download, X, Sparkles } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { ThemeMode } from '../types';

interface PWAInstallBannerProps {
  theme: ThemeMode;
}

export const PWAInstallBanner: React.FC<PWAInstallBannerProps> = ({ theme }) => {
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState<boolean>(false);
  const [showGuide, setShowGuide] = useState<boolean>(false);

  // Don't show if already running as installed standalone app or dismissed in session
  if (isInstalled || dismissed) return null;

  const handleInstall = async () => {
    if (isInstallable) {
      const res = await install();
      if (!res) setShowGuide(true);
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      {/* Mobile Sticky Install Notification Bar */}
      <div className={`w-full border-b transition-all duration-300 py-2 px-3 sm:px-6 ${
        theme === 'gold'
          ? 'bg-amber-950/80 border-amber-500/40 text-amber-200'
          : 'bg-slate-900 border-slate-800 text-slate-200'
      }`}>
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl p-1 gold-gradient flex items-center justify-center shrink-0 shadow-md">
              <img src="/icon.svg" alt="App Icon" className="w-full h-full object-contain" />
            </div>
            <div className="truncate">
              <span className="font-bold text-white block sm:inline mr-1">
                ফটো রিসাইজার অ্যাপ ফোনে ইনস্টল করুন
              </span>
              <span className="text-[11px] text-amber-300/90 hidden xs:inline">
                • অফলাইনে ৫৫ কেবিতে কাজ করবে
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleInstall}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black shadow-md transition active:scale-95 ${
                theme === 'gold'
                  ? 'gold-gradient text-slate-950 hover:brightness-110 shadow-amber-500/30'
                  : 'bg-amber-500 text-slate-950 hover:bg-amber-400'
              }`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>ইনস্টল করুন</span>
            </button>

            <button
              type="button"
              onClick={() => setDismissed(true)}
              className="p-1 rounded-lg text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Manual Step Guide Modal if browser doesn't trigger prompt automatically */}
      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="relative w-full max-w-sm rounded-3xl bg-slate-900 border border-amber-500/50 p-6 shadow-2xl text-slate-100">
            <button
              onClick={() => setShowGuide(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                <Smartphone className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-amber-300">ফোনে ইনস্টল করার নিয়ম</h3>
                <p className="text-xs text-slate-400">খুব সহজ ২ টি ধাপ</p>
              </div>
            </div>

            <div className="space-y-3 text-xs sm:text-sm text-slate-300 bg-slate-950/70 p-4 rounded-2xl border border-slate-800">
              <p>
                ১. আপনার মোবাইলের ব্রাউজার (Chrome) এর উপরে ডান কোণে <strong className="text-amber-400">তিনটি ডট (⋮)</strong> মেন্যুতে ক্লিক করুন।
              </p>
              <p>
                ২. তালিকা থেকে <strong className="text-amber-400">‘Install app’</strong> বা <strong className="text-amber-400">‘Add to Home Screen’</strong> চাপুন।
              </p>
              <p className="text-xs text-emerald-400 font-semibold pt-1 border-t border-slate-800">
                ✓ সাথে সাথে আপনার ফোনের অ্যাপ লিস্টে যুক্ত হয়ে যাবে এবং ইন্টারনেট ছাড়াই চলবে!
              </p>
            </div>

            <button
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full py-2.5 rounded-xl gold-gradient font-bold text-slate-950 text-sm active:scale-95 transition"
            >
              ঠিক আছে, বুঝেছি
            </button>
          </div>
        </div>
      )}
    </>
  );
};
