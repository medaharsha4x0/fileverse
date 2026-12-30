import { encodeCanvasToBmpBlob } from './encoders';
import type {
  ExtractedGifFrame,
  ImageOutputFormat,
  ImageProcessOptions,
  ImageProcessResult,
} from './types';

export function getOutputMime(format: ImageOutputFormat): string {
  switch (format) {
    case 'jpeg':
      return 'image/jpeg';
    case 'webp':
      return 'image/webp';
    case 'bmp':
      return 'image/bmp';
    case 'png':
    default:
      return 'image/png';
  }
}

export function getOutputExtension(format: ImageOutputFormat): string {
  return format === 'jpeg' ? 'jpg' : format;
}

export function stripExtension(filename: string): string {
  return filename.replace(/\.[^.]+$/, '') || 'image';
}

export function loadImageElement(file: File): Promise<{
  img: HTMLImageElement;
  objectUrl: string;
  width: number;
  height: number;
}> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      resolve({
        img,
        objectUrl,
        width: img.naturalWidth || img.width || 512,
        height: img.naturalHeight || img.height || 512,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Could not decode image "${file.name}".`));
    };
    img.src = objectUrl;
  });
}

function buildFilterString(options: ImageProcessOptions): string {
  const { brightness, contrast, saturation, grayscale, blur } = options.filters;
  const parts: string[] = [];
  if (brightness !== 100) parts.push(`brightness(${brightness}%)`);
  if (contrast !== 100) parts.push(`contrast(${contrast}%)`);
  if (saturation !== 100) parts.push(`saturate(${saturation}%)`);
  if (grayscale > 0) parts.push(`grayscale(${grayscale}%)`);
  if (blur > 0) parts.push(`blur(${blur}px)`);
  return parts.length > 0 ? parts.join(' ') : 'none';
}

export function renderImageToCanvas(
  img: HTMLImageElement,
  options: ImageProcessOptions,
): HTMLCanvasElement {
  const natW = img.naturalWidth || img.width || 512;
  const natH = img.naturalHeight || img.height || 512;

  // 1. Crop source rectangle in native coordinates
  const sx = options.crop.enabled ? Math.round((options.crop.xPct / 100) * natW) : 0;
  const sy = options.crop.enabled ? Math.round((options.crop.yPct / 100) * natH) : 0;
  const rawSw = options.crop.enabled ? Math.round((options.crop.widthPct / 100) * natW) : natW;
  const rawSh = options.crop.enabled ? Math.round((options.crop.heightPct / 100) * natH) : natH;
  const sw = Math.max(1, Math.min(rawSw, natW - sx));
  const sh = Math.max(1, Math.min(rawSh, natH - sy));

  // 2. Compute target size before rotation
  let drawW = sw;
  let drawH = sh;
  if (options.resizeEnabled && (options.targetWidth || options.targetHeight)) {
    const reqW = options.targetWidth;
    const reqH = options.targetHeight;
    if (options.lockAspectRatio) {
      if (reqW && reqW > 0) {
        drawW = Math.max(1, Math.round(reqW));
        drawH = Math.max(1, Math.round((sh / sw) * drawW));
      } else if (reqH && reqH > 0) {
        drawH = Math.max(1, Math.round(reqH));
        drawW = Math.max(1, Math.round((sw / sh) * drawH));
      }
    } else {
      drawW = reqW && reqW > 0 ? Math.max(1, Math.round(reqW)) : sw;
      drawH = reqH && reqH > 0 ? Math.max(1, Math.round(reqH)) : sh;
    }
  }

  // 3. Swap output dimensions when rotated 90° or 270°
  const swapped = options.rotation === 90 || options.rotation === 270;
  const outW = swapped ? drawH : drawW;
  const outH = swapped ? drawW : drawH;

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is not available.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Flatten transparent backgrounds for JPEG and BMP
  if (options.format === 'jpeg' || options.format === 'bmp') {
    ctx.fillStyle = options.backgroundFill ?? '#ffffff';
    ctx.fillRect(0, 0, outW, outH);
  }

  // Apply transform + filters
  ctx.save();
  ctx.translate(outW / 2, outH / 2);
  ctx.rotate((options.rotation * Math.PI) / 180);
  ctx.scale(options.flipHorizontal ? -1 : 1, options.flipVertical ? -1 : 1);
  ctx.filter = buildFilterString(options);
  ctx.drawImage(img, sx, sy, sw, sh, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();

  // Optional text watermark drawn sharp without image blur/grayscale
  if (options.watermark.enabled && options.watermark.text.trim()) {
    const { text, position, fontSize, opacity, colorHex } = options.watermark;
    const clampedSize = Math.max(8, Math.min(240, fontSize));
    const pad = Math.max(14, Math.round(clampedSize * 0.6));

    ctx.save();
    ctx.globalAlpha = Math.max(0.05, Math.min(1, opacity));
    ctx.font = `700 ${clampedSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillStyle = colorHex || '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = Math.max(2, Math.round(clampedSize * 0.12));

    let x = outW - pad;
    let y = outH - pad;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';

    if (position === 'bottom-left') {
      x = pad;
      y = outH - pad;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
    } else if (position === 'top-left') {
      x = pad;
      y = pad;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
    } else if (position === 'top-right') {
      x = outW - pad;
      y = pad;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
    } else if (position === 'center') {
      x = outW / 2;
      y = outH / 2;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
    }

    ctx.fillText(text.trim(), x, y);
    ctx.restore();
  }

  return canvas;
}

export async function canvasToBlob(
  canvas: HTMLCanvasElement,
  format: ImageOutputFormat,
  quality: number,
): Promise<Blob> {
  if (format === 'bmp') {
    return encodeCanvasToBmpBlob(canvas);
  }

  const mime = getOutputMime(format);
  const clampedQuality = Math.max(0.1, Math.min(1, quality));

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error(`Browser failed to encode image as ${format.toUpperCase()}.`));
      },
      mime,
      format === 'png' ? undefined : clampedQuality,
    );
  });
}

export async function processImageFile(
  file: File,
  options: ImageProcessOptions,
): Promise<ImageProcessResult> {
  const { img, objectUrl } = await loadImageElement(file);
  try {
    const canvas = renderImageToCanvas(img, options);
    const blob = await canvasToBlob(canvas, options.format, options.quality);
    const ext = getOutputExtension(options.format);
    return {
      blob,
      fileName: `${stripExtension(file.name)}.${ext}`,
      width: canvas.width,
      height: canvas.height,
      mimeType: getOutputMime(options.format),
      originalSize: file.size,
      outputSize: blob.size,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

interface ImageDecoderLike {
  tracks: { ready: Promise<void>; selectedTrack: { frameCount: number } | null };
  decode: (opts: { frameIndex: number }) => Promise<{
    image: VideoFrame & { duration?: number | null };
  }>;
  close: () => void;
}

type ImageDecoderCtor = new (init: { data: BufferSource; type: string }) => ImageDecoderLike;

/**
 * Extracts frames from a GIF into PNG Blobs.
 * Uses the native WebCodecs ImageDecoder API when available (multi-frame GIF extraction),
 * and gracefully falls back to Canvas first-frame extraction on browsers without ImageDecoder.
 */
export async function extractGifFrames(
  file: File,
  onProgress?: (percent: number, text?: string) => void,
  maxFrames = 60,
): Promise<{ frames: ExtractedGifFrame[]; mode: 'multi-frame' | 'single-frame' }> {
  const base = stripExtension(file.name);
  const decoderCtor = (globalThis as unknown as { ImageDecoder?: ImageDecoderCtor }).ImageDecoder;

  if (decoderCtor) {
    try {
      onProgress?.(5, 'Reading GIF frames...');
      const buffer = await file.arrayBuffer();
      const decoder = new decoderCtor({ data: buffer, type: 'image/gif' });
      await decoder.tracks.ready;
      const trackCount = decoder.tracks.selectedTrack?.frameCount ?? 1;
      const total = Math.min(Math.max(1, trackCount), maxFrames);
      const frames: ExtractedGifFrame[] = [];

      for (let i = 0; i < total; i += 1) {
        const result = await decoder.decode({ frameIndex: i });
        const frameImage = result.image;
        const canvas = document.createElement('canvas');
        canvas.width = frameImage.displayWidth;
        canvas.height = frameImage.displayHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          frameImage.close();
          throw new Error('Could not initialize canvas for GIF frame.');
        }
        ctx.drawImage(frameImage, 0, 0);
        const durationMs = Math.round((frameImage.duration ?? 100_000) / 1000);
        frameImage.close();

        const blob = await canvasToBlob(canvas, 'png', 1);
        frames.push({
          index: i + 1,
          blob,
          fileName: `${base}-frame-${String(i + 1).padStart(3, '0')}.png`,
          durationMs,
          width: canvas.width,
          height: canvas.height,
        });

        onProgress?.(
          Math.round(10 + ((i + 1) / total) * 90),
          `Extracted frame ${i + 1} of ${total}`,
        );
      }

      decoder.close();
      return { frames, mode: total > 1 ? 'multi-frame' : 'single-frame' };
    } catch {
      // Fall through cleanly to Canvas single-frame extraction
    }
  }

  onProgress?.(40, 'Extracting first GIF frame...');
  const { img, objectUrl } = await loadImageElement(file);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize canvas context.');
    ctx.drawImage(img, 0, 0);
    const blob = await canvasToBlob(canvas, 'png', 1);
    onProgress?.(100, 'Done');
    return {
      frames: [
        {
          index: 1,
          blob,
          fileName: `${base}-frame-001.png`,
          durationMs: 0,
          width: canvas.width,
          height: canvas.height,
        },
      ],
      mode: 'single-frame',
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
