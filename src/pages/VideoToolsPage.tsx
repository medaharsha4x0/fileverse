import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Film,
  Heart,
  Loader2,
  Lock,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { downloadBlob, FileDropzone, formatFileSize } from '../components/upload';
import { useApp } from '../context/AppContext';
import {
  convertVideoFile,
  formatSeconds,
  isFFmpegLoaded,
  type VideoOutputFormat,
  type VideoQualityPreset,
  type VideoResolution,
} from '../services/media';

const MAX_VIDEO_SIZE = 500 * 1024 * 1024; // 500 MB guard for browser memory

const OUTPUT_FORMATS: { id: VideoOutputFormat; label: string; hint: string }[] = [
  { id: 'mp4', label: 'MP4', hint: 'H.264 · Universal' },
  { id: 'webm', label: 'WebM', hint: 'VP8 · Web friendly' },
  { id: 'gif', label: 'GIF', hint: 'Looping animation' },
  { id: 'mp3', label: 'MP3', hint: 'Extract audio track' },
];

export function VideoToolsPage() {
  const location = useLocation();
  const { isFavorite, toggleFavorite } = useApp();
  const fav = isFavorite('video-to-mp3');

  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState<number>(0);

  const [format, setFormat] = useState<VideoOutputFormat>(() =>
    location.hash === '#video-to-mp3'
      ? 'mp3'
      : location.hash === '#video-to-gif'
        ? 'gif'
        : 'mp4',
  );
  const [quality, setQuality] = useState<VideoQualityPreset>('balanced');
  const [resolution, setResolution] = useState<VideoResolution>('original');
  const [mute, setMute] = useState(false);
  const [trimEnabled, setTrimEnabled] = useState(false);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);

  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [engineReady, setEngineReady] = useState(isFFmpegLoaded);
  const [error, setError] = useState<string | null>(null);

  const [result, setResult] = useState<{
    blob: Blob;
    fileName: string;
    mimeType: string;
    url: string;
  } | null>(null);

  const sourceUrlRef = useRef<string | null>(null);
  const resultUrlRef = useRef<string | null>(null);
  sourceUrlRef.current = sourceUrl;
  resultUrlRef.current = result?.url ?? null;

  useEffect(() => {
    return () => {
      if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
    };
  }, []);

  useEffect(() => {
    if (location.hash === '#video-to-mp3') setFormat('mp3');
    else if (location.hash === '#video-to-gif') setFormat('gif');
  }, [location.hash]);

  const loadFile = (file: File) => {
    if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
    if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
    const url = URL.createObjectURL(file);
    setSourceFile(file);
    setSourceUrl(url);
    setDuration(0);
    setTrimEnabled(false);
    setTrimStart(0);
    setTrimEnd(0);
    setResult(null);
    setError(null);
  };

  useEffect(() => {
    const routed = (location.state as { files?: File[] } | null)?.files?.[0];
    if (routed && (routed.type.startsWith('video/') || /\.(mp4|webm|mov|mkv|avi)$/i.test(routed.name))) {
      loadFile(routed);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  const handleConvert = async () => {
    if (!sourceFile) return;
    if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
    setResult(null);
    setError(null);
    setIsProcessing(true);
    setProgress(2);
    setStatusText(isFFmpegLoaded() ? 'Starting conversion...' : 'Loading video engine...');

    try {
      const output = await convertVideoFile(
        sourceFile,
        {
          format,
          quality,
          resolution,
          mute,
          trimStart: trimEnabled ? trimStart : undefined,
          trimEnd: trimEnabled && duration > 0 ? trimEnd : undefined,
          duration: duration > 0 ? duration : undefined,
        },
        (pct, msg) => {
          setProgress(pct);
          if (msg) setStatusText(msg);
          if (isFFmpegLoaded()) setEngineReady(true);
        },
      );

      setEngineReady(true);
      const url = URL.createObjectURL(output.blob);
      setResult({
        blob: output.blob,
        fileName: output.fileName,
        mimeType: output.mimeType,
        url,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Video conversion failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-3.5">
          <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            <Film className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-display text-3xl font-bold tracking-[-0.025em] text-zinc-950 sm:text-4xl dark:text-white">
              Video Converter
            </h1>
            <p className="mt-1 text-sm text-zinc-600 sm:text-[15px] dark:text-zinc-400">
              Convert MP4, WebM, MOV, MKV, and AVI, extract MP3 audio, create GIFs, trim, mute, and resize via FFmpeg.wasm.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
            <Lock className="h-3.5 w-3.5" />
            <span>{engineReady ? 'Video engine loaded locally' : 'Engine loads only on demand'}</span>
          </p>
          <button
            type="button"
            onClick={() => toggleFavorite('video-to-mp3')}
            aria-label={fav ? 'Remove Video Converter from favorites' : 'Save Video Converter to favorites'}
            aria-pressed={fav}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
              fav
                ? 'border-rose-200 bg-rose-50 text-rose-500 dark:border-rose-500/30 dark:bg-rose-500/15'
                : 'border-zinc-200 bg-white text-zinc-400 hover:text-zinc-700 dark:border-zinc-800 dark:bg-[#13161F] dark:hover:text-zinc-200'
            }`}
          >
            <Heart className={`h-4 w-4 ${fav ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      <div className="mt-8 space-y-6">
        {!sourceFile || !sourceUrl ? (
          <FileDropzone
            accept="video/*,.mp4,.webm,.mov,.mkv,.avi,.m4v"
            allowedMimeTypes={['video/*']}
            allowedExtensions={['mp4', 'webm', 'mov', 'mkv', 'avi', 'm4v']}
            maxFileSizeBytes={MAX_VIDEO_SIZE}
            multiple={false}
            title="Drop a video file to convert or trim"
            subtitle="Supports MP4, WebM, MOV, MKV, and AVI. FFmpeg.wasm downloads strictly when you start a conversion."
            formatsHint="MP4 · WebM · MOV · MKV · AVI · Max 500 MB"
            onFilesValidated={(accepted) => {
              if (accepted[0]) loadFile(accepted[0].file);
            }}
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Source preview */}
            <div className="space-y-4 lg:col-span-7">
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-200/80 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-[#13161F]">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {sourceFile.name}
                  </p>
                  <p className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                    {formatFileSize(sourceFile.size)}
                    {duration > 0 ? ` · ${formatSeconds(duration)}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
                    if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
                    setSourceFile(null);
                    setSourceUrl(null);
                    setResult(null);
                    setError(null);
                  }}
                  aria-label="Remove video"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-black subtle-card-shadow dark:border-zinc-800">
                <video
                  src={sourceUrl}
                  controls
                  preload="metadata"
                  onLoadedMetadata={(e) => {
                    const dur = e.currentTarget.duration;
                    if (Number.isFinite(dur) && dur > 0) {
                      setDuration(dur);
                      setTrimStart(0);
                      setTrimEnd(Number(dur.toFixed(1)));
                    }
                  }}
                  className="max-h-[400px] w-full object-contain"
                />
              </div>

              {/* Progress / Error / Result */}
              {isProcessing && (
                <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-[#13161F]">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="inline-flex items-center gap-2 font-medium text-zinc-900 dark:text-zinc-100">
                      <Loader2 className="h-4 w-4 animate-spin text-violet-600 dark:text-violet-400" />
                      <span>{statusText}</span>
                    </span>
                    <span className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                      {progress}%
                    </span>
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-violet-600 transition-all duration-150 dark:bg-violet-500"
                      style={{ width: `${progress}%` }}
                      role="progressbar"
                      aria-valuenow={progress}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    />
                  </div>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-2xl border border-rose-200/90 bg-rose-50/85 p-4 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p className="break-words leading-relaxed">{error}</p>
                </div>
              )}

              {result && !isProcessing && (
                <div className="space-y-4 rounded-2xl border border-emerald-200/90 bg-emerald-50/70 p-5 dark:border-emerald-500/30 dark:bg-emerald-500/10">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-3">
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                          {result.fileName}
                        </p>
                        <p className="font-mono text-xs tabular-nums text-zinc-600 dark:text-zinc-300">
                          {formatFileSize(result.blob.size)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => downloadBlob(result.blob, result.fileName)}
                      className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white hover:bg-violet-700 whitespace-nowrap"
                    >
                      <Download className="h-4 w-4" />
                      <span>Download</span>
                    </button>
                  </div>

                  {result.mimeType.startsWith('video/') && (
                    <video src={result.url} controls className="max-h-60 w-full rounded-xl bg-black" />
                  )}
                  {result.mimeType === 'image/gif' && (
                    <img src={result.url} alt={result.fileName} className="max-h-60 rounded-xl object-contain" />
                  )}
                  {result.mimeType.startsWith('audio/') && (
                    <audio src={result.url} controls className="w-full" />
                  )}
                </div>
              )}
            </div>

            {/* Settings */}
            <div className="lg:col-span-5">
              <div className="space-y-5 rounded-2xl border border-zinc-200/80 bg-white p-6 subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
                <div>
                  <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Output format
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {OUTPUT_FORMATS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setFormat(item.id)}
                        className={`rounded-xl border p-3 text-left transition-colors ${
                          format === item.id
                            ? 'border-violet-600 bg-violet-600 text-white'
                            : 'border-zinc-200 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800'
                        }`}
                      >
                        <p className="text-sm font-semibold">{item.label}</p>
                        <p
                          className={`mt-0.5 text-[11px] ${
                            format === item.id ? 'text-violet-100' : 'text-zinc-500 dark:text-zinc-400'
                          }`}
                        >
                          {item.hint}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Quality preset
                  </p>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {(['high', 'balanced', 'small'] as const).map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setQuality(preset)}
                        className={`rounded-xl border py-2 text-xs font-semibold capitalize transition-colors ${
                          quality === preset
                            ? 'border-violet-600 bg-violet-500/10 text-violet-700 dark:text-violet-300'
                            : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                {format !== 'mp3' && (
                  <div>
                    <label htmlFor="vid-res" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      Resolution
                    </label>
                    <select
                      id="vid-res"
                      value={resolution}
                      onChange={(e) => setResolution(e.target.value as VideoResolution)}
                      className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-violet-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                    >
                      <option value="original">Original resolution</option>
                      <option value="1080">1080p (Full HD)</option>
                      <option value="720">720p (HD)</option>
                      <option value="480">480p (SD)</option>
                      <option value="360">360p (Compact)</option>
                    </select>
                  </div>
                )}

                {(format === 'mp4' || format === 'webm') && (
                  <label className="flex items-center justify-between rounded-xl border border-zinc-200/80 px-3.5 py-2.5 text-sm dark:border-zinc-800">
                    <span className="inline-flex items-center gap-2 font-medium text-zinc-800 dark:text-zinc-200">
                      {mute ? (
                        <VolumeX className="h-4 w-4 text-zinc-500" />
                      ) : (
                        <Volume2 className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                      )}
                      <span>Mute audio track</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={mute}
                      onChange={(e) => setMute(e.target.checked)}
                      className="h-4 w-4 accent-violet-600"
                    />
                  </label>
                )}

                {/* Trim */}
                <div className="space-y-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
                  <label className="flex items-center justify-between text-sm font-medium text-zinc-800 dark:text-zinc-200">
                    <span>Trim clip</span>
                    <input
                      type="checkbox"
                      checked={trimEnabled}
                      onChange={(e) => setTrimEnabled(e.target.checked)}
                      className="h-4 w-4 accent-violet-600"
                    />
                  </label>
                  {trimEnabled && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="vid-start" className="block text-[11px] font-medium text-zinc-500">
                          Start (seconds)
                        </label>
                        <input
                          id="vid-start"
                          type="number"
                          min={0}
                          max={Math.max(0, trimEnd - 0.5)}
                          step={0.5}
                          value={trimStart}
                          onChange={(e) => setTrimStart(Math.max(0, Number(e.target.value) || 0))}
                          className="mt-1 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 font-mono text-sm tabular-nums text-zinc-900 focus:border-violet-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                        />
                      </div>
                      <div>
                        <label htmlFor="vid-end" className="block text-[11px] font-medium text-zinc-500">
                          End (seconds)
                        </label>
                        <input
                          id="vid-end"
                          type="number"
                          min={trimStart + 0.5}
                          max={duration > 0 ? duration : undefined}
                          step={0.5}
                          value={trimEnd}
                          onChange={(e) =>
                            setTrimEnd(Math.max(trimStart + 0.5, Number(e.target.value) || 1))
                          }
                          className="mt-1 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 font-mono text-sm tabular-nums text-zinc-900 focus:border-violet-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => void handleConvert()}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-violet-700 disabled:opacity-50"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>{statusText || 'Converting...'}</span>
                    </>
                  ) : (
                    <span>
                      {format === 'mp3'
                        ? 'Extract MP3 Audio'
                        : `Convert to ${format.toUpperCase()}`}
                    </span>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
