import React, { useState } from 'react';
import { Download, Smartphone, Check, X, Copy, ExternalLink, HelpCircle, Share2, PlusSquare } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { ThemeMode } from '../types';

interface PWAInstallButtonProps {
  theme: ThemeMode;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ theme }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showModal, setShowModal] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const handleInstallClick = async () => {
    if (isInstallable) {
      const success = await install();
      if (!success) {
        setShowModal(true);
      }
    } else {
      setShowModal(true);
    }
  };

  const copyAppUrl = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  // If already running in standalone mode (already installed app)
  if (isInstalled) {
    return (
      <div className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border ${
        theme === 'gold'
          ? 'bg-amber-950/50 text-amber-300 border-amber-500/40'
          : 'bg-emerald-950/50 text-emerald-300 border-emerald-500/40'
      }`}>
        <Check className="w-3.5 h-3.5 text-emerald-400" />
        <span>অ্যাপ ইনস্টল করা আছে</span>
      </div>
    );
  }

  return (
    <>
      {/* Prominent Header Install Button */}
      <button
        onClick={handleInstallClick}
        title="মোবাইলে অ্যাপ ইনস্টল করুন"
        className={`flex items-center gap-1.5 sm:gap-2 px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 shadow-md active:scale-95 ${
          theme === 'gold'
            ? 'gold-gradient text-slate-950 hover:brightness-110 shadow-amber-500/30 ring-2 ring-amber-400/40'
            : 'bg-amber-500 text-slate-950 hover:bg-amber-400 shadow-amber-500/20'
        }`}
      >
        <Smartphone className="w-4 h-4 animate-bounce shrink-0" />
        <span>অ্যাপ ইনস্টল</span>
      </button>

      {/* Comprehensive Mobile & Desktop Installation Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in">
          <div className={`relative w-full max-w-md rounded-3xl p-5 sm:p-6 shadow-2xl border ${
            theme === 'gold' ? 'gold-card border-amber-500/50' : 'bg-slate-900 border-slate-700'
          } text-slate-100 max-h-[92vh] overflow-y-auto`}>
            {/* Close Button */}
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>

            {/* App Icon & Title */}
            <div className="flex items-center gap-3.5 mb-5 pb-4 border-b border-slate-800">
              <div className="w-13 h-13 rounded-2xl p-2 gold-gradient flex items-center justify-center shadow-lg shadow-amber-500/20 shrink-0">
                <img src="/icon.svg" alt="ফটো রিসাইজার" className="w-full h-full object-contain" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                  <span>ফটো রিসাইজার ইনস্টল</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    PWA অ্যাপ
                  </span>
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">
                  প্লে-স্টোর ছাড়াই সরাসরি আপনার ফোনের হোম স্ক্রিনে ইনস্টল হবে!
                </p>
              </div>
            </div>

            {/* Direct 1-Click Install if browser prompted */}
            {isInstallable && (
              <div className="mb-5 p-4 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-center">
                <p className="text-xs text-amber-300 font-semibold mb-2.5">
                  আপনার ব্রাউজার সরাসরি ইনস্টল সাপোর্ট করছে:
                </p>
                <button
                  onClick={async () => {
                    await install();
                    setShowModal(false);
                  }}
                  className="w-full py-3 rounded-xl gold-gradient font-black text-slate-950 text-sm shadow-lg active:scale-95 transition flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>এখনই ১ ক্লিকে ইনস্টল করুন</span>
                </button>
              </div>
            )}

            {/* Platform Guides */}
            <div className="space-y-4">
              {/* Android Guide */}
              <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                  <Smartphone className="w-4 h-4" />
                  <span>অ্যান্ড্রয়েড ফোন (Chrome / Samsung Internet):</span>
                </div>
                <ol className="text-xs text-slate-300 space-y-2 list-decimal list-inside leading-relaxed">
                  <li>
                    ক্রোম ব্রাউজারের উপরে ডানের <span className="font-bold text-amber-300">তিনটি ডট (⋮)</span> মেন্যুতে চাপ দিন।
                  </li>
                  <li>
                    <span className="font-bold text-amber-300">‘Install app’</span> বা <span className="font-bold text-amber-300">‘Add to Home screen’</span> সিলেক্ট করুন।
                  </li>
                  <li>
                    ইনস্টল বাটনে চাপ দিলেই মোবাইলের অ্যাপ তালিকায় <span className="font-bold text-amber-300">”ফটো রিসাইজার”</span> যুক্ত হয়ে যাবে!
                  </li>
                </ol>
              </div>

              {/* iOS Safari Guide */}
              <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                  <Share2 className="w-4 h-4" />
                  <span>আইফোন / আইপ্যাড (Safari ব্রাউজার):</span>
                </div>
                <ol className="text-xs text-slate-300 space-y-2 list-decimal list-inside leading-relaxed">
                  <li>
                    সাফারি ব্রাউজারের নিচের <span className="font-bold text-amber-300">Share বাটন (চারকোনা তীর)</span>-এ চাপ দিন।
                  </li>
                  <li>
                    নিচে স্ক্রোল করে <span className="font-bold text-amber-300">‘Add to Home Screen’</span> চাপুন।
                  </li>
                  <li>উপরে ডানে <span className="font-bold text-amber-300">‘Add’</span> চাপলেই আপনার আইফোনে ইনস্টল হয়ে যাবে।</li>
                </ol>
              </div>

              {/* Copy App Link to open directly in Chrome/Safari */}
              <div className="p-3.5 rounded-2xl bg-slate-950/90 border border-slate-800 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[11px] font-bold text-slate-300 block">সরাসরি ক্রোম ব্রাউজারে খুলতে:</span>
                  <span className="text-[10px] text-slate-500 truncate block">লিংকটি কপি করে ক্রোম ব্রাউজারে পেস্ট করুন</span>
                </div>

                <button
                  type="button"
                  onClick={copyAppUrl}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition active:scale-95 ${
                    copied
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-800 hover:bg-slate-700 text-amber-400 border border-amber-500/30'
                  }`}
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'কপি হয়েছে!' : 'লিংক কপি'}</span>
                </button>
              </div>
            </div>

            {/* Close Button */}
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="mt-5 w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs sm:text-sm font-bold transition"
            >
              বন্ধ করুন
            </button>
          </div>
        </div>
      )}
    </>
  );
};
