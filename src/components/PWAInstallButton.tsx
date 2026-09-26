import React, { useState } from 'react';
import { Download, Smartphone, Check, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { ThemeMode } from '../types';

interface PWAInstallButtonProps {
  theme: ThemeMode;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ theme }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [showManualGuide, setShowManualGuide] = useState(false);

  // When already installed as standalone PWA
  if (isInstalled) {
    return (
      <div className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border ${
        theme === 'gold'
          ? 'bg-amber-950/40 text-amber-300 border-amber-500/40'
          : 'bg-emerald-950/40 text-emerald-300 border-emerald-500/40'
      }`}>
        <Check className="w-3.5 h-3.5 text-emerald-400" />
        <span>অ্যাপ ইনস্টল করা আছে</span>
      </div>
    );
  }

  return (
    <>
      {isInstallable ? (
        <button
          onClick={install}
          title="মোবাইলে বা কম্পিউটারে অ্যাপ ইনস্টল করুন"
          className={`flex items-center gap-2 px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 shadow-sm active:scale-95 ${
            theme === 'gold'
              ? 'gold-gradient text-slate-950 hover:brightness-110 shadow-amber-500/20'
              : 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 hover:from-amber-400 hover:to-amber-500'
          }`}
        >
          <Smartphone className="w-4 h-4 animate-bounce" />
          <span>অ্যাপ ইনস্টল</span>
        </button>
      ) : isIOS ? (
        <button
          onClick={() => setShowIOSGuide(true)}
          title="আইফোনে ইনস্টল নিয়মাবলী"
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs sm:text-sm font-medium border transition-all active:scale-95 ${
            theme === 'gold'
              ? 'border-amber-500/40 text-amber-300 hover:bg-amber-950/30'
              : 'border-slate-600 text-slate-200 hover:bg-slate-800'
          }`}
        >
          <Download className="w-3.5 h-3.5" />
          <span>আইফোনে ইনস্টল</span>
        </button>
      ) : (
        <button
          onClick={() => setShowManualGuide(true)}
          title="কীভাবে ফোনে অ্যাপটি ইনস্টল করবেন"
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-all ${
            theme === 'gold'
              ? 'border-amber-500/30 text-amber-300 hover:bg-amber-950/20'
              : 'border-slate-700 text-slate-300 hover:bg-slate-800/60'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden xs:inline">ইনস্টল নির্দেশিকা</span>
        </button>
      )}

      {/* iOS Safari Guide Modal */}
      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="relative w-full max-w-sm rounded-2xl bg-slate-900 border border-amber-500/40 p-6 shadow-2xl text-slate-100">
            <button
              onClick={() => setShowIOSGuide(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                <Smartphone className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-amber-300">আইফোনে (iOS) ইনস্টল করার নিয়ম</h3>
                <p className="text-xs text-slate-400">সাফারি (Safari) ব্রাউজার ব্যবহার করুন</p>
              </div>
            </div>

            <ol className="space-y-3 text-xs sm:text-sm text-slate-300 list-decimal list-inside bg-slate-950/50 p-3.5 rounded-xl border border-slate-800">
              <li>সাফারি ব্রাউজারের নিচের <span className="font-semibold text-amber-300">শেয়ার (Share) আইকন</span>-এ চাপ দিন।</li>
              <li>নিচের দিকে স্ক্রোল করে <span className="font-semibold text-amber-300">‘Add to Home Screen’</span> অপশনটি সিলেক্ট করুন।</li>
              <li>উপরে ডানে <span className="font-semibold text-amber-300">‘Add’</span> এ ক্লিক করলেই আপনার ফোনে অ্যাপের মতো সেভ হয়ে যাবে।</li>
            </ol>

            <button
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full py-2.5 rounded-xl gold-gradient font-bold text-slate-950 text-sm active:scale-95 transition"
            >
              ঠিক আছে, বুঝেছি
            </button>
          </div>
        </div>
      )}

      {/* General Android & Desktop Install Guide */}
      {showManualGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="relative w-full max-w-sm rounded-2xl bg-slate-900 border border-amber-500/40 p-6 shadow-2xl text-slate-100">
            <button
              onClick={() => setShowManualGuide(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                <Smartphone className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-amber-300">মোবাইলে ইনস্টল করার নিয়ম</h3>
                <p className="text-xs text-slate-400">অ্যান্ড্রয়েড ও ক্রোম ব্রাউজার</p>
              </div>
            </div>

            <div className="space-y-3 text-xs sm:text-sm text-slate-300 bg-slate-950/50 p-3.5 rounded-xl border border-slate-800">
              <p>১. ক্রোম ব্রাউজারের উপরের ডানের <span className="font-semibold text-amber-300">তিনটি ডট (⋮)</span> মেন্যুতে ক্লিক করুন।</p>
              <p>২. <span className="font-semibold text-amber-300">‘Install app’</span> বা <span className="font-semibold text-amber-300">‘Add to Home Screen’</span> চাপুন।</p>
              <p>৩. এরপর সরাসরি আপনার মোবাইলের হোম স্ক্রিন থেকে যেকোনো সময় ইন্টারনেট ছাড়াই ব্যবহার করতে পারবেন!</p>
            </div>

            <button
              onClick={() => setShowManualGuide(false)}
              className="mt-5 w-full py-2.5 rounded-xl gold-gradient font-bold text-slate-950 text-sm active:scale-95 transition"
            >
              বন্ধ করুন
            </button>
          </div>
        </div>
      )}
    </>
  );
};
