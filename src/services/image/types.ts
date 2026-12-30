export type ImageOutputFormat = 'png' | 'jpeg' | 'webp' | 'bmp';

export type WatermarkPosition =
  | 'bottom-right'
  | 'bottom-left'
  | 'top-right'
  | 'top-left'
  | 'center';

export interface ImageCropConfig {
  enabled: boolean;
  xPct: number; // 0..95
  yPct: number; // 0..95
  widthPct: number; // 5..100
  heightPct: number; // 5..100
}

export interface ImageFilterConfig {
  brightness: number; // 50..150 (default 100)
  contrast: number; // 50..150 (default 100)
  saturation: number; // 0..200 (default 100)
  grayscale: number; // 0..100 (default 0)
  blur: number; // 0..16 px (default 0)
}

export interface ImageWatermarkConfig {
  enabled: boolean;
  text: string;
  position: WatermarkPosition;
  fontSize: number; // px relative to output height or direct px
  opacity: number; // 0.1..1
  colorHex: string;
}

export interface ImageProcessOptions {
  format: ImageOutputFormat;
  quality: number; // 0.1..1 for jpeg/webp
  resizeEnabled: boolean;
  targetWidth?: number;
  targetHeight?: number;
  lockAspectRatio: boolean;
  rotation: 0 | 90 | 180 | 270;
  flipHorizontal: boolean;
  flipVertical: boolean;
  crop: ImageCropConfig;
  filters: ImageFilterConfig;
  watermark: ImageWatermarkConfig;
  backgroundFill?: string; // used for JPEG/BMP flattening transparent pixels
}

export interface ImageProcessResult {
  blob: Blob;
  fileName: string;
  width: number;
  height: number;
  mimeType: string;
  originalSize: number;
  outputSize: number;
}

export interface ExtractedGifFrame {
  index: number;
  blob: Blob;
  fileName: string;
  durationMs: number;
  width: number;
  height: number;
}

export interface FaviconBundleAsset {
  fileName: string;
  blob: Blob;
  sizeLabel: string;
  dimension?: number;
}

export const DEFAULT_IMAGE_OPTIONS: ImageProcessOptions = {
  format: 'webp',
  quality: 0.85,
  resizeEnabled: false,
  lockAspectRatio: true,
  rotation: 0,
  flipHorizontal: false,
  flipVertical: false,
  crop: {
    enabled: false,
    xPct: 0,
    yPct: 0,
    widthPct: 100,
    heightPct: 100,
  },
  filters: {
    brightness: 100,
    contrast: 100,
    saturation: 100,
    grayscale: 0,
    blur: 0,
  },
  watermark: {
    enabled: false,
    text: 'FILEVERSE',
    position: 'bottom-right',
    fontSize: 32,
    opacity: 0.65,
    colorHex: '#ffffff',
  },
  backgroundFill: '#ffffff',
};
