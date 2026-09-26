export type ThemeMode = 'gold' | 'dark';

export interface ImageFileItem {
  id: string;
  file: File;
  name: string;
  originalSize: number; // in bytes
  originalWidth: number;
  originalHeight: number;
  dataUrl: string; // original preview
  
  // Processed state
  processedDataUrl?: string;
  processedBlob?: Blob;
  processedSize?: number;
  processedWidth?: number;
  processedHeight?: number;
  status: 'idle' | 'processing' | 'done' | 'error';
  errorMessage?: string;
}

export interface ResizeSettings {
  targetKb: number; // default 55
  strictMax: boolean; // default true (must never exceed targetKb)
  width: number;
  height: number;
  keepAspectRatio: boolean;
  format: 'image/jpeg' | 'image/webp' | 'image/png';
  autoDownloadOnCut: boolean; // auto save to gallery/downloads on cut/crop
  
  // Enhancement & Background removal
  removeBg: boolean;
  bgType: 'transparent' | 'white' | 'blue' | 'custom';
  bgColor: string;
  bgThreshold: number; // 1-100
  
  // Real face preservation & enhancement
  enhanceFace: boolean;
  brightness: number; // -50 to 50, default 0
  contrast: number;   // -50 to 50, default 0
  sharpness: number;  // 0 to 100, default 30
  saturation: number; // -50 to 50, default 0
}

export interface PresetItem {
  id: string;
  nameBangla: string;
  description: string;
  width: number;
  height: number;
  targetKb: number;
  aspectRatio: number; // w / h
  iconName?: string;
  tag?: string;
}

export type NIDFilterMode = 'magic' | 'bw' | 'grayscale' | 'sharp' | 'original';
export type NIDLayoutMode = 'vertical_center' | 'vertical_top' | 'side_by_side' | 'compact';
export type NIDPageFormat = 'a4' | 'card_only';
export type NIDCaptureMode = 'dual_separate' | 'single_photo' | 'front_only';

export interface NIDScanState {
  frontImage: string | null;
  backImage: string | null;
  singlePhoto: string | null;
  captureMode: NIDCaptureMode;
  filter: NIDFilterMode;
  layout: NIDLayoutMode;
  pageFormat: NIDPageFormat;
  cardScale: number; // 1.0, 1.25, 1.4
  cardSpacing: number; // in px
  showBorder: boolean;
  showSignatureBox: boolean;
  includeWatermark: boolean;
  watermarkText: string;
  targetKb: number;
}
