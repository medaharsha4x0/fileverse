import type { FFmpeg } from '@ffmpeg/ffmpeg';

export type FFmpegProgressCallback = (percent: number, statusText?: string) => void;

let ffmpegInstance: FFmpeg | null = null;
let loadPromise: Promise<FFmpeg> | null = null;

export function isFFmpegLoaded(): boolean {
  return Boolean(ffmpegInstance && ffmpegInstance.loaded);
}

/**
 * Lazily imports @ffmpeg/ffmpeg + @ffmpeg/util and loads the single-threaded
 * @ffmpeg/core WASM assets strictly on demand. Single-threaded core runs cleanly
 * without SharedArrayBuffer / COOP-COEP headers.
 */
export async function ensureFFmpegLoaded(
  onStatus?: (message: string) => void,
  loadingMessage = 'Loading media engine...',
): Promise<FFmpeg> {
  if (ffmpegInstance && ffmpegInstance.loaded) {
    return ffmpegInstance;
  }

  if (loadPromise) {
    onStatus?.(loadingMessage);
    return loadPromise;
  }

  onStatus?.(loadingMessage);

  loadPromise = (async () => {
    const [{ FFmpeg: FFmpegCtor }, { toBlobURL }, coreJsMod, coreWasmMod] = await Promise.all([
      import('@ffmpeg/ffmpeg'),
      import('@ffmpeg/util'),
      import('@ffmpeg/core?url'),
      import('@ffmpeg/core/wasm?url'),
    ]);

    const instance = new FFmpegCtor();
    const coreURL = await toBlobURL(coreJsMod.default, 'text/javascript');
    const wasmURL = await toBlobURL(coreWasmMod.default, 'application/wasm');

    await instance.load({ coreURL, wasmURL });
    ffmpegInstance = instance;
    return instance;
  })().catch((err) => {
    loadPromise = null;
    ffmpegInstance = null;
    throw err;
  });

  return loadPromise;
}

export function stripMediaExtension(filename: string): string {
  return filename.replace(/\.[^.]+$/, '') || 'media';
}

export function getMediaExtension(filename: string): string {
  const dot = filename.lastIndexOf('.');
  if (dot <= 0 || dot === filename.length - 1) return 'bin';
  return filename.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin';
}

export function formatSeconds(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '0:00';
  const rounded = Math.round(totalSeconds);
  const h = Math.floor(rounded / 3600);
  const m = Math.floor((rounded % 3600) / 60);
  const s = rounded % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatTimestampPrecise(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  return safe.toFixed(1);
}

/**
 * Executes an FFmpeg command in virtual memory with real progress reporting
 * and automatic virtual filesystem cleanup.
 */
export async function runFFmpegJob(params: {
  inputFile: File;
  outputExtension: string;
  outputMime: string;
  outputFileName: string;
  buildArgs: (inputName: string, outputName: string) => string[];
  loadingLabel: string;
  processingLabel: string;
  onProgress?: FFmpegProgressCallback;
}): Promise<{ blob: Blob; fileName: string }> {
  const {
    inputFile,
    outputExtension,
    outputMime,
    outputFileName,
    buildArgs,
    loadingLabel,
    processingLabel,
    onProgress,
  } = params;

  onProgress?.(2, loadingLabel);
  const ffmpeg = await ensureFFmpegLoaded((msg) => onProgress?.(5, msg), loadingLabel);
  const { fetchFile } = await import('@ffmpeg/util');

  const uniqueId = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const inputName = `in-${uniqueId}.${getMediaExtension(inputFile.name)}`;
  const outputName = `out-${uniqueId}.${outputExtension}`;

  const progressHandler = ({ progress }: { progress: number }) => {
    const pct = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
    onProgress?.(Math.round(10 + pct * 86), processingLabel);
  };

  let lastErrorLog = '';
  const logHandler = ({ message }: { message: string }) => {
    if (message) {
      lastErrorLog = message;
    }
  };

  ffmpeg.on('progress', progressHandler);
  ffmpeg.on('log', logHandler);

  try {
    onProgress?.(8, 'Reading input file into memory...');
    await ffmpeg.writeFile(inputName, await fetchFile(inputFile));

    const args = buildArgs(inputName, outputName);
    const exitCode = await ffmpeg.exec(args);
    if (exitCode !== 0) {
      throw new Error(
        lastErrorLog
          ? `FFmpeg failed (${exitCode}): ${lastErrorLog}`
          : `FFmpeg exited with code ${exitCode}.`,
      );
    }

    onProgress?.(97, 'Finalizing downloadable file...');
    const fileData = await ffmpeg.readFile(outputName);
    const rawBytes =
      fileData instanceof Uint8Array
        ? fileData
        : new TextEncoder().encode(fileData);
    const copy = new Uint8Array(rawBytes.byteLength);
    copy.set(rawBytes);

    onProgress?.(100, 'Done');
    return {
      blob: new Blob([copy.buffer], { type: outputMime }),
      fileName: outputFileName,
    };
  } finally {
    ffmpeg.off('progress', progressHandler);
    ffmpeg.off('log', logHandler);
    try {
      await ffmpeg.deleteFile(inputName);
    } catch {
      // Ignore cleanup errors
    }
    try {
      await ffmpeg.deleteFile(outputName);
    } catch {
      // Ignore cleanup errors
    }
  }
}
