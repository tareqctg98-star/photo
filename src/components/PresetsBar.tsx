import React from 'react';
import { PHOTO_PRESETS } from '../utils/presets';
import type { PresetItem, ThemeMode } from '../types';
import { Check, Star } from 'lucide-react';

interface PresetsBarProps {
  currentWidth: number;
  currentHeight: number;
  onSelectPreset: (preset: PresetItem) => void;
  theme: ThemeMode;
}

export const PresetsBar: React.FC<PresetsBarProps> = ({
  currentWidth,
  currentHeight,
  onSelectPreset,
  theme,
}) => {
  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-2">
        <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
          <Star className="w-3.5 h-3.5 text-amber-400" />
          <span>প্রয়োজনীয় স্ট্যান্ডার্ড সাইজ প্রিসেট (এক ক্লিকে সেট করুন)</span>
        </label>
        <span className="text-[11px] text-amber-400/90 font-mono">সর্বোচ্চ ৫৫ KB লিমিট</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {PHOTO_PRESETS.map((preset) => {
          const isSelected =
            currentWidth === preset.width && currentHeight === preset.height;

          return (
            <button
              key={preset.id}
              onClick={() => onSelectPreset(preset)}
              className={`relative flex flex-col p-2.5 rounded-2xl border text-left transition-all duration-200 active:scale-95 ${
                isSelected
                  ? theme === 'gold'
                    ? 'gold-card border-amber-400 shadow-md shadow-amber-500/20'
                    : 'bg-amber-500/15 border-amber-500 text-white shadow-sm'
                  : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700 hover:bg-slate-800/60'
              }`}
            >
              {preset.tag && (
                <span className="absolute top-2 right-2 text-[9px] px-1.5 py-0.2 rounded-full font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {preset.tag}
                </span>
              )}

              <div className="flex items-center gap-1">
                <span className="font-bold text-xs text-white truncate max-w-[120px]">
                  {preset.nameBangla}
                </span>
                {isSelected && <Check className="w-3.5 h-3.5 text-amber-400 shrink-0 ml-auto" />}
              </div>

              <span className="text-[11px] font-mono text-amber-400 mt-1">
                {preset.width} × {preset.height} px
              </span>
              
              <span className="text-[10px] text-slate-400 line-clamp-1 mt-0.5">
                {preset.description}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
