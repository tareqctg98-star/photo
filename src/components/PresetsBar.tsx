import React from 'react';
import { PHOTO_PRESETS } from '../utils/presets';
import type { PresetItem, ThemeMode } from '../types';
import { Check, Sparkles } from 'lucide-react';

interface PresetsBarProps {
  currentWidth: number;
  currentHeight: number;
  onSelectPreset: (preset: PresetItem) => void;
  theme: ThemeMode;
}

// Compact labels for minimal screen footprint
const COMPACT_NAMES: Record<string, string> = {
  'govt-job-photo': 'চাকরির ছবি',
  'govt-job-sign': 'চাকরির স্বাক্ষর',
  'passport': 'পাসপোর্ট',
  'stamp': 'স্ট্যাম্প',
  'nid': 'এনআইডি',
  'profile': 'স্কয়ার এইচডি',
};

export const PresetsBar: React.FC<PresetsBarProps> = ({
  currentWidth,
  currentHeight,
  onSelectPreset,
  theme,
}) => {
  return (
    <div className="w-full">
      {/* Compact Header Label */}
      <div className="flex items-center justify-between mb-1.5 px-0.5">
        <label className="text-[11px] sm:text-xs font-bold text-slate-300 flex items-center gap-1.5">
          <Sparkles className="w-3 h-3 text-amber-400" />
          <span>প্রয়োজনীয় স্ট্যান্ডার্ড সাইজ প্রিসেট (এক ক্লিকে সেট করুন):</span>
        </label>
        <span className="text-[10px] text-amber-400 font-mono hidden xs:inline">
          ৫৫ KB লিমিট
        </span>
      </div>

      {/* Ultra-Compact Preset Pills (Takes 65% less space) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-1.5">
        {PHOTO_PRESETS.map((preset) => {
          const isSelected =
            currentWidth === preset.width && currentHeight === preset.height;
          const shortName = COMPACT_NAMES[preset.id] || preset.nameBangla;

          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset)}
              title={`${preset.nameBangla} - ${preset.description}`}
              className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl border text-left transition-all duration-150 active:scale-95 text-xs ${
                isSelected
                  ? theme === 'gold'
                    ? 'gold-gradient text-slate-950 font-bold border-amber-400 shadow-xs shadow-amber-500/20'
                    : 'bg-amber-500 text-slate-950 font-bold border-amber-400 shadow-xs'
                  : 'bg-slate-900/80 border-slate-800/80 hover:border-slate-700 text-slate-300 hover:bg-slate-800/70 hover:text-white'
              }`}
            >
              <div className="min-w-0 pr-1 flex flex-col justify-center">
                <span className="font-bold text-[11px] leading-tight truncate">
                  {shortName}
                </span>
                <span
                  className={`text-[10px] font-mono leading-tight ${
                    isSelected ? 'text-slate-950/80 font-semibold' : 'text-amber-400/90'
                  }`}
                >
                  {preset.width}×{preset.height}
                </span>
              </div>

              {isSelected ? (
                <div className="w-3.5 h-3.5 rounded-full bg-slate-950 text-amber-400 flex items-center justify-center shrink-0 ml-1">
                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                </div>
              ) : (
                preset.tag && (
                  <span className="text-[8px] px-1 py-0.2 rounded font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/20 shrink-0 hidden lg:inline">
                    {preset.tag}
                  </span>
                )
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
