import React from 'react';
import { Sparkles, Layers, Sliders, WifiOff, Sun, Moon, CreditCard } from 'lucide-react';
import type { ThemeMode } from '../types';
import { PWAInstallButton } from './PWAInstallButton';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface HeaderProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  activeTab: 'single' | 'nid' | 'batch';
  onSelectTab: (tab: 'single' | 'nid' | 'batch') => void;
  batchCount?: number;
}

export const Header: React.FC<HeaderProps> = ({
  theme,
  onToggleTheme,
  activeTab,
  onSelectTab,
  batchCount = 0,
}) => {
  const isOnline = useOnlineStatus();

  return (
    <header className={`sticky top-0 z-40 backdrop-blur-md border-b transition-colors duration-300 ${
      theme === 'gold'
        ? 'bg-black/90 border-amber-500/30 shadow-lg shadow-black/50'
        : 'bg-slate-900/90 border-slate-800 shadow-md'
    }`}>
      {/* Offline Alert Strip */}
      {!isOnline && (
        <div className="bg-amber-600/90 text-amber-950 font-bold px-3 py-1 text-center text-xs flex items-center justify-center gap-1.5 animate-pulse">
          <WifiOff className="w-3.5 h-3.5" />
          <span>অফলাইন মোড সক্রিয় — আপনার ছবি মোবাইলের ভিতরেই প্রসেস হচ্ছে, ইন্টারনেটের প্রয়োজন নেই!</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3">
        <div className="flex items-center justify-between gap-2">
          {/* Logo & App Name */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className={`relative p-2 sm:p-2.5 rounded-2xl flex items-center justify-center transition-transform hover:scale-105 ${
              theme === 'gold'
                ? 'gold-gradient shadow-md shadow-amber-500/30 text-slate-950'
                : 'bg-gradient-to-br from-amber-500 to-amber-600 text-slate-950 shadow-md'
            }`}>
              {/* App Icon preview */}
              <img src="/icon.svg" alt="ফটো রিসাইজার" className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg object-contain" />
              <div className="absolute -bottom-1 -right-1 px-1 py-0.2 bg-black text-[9px] font-black text-amber-400 rounded-sm border border-amber-500/60 leading-tight">
                ৫৫KB
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h1 className={`text-lg sm:text-xl font-black tracking-tight ${
                  theme === 'gold' ? 'gold-text' : 'text-white'
                }`}>
                  ফটো রিসাইজার
                </h1>
                <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30">
                  <Sparkles className="w-2.5 h-2.5" /> সর্বোচ্চ ৫৫ কেবি
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-none mt-0.5 hidden xs:flex items-center gap-1.5">
                <span>ছবি রিসাইজ ও NID স্ক্যানার</span>
                <span>•</span>
                <span className="text-amber-400/90 font-medium">ডিজাইনার MD Tareq</span>
              </p>
            </div>
          </div>

          {/* Action Controls & Navigation */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            {/* Mode Selector Tabs (Single / NID / Batch) */}
            <div className={`flex p-0.5 rounded-xl border ${
              theme === 'gold'
                ? 'bg-amber-950/40 border-amber-500/30'
                : 'bg-slate-800/80 border-slate-700'
            }`}>
              <button
                onClick={() => onSelectTab('single')}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'single'
                    ? theme === 'gold'
                      ? 'gold-gradient text-slate-950 shadow-sm'
                      : 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">একক ছবি</span>
                <span className="sm:hidden">ছবি</span>
              </button>

              <button
                onClick={() => onSelectTab('nid')}
                className={`relative flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'nid'
                    ? theme === 'gold'
                      ? 'gold-gradient text-slate-950 shadow-sm'
                      : 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden sm:inline">NID স্ক্যানার</span>
                <span className="sm:hidden">NID</span>
                <span className="hidden lg:inline-block text-[9px] px-1 bg-amber-500/30 text-amber-300 rounded font-bold">
                  ক্যাম
                </span>
              </button>

              <button
                onClick={() => onSelectTab('batch')}
                className={`relative flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'batch'
                    ? theme === 'gold'
                      ? 'gold-gradient text-slate-950 shadow-sm'
                      : 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">ব্যাচ প্রসেসিং</span>
                <span className="sm:hidden">ব্যাচ</span>
                {batchCount > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.2 bg-red-600 text-white rounded-full text-[9px] font-bold">
                    {batchCount}
                  </span>
                )}
              </button>
            </div>

            {/* Gold Mode Toggle */}
            <button
              onClick={onToggleTheme}
              title={theme === 'gold' ? 'ডার্ক মোডে পরিবর্তন করুন' : 'গোল্ড মোড সক্রিয় করুন'}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl text-xs font-semibold border transition-all active:scale-95 ${
                theme === 'gold'
                  ? 'border-amber-400/60 bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 shadow-sm shadow-amber-500/20'
                  : 'border-slate-700 bg-slate-800 text-slate-300 hover:border-amber-500/50 hover:text-amber-400'
              }`}
            >
              {theme === 'gold' ? (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-spin" />
                  <span className="hidden md:inline">গোল্ড মোড ON</span>
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden md:inline">গোল্ড মোড</span>
                </>
              )}
            </button>

            {/* PWA Install Button */}
            <PWAInstallButton theme={theme} />
          </div>
        </div>
      </div>
    </header>
  );
};
