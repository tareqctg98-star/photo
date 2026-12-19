import React from 'react';
import {
  FilePlus2,
  Sliders,
  CreditCard,
  Download,
  Trash2,
} from 'lucide-react';
import type { ThemeMode } from '../types';

interface QuickMenuBarProps {
  theme: ThemeMode;
  activeTab: 'single' | 'nid' | 'batch';
  onNew: () => void;
  onSizeCustom: () => void;
  onNidResize: () => void;
  onDownload: () => void;
  onClear: () => void;
  canDownload: boolean;
  canClear: boolean;
}

export const QuickMenuBar: React.FC<QuickMenuBarProps> = ({
  theme,
  activeTab,
  onNew,
  onSizeCustom,
  onNidResize,
  onDownload,
  onClear,
  canDownload,
  canClear,
}) => {
  const isGold = theme === 'gold';

  const baseItem =
    'flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 py-2 px-1.5 sm:px-3 rounded-xl text-[11px] sm:text-xs font-bold border transition-all duration-150 active:scale-95 whitespace-nowrap cursor-pointer';

  const inactiveStyle = isGold
    ? 'bg-black/60 border-amber-500/25 text-amber-100 hover:bg-amber-950/50 hover:border-amber-400/50'
    : 'bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-slate-700/80 hover:border-slate-500';

  const activeStyle = isGold
    ? 'gold-gradient text-slate-950 border-amber-300 shadow-sm shadow-amber-500/25'
    : 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm';

  return (
    <nav
      aria-label="প্রধান মেনু"
      className={`w-full border-b transition-colors duration-300 ${
        isGold
          ? 'bg-[#120e0a]/95 border-amber-500/25'
          : 'bg-slate-900/95 border-slate-800'
      }`}
    >
      <div className="max-w-7xl mx-auto px-2 sm:px-6 py-2">
        <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
          {/* নিউ (New) */}
          <button
            type="button"
            onClick={onNew}
            title="নতুন ছবি নির্বাচন করুন"
            className={`${baseItem} ${inactiveStyle}`}
          >
            <FilePlus2 className="w-4 h-4 text-amber-400 shrink-0" />
            <span>নিউ</span>
          </button>

          {/* Size Custom */}
          <button
            type="button"
            onClick={onSizeCustom}
            title="কাস্টম সাইজ ও রেজোলিউশন সেট করুন"
            className={`${baseItem} ${
              activeTab === 'single' ? activeStyle : inactiveStyle
            }`}
          >
            <Sliders
              className={`w-4 h-4 shrink-0 ${
                activeTab === 'single' ? 'text-slate-950' : 'text-amber-400'
              }`}
            />
            <span>Size Custom</span>
          </button>

          {/* NID Resize */}
          <button
            type="button"
            onClick={onNidResize}
            title="NID কার্ড রিসাইজ ও এক পৃষ্ঠায় স্ক্যান"
            className={`${baseItem} ${
              activeTab === 'nid' ? activeStyle : inactiveStyle
            }`}
          >
            <CreditCard
              className={`w-4 h-4 shrink-0 ${
                activeTab === 'nid' ? 'text-slate-950' : 'text-amber-400'
              }`}
            />
            <span>NID Resize</span>
          </button>

          {/* Download */}
          <button
            type="button"
            onClick={onDownload}
            title="প্রসেস করা ছবি ডাউনলোড করুন"
            className={`${baseItem} ${
              canDownload
                ? isGold
                  ? 'bg-emerald-600/90 border-emerald-400/70 text-white hover:bg-emerald-500 shadow-sm shadow-emerald-900/40'
                  : 'bg-emerald-600 border-emerald-500 text-white hover:bg-emerald-500'
                : isGold
                ? 'bg-black/40 border-amber-500/15 text-slate-400 hover:border-amber-500/30'
                : 'bg-slate-800/40 border-slate-800 text-slate-400 hover:border-slate-700'
            }`}
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Download</span>
          </button>

          {/* Clear */}
          <button
            type="button"
            onClick={onClear}
            title="সবকিছু মুছে পরিষ্কার করুন"
            className={`${baseItem} ${
              canClear
                ? 'bg-red-950/50 border-red-500/40 text-red-300 hover:bg-red-900/60 hover:text-red-200'
                : isGold
                ? 'bg-black/40 border-amber-500/15 text-slate-400 hover:border-amber-500/30'
                : 'bg-slate-800/40 border-slate-800 text-slate-400 hover:border-slate-700'
            }`}
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            <span>Clear</span>
          </button>
        </div>
      </div>
    </nav>
  );
};
