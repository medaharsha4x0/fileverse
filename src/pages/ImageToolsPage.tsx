import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Archive,
  Crop,
  Download,
  Film,
  FlipHorizontal2,
  FlipVertical2,
  Heart,
  Image as ImageIcon,
  Layers,
  Link2,
  Link2Off,
  Loader2,
  Lock,
  RotateCcw,
  RotateCw,
  Sliders,
  Sparkles,
  Stamp,
  X,
} from 'lucide-react';
import { BeforeAfterSlider } from '../components/image/BeforeAfterSlider';
import {
  BatchDownloadBar,
  downloadBlob,
  FileDropzone,
  FileQueue,
  formatFileSize,
  getFileKey,
  revokeThumbnailIfObjectUrl,
  type QueuedFileItem,
} from '../components/upload';
import { useApp } from '../context/AppContext';
import {
  canvasToBlob,
  DEFAULT_IMAGE_OPTIONS,
  extractGifFrames,
  generateFaviconBundle,
  getOutputExtension,
  loadImageElement,
  processImageFile,
  renderImageToCanvas,
  stripExtension,
  type ExtractedGifFrame,
  type FaviconBundleAsset,
  type ImageOutputFormat,
  type ImageProcessOptions,
  type WatermarkPosition,
} from '../services/image';

type ImageTabId = 'editor' | 'batch' | 'gif' | 'favicon';

const MAX_IMAGE_SIZE = 80 * 1024 * 1024;

function resolveTabFromHash(hash: string): ImageTabId {
  const clean = hash.replace(/^#/, '').toLowerCase();
  if (clean === 'batch' || clean === 'batch-convert') return 'batch';
  if (clean === 'gif' || clean === 'gif-frames') return 'gif';
  if (clean === 'favicon' || clean === 'ico') return 'favicon';
  return 'editor';
}

const FORMAT_OPTIONS: { value: ImageOutputFormat; label: string; supportsQuality: boolean }[] = [
  { value: 'webp', label: 'WebP', supportsQuality: true },
  { value: 'jpeg', label: 'JPG', supportsQuality: true },
  { value: 'png', label: 'PNG', supportsQuality: false },
  { value: 'bmp', label: 'BMP', supportsQuality: false },
];

export function ImageToolsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isFavorite, toggleFavorite } = useApp();
  const [activeTab, setActiveTab] = useState<ImageTabId>(() => resolveTabFromHash(location.hash));

  const routedFiles = (location.state as { files?: File[] } | null)?.files;

  useEffect(() => {
    if (location.hash) {
      setActiveTab(resolveTabFromHash(location.hash));
    }
  }, [location.hash]);

  const selectTab = (tab: ImageTabId) => {
    setActiveTab(tab);
    navigate(`/image#${tab}`, { replace: true });
  };

  const fav = isFavorite('image-compressor');

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-3.5">
          <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400">
            <ImageIcon className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-display text-3xl font-bold tracking-[-0.025em] text-zinc-950 sm:text-4xl dark:text-white">
              Image Converter &amp; Editor
            </h1>
            <p className="mt-1 text-sm text-zinc-600 sm:text-[15px] dark:text-zinc-400">
              Convert JPG, PNG, WebP, BMP, SVG, and GIF, adjust quality, edit, watermark, or batch export locally.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
            <Lock className="h-3.5 w-3.5" />
            <span>Processed locally via Canvas</span>
          </p>
          <button
            type="button"
            onClick={() => toggleFavorite('image-compressor')}
            aria-label={fav ? 'Remove Image Tools from favorites' : 'Save Image Tools to favorites'}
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

      {/* Tabs */}
      <div className="mt-8 flex flex-wrap items-center gap-1.5 rounded-2xl bg-zinc-200/55 p-1.5 dark:bg-zinc-900">
        {[
          { id: 'editor' as const, label: 'Convert & Edit', icon: Sliders },
          { id: 'batch' as const, label: 'Batch Convert', icon: Layers },
          { id: 'gif' as const, label: 'GIF to PNG Frames', icon: Film },
          { id: 'favicon' as const, label: 'ICO / Favicon Generator', icon: Sparkles },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => selectTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                active
                  ? 'bg-white text-zinc-950 shadow-sm dark:bg-zinc-800 dark:text-white'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-7">
        {activeTab === 'editor' && <SingleImageEditor initialFile={routedFiles?.[0]} />}
        {activeTab === 'batch' && <BatchImageConverter />}
        {activeTab === 'gif' && <GifFrameExtractor />}
        {activeTab === 'favicon' && <FaviconGenerator />}
      </div>
    </div>
  );
}

/* ==================== 1. SINGLE IMAGE CONVERTER & EDITOR ==================== */
function SingleImageEditor({ initialFile }: { initialFile?: File }) {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourceImg, setSourceImg] = useState<HTMLImageElement | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [naturalDims, setNaturalDims] = useState<{ width: number; height: number } | null>(null);

  const [options, setOptions] = useState<ImageProcessOptions>(DEFAULT_IMAGE_OPTIONS);
  const [processedUrl, setProcessedUrl] = useState<string | null>(null);
  const [processedBlob, setProcessedBlob] = useState<Blob | null>(null);
  const [processedDims, setProcessedDims] = useState<{ width: number; height: number } | null>(null);
  const [isEncoding, setIsEncoding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [controlSection, setControlSection] = useState<'format' | 'transform' | 'adjust' | 'watermark'>('format');

  const sourceUrlRef = useRef<string | null>(null);
  const processedUrlRef = useRef<string | null>(null);
  sourceUrlRef.current = sourceUrl;
  processedUrlRef.current = processedUrl;

  useEffect(() => {
    return () => {
      if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
      if (processedUrlRef.current) URL.revokeObjectURL(processedUrlRef.current);
    };
  }, []);

  const loadSource = useCallback(async (file: File) => {
    setError(null);
    try {
      const loaded = await loadImageElement(file);
      if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
      setSourceFile(file);
      setSourceImg(loaded.img);
      setSourceUrl(loaded.objectUrl);
      setNaturalDims({ width: loaded.width, height: loaded.height });
      setOptions({
        ...DEFAULT_IMAGE_OPTIONS,
        targetWidth: loaded.width,
        targetHeight: loaded.height,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to decode image file.');
    }
  }, []);

  useEffect(() => {
    if (initialFile && (initialFile.type.startsWith('image/') || /\.(jpg|jpeg|png|webp|bmp|svg|gif)$/i.test(initialFile.name))) {
      void loadSource(initialFile);
    }
  }, [initialFile, loadSource]);

  // Debounced live Canvas re-encoding for real-time Before/After preview + exact size delta
  useEffect(() => {
    if (!sourceImg) return;
    let cancelled = false;
    setIsEncoding(true);

    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const canvas = renderImageToCanvas(sourceImg, options);
          const blob = await canvasToBlob(canvas, options.format, options.quality);
          if (cancelled) return;
          const nextUrl = URL.createObjectURL(blob);
          setProcessedUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return nextUrl;
          });
          setProcessedBlob(blob);
          setProcessedDims({ width: canvas.width, height: canvas.height });
          setError(null);
        } catch (err) {
          if (!cancelled) {
            setError(err instanceof Error ? err.message : 'Failed to encode image.');
          }
        } finally {
          if (!cancelled) setIsEncoding(false);
        }
      })();
    }, 120);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [sourceImg, options]);

  const sizeDeltaPct = useMemo(() => {
    if (!sourceFile || !processedBlob || sourceFile.size === 0) return null;
    return Math.round(((sourceFile.size - processedBlob.size) / sourceFile.size) * 100);
  }, [sourceFile, processedBlob]);

  const updateWidth = (raw: string) => {
    const num = Math.max(1, Number(raw) || 0);
    setOptions((prev) => {
      if (prev.lockAspectRatio && naturalDims) {
        const ratio = naturalDims.height / Math.max(naturalDims.width, 1);
        return {
          ...prev,
          resizeEnabled: true,
          targetWidth: num,
          targetHeight: Math.max(1, Math.round(num * ratio)),
        };
      }
      return { ...prev, resizeEnabled: true, targetWidth: num };
    });
  };

  const updateHeight = (raw: string) => {
    const num = Math.max(1, Number(raw) || 0);
    setOptions((prev) => {
      if (prev.lockAspectRatio && naturalDims) {
        const ratio = naturalDims.width / Math.max(naturalDims.height, 1);
        return {
          ...prev,
          resizeEnabled: true,
          targetHeight: num,
          targetWidth: Math.max(1, Math.round(num * ratio)),
        };
      }
      return { ...prev, resizeEnabled: true, targetHeight: num };
    });
  };

  const applyCropPreset = (preset: 'full' | 'square' | '16:9' | '4:3') => {
    if (!naturalDims) return;
    if (preset === 'full') {
      setOptions((prev) => ({
        ...prev,
        crop: { enabled: false, xPct: 0, yPct: 0, widthPct: 100, heightPct: 100 },
      }));
      return;
    }
    const targetRatio = preset === 'square' ? 1 : preset === '16:9' ? 16 / 9 : 4 / 3;
    const natRatio = naturalDims.width / Math.max(naturalDims.height, 1);
    let widthPct = 100;
    let heightPct = 100;
    if (natRatio > targetRatio) {
      widthPct = Math.max(10, Math.round((targetRatio / natRatio) * 100));
    } else {
      heightPct = Math.max(10, Math.round((natRatio / targetRatio) * 100));
    }
    setOptions((prev) => ({
      ...prev,
      crop: {
        enabled: true,
        xPct: Math.round((100 - widthPct) / 2),
        yPct: Math.round((100 - heightPct) / 2),
        widthPct,
        heightPct,
      },
    }));
  };

  const handleDownload = () => {
    if (!processedBlob || !sourceFile) return;
    const ext = getOutputExtension(options.format);
    downloadBlob(processedBlob, `${stripExtension(sourceFile.name)}.${ext}`);
  };

  const resetAll = () => {
    if (!naturalDims) return;
    setOptions({
      ...DEFAULT_IMAGE_OPTIONS,
      targetWidth: naturalDims.width,
      targetHeight: naturalDims.height,
    });
  };

  if (!sourceFile || !sourceUrl) {
    return (
      <div className="space-y-4">
        <FileDropzone
          accept="image/*,.svg,.bmp,.webp,.jpg,.jpeg,.png,.gif"
          allowedMimeTypes={['image/*']}
          allowedExtensions={['jpg', 'jpeg', 'png', 'webp', 'bmp', 'svg', 'gif']}
          maxFileSizeBytes={MAX_IMAGE_SIZE}
          multiple={false}
          title="Drop an image to convert & edit"
          subtitle="Supports JPG, PNG, WebP, BMP, SVG, and GIF. Live before/after comparison and exact file size savings."
          onFilesValidated={(accepted) => {
            if (accepted[0]) void loadSource(accepted[0].file);
          }}
        />
        {error && (
          <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Live Comparison Preview */}
      <div className="space-y-4 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200/80 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-[#13161F]">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {sourceFile.name}
            </p>
            <p className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
              {naturalDims ? `${naturalDims.width}×${naturalDims.height} px · ` : ''}
              {formatFileSize(sourceFile.size)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={resetAll}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 px-2.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
                if (processedUrlRef.current) URL.revokeObjectURL(processedUrlRef.current);
                setSourceFile(null);
                setSourceImg(null);
                setSourceUrl(null);
                setProcessedUrl(null);
                setProcessedBlob(null);
              }}
              aria-label="Close image"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {processedUrl ? (
          <BeforeAfterSlider
            beforeUrl={sourceUrl}
            afterUrl={processedUrl}
            beforeLabel={`Original (${formatFileSize(sourceFile.size)})`}
            afterLabel={`${options.format.toUpperCase()} (${processedBlob ? formatFileSize(processedBlob.size) : '...'})`}
            alt={sourceFile.name}
          />
        ) : (
          <div className="flex h-[320px] items-center justify-center rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#13161F]">
            <Loader2 className="h-6 w-6 animate-spin text-violet-600" />
          </div>
        )}

        {/* Real-time size readout */}
        <div className="grid grid-cols-3 gap-3 rounded-2xl border border-zinc-200/80 bg-white p-4 subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
          <div>
            <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Original</p>
            <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
              {formatFileSize(sourceFile.size)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              Output {processedDims ? `(${processedDims.width}×${processedDims.height})` : ''}
            </p>
            <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
              {isEncoding ? 'Encoding...' : processedBlob ? formatFileSize(processedBlob.size) : '—'}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Size change</p>
            <p
              className={`mt-0.5 font-mono text-sm font-semibold tabular-nums ${
                sizeDeltaPct === null
                  ? 'text-zinc-500'
                  : sizeDeltaPct >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {sizeDeltaPct === null
                ? '—'
                : sizeDeltaPct >= 0
                  ? `-${sizeDeltaPct}% saved`
                  : `+${Math.abs(sizeDeltaPct)}% larger`}
            </p>
          </div>
        </div>

        {error && (
          <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}
      </div>

      {/* Right: Controls Panel */}
      <div className="space-y-4 lg:col-span-5">
        <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
          {/* Section tabs */}
          <div className="grid grid-cols-4 border-b border-zinc-200/70 p-1.5 dark:border-zinc-800">
            {[
              { id: 'format' as const, label: 'Format' },
              { id: 'transform' as const, label: 'Edit' },
              { id: 'adjust' as const, label: 'Adjust' },
              { id: 'watermark' as const, label: 'Stamp' },
            ].map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => setControlSection(sec.id)}
                className={`rounded-xl py-2 text-xs font-semibold transition-colors ${
                  controlSection === sec.id
                    ? 'bg-violet-600 text-white'
                    : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800'
                }`}
              >
                {sec.label}
              </button>
            ))}
          </div>

          <div className="p-5">
            {controlSection === 'format' && (
              <div className="space-y-5">
                <div>
                  <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Output format
                  </p>
                  <div className="mt-2 grid grid-cols-4 gap-2">
                    {FORMAT_OPTIONS.map((fmt) => (
                      <button
                        key={fmt.value}
                        type="button"
                        onClick={() => setOptions((prev) => ({ ...prev, format: fmt.value }))}
                        className={`rounded-xl border py-2.5 text-xs font-semibold transition-colors ${
                          options.format === fmt.value
                            ? 'border-violet-600 bg-violet-600 text-white'
                            : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800'
                        }`}
                      >
                        {fmt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {(options.format === 'jpeg' || options.format === 'webp') ? (
                  <div>
                    <label
                      htmlFor="img-quality"
                      className="flex justify-between text-xs font-medium text-zinc-700 dark:text-zinc-300"
                    >
                      <span>Compression quality</span>
                      <span className="font-mono tabular-nums">
                        {Math.round(options.quality * 100)}%
                      </span>
                    </label>
                    <input
                      id="img-quality"
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={options.quality}
                      onChange={(e) =>
                        setOptions((prev) => ({ ...prev, quality: Number(e.target.value) }))
                      }
                      className="mt-2 w-full accent-violet-600"
                    />
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {options.format.toUpperCase()} is lossless — switch to WebP or JPG for adjustable lossy compression.
                  </p>
                )}
              </div>
            )}

            {controlSection === 'transform' && (
              <div className="space-y-5">
                {/* Resize */}
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      Resize (px)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setOptions((prev) => ({ ...prev, lockAspectRatio: !prev.lockAspectRatio }))
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-violet-600 dark:text-violet-400"
                    >
                      {options.lockAspectRatio ? (
                        <>
                          <Link2 className="h-3.5 w-3.5" />
                          <span>Aspect locked</span>
                        </>
                      ) : (
                        <>
                          <Link2Off className="h-3.5 w-3.5" />
                          <span>Unlocked</span>
                        </>
                      )}
                    </button>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2.5">
                    <input
                      type="number"
                      min={1}
                      aria-label="Width in pixels"
                      value={options.targetWidth ?? ''}
                      onChange={(e) => updateWidth(e.target.value)}
                      placeholder="Width"
                      className="h-10 rounded-xl border border-zinc-200 bg-zinc-50 px-3 font-mono text-sm tabular-nums text-zinc-900 focus:border-violet-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                    <input
                      type="number"
                      min={1}
                      aria-label="Height in pixels"
                      value={options.targetHeight ?? ''}
                      onChange={(e) => updateHeight(e.target.value)}
                      placeholder="Height"
                      className="h-10 rounded-xl border border-zinc-200 bg-zinc-50 px-3 font-mono text-sm tabular-nums text-zinc-900 focus:border-violet-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                    />
                  </div>
                </div>

                {/* Rotate & Flip */}
                <div>
                  <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Rotate &amp; Flip
                  </p>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setOptions((prev) => ({
                          ...prev,
                          rotation: (((prev.rotation + 90) % 360) as 0 | 90 | 180 | 270),
                        }))
                      }
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                      <span>{options.rotation}°</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setOptions((prev) => ({ ...prev, flipHorizontal: !prev.flipHorizontal }))
                      }
                      aria-pressed={options.flipHorizontal}
                      className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border text-xs font-medium transition-colors ${
                        options.flipHorizontal
                          ? 'border-violet-600 bg-violet-500/10 text-violet-700 dark:text-violet-300'
                          : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800'
                      }`}
                    >
                      <FlipHorizontal2 className="h-3.5 w-3.5" />
                      <span>Flip H</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setOptions((prev) => ({ ...prev, flipVertical: !prev.flipVertical }))
                      }
                      aria-pressed={options.flipVertical}
                      className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border text-xs font-medium transition-colors ${
                        options.flipVertical
                          ? 'border-violet-600 bg-violet-500/10 text-violet-700 dark:text-violet-300'
                          : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800'
                      }`}
                    >
                      <FlipVertical2 className="h-3.5 w-3.5" />
                      <span>Flip V</span>
                    </button>
                  </div>
                </div>

                {/* Crop */}
                <div className="space-y-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
                  <div className="flex items-center gap-2 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    <Crop className="h-3.5 w-3.5" />
                    <span>Crop presets</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {(['full', 'square', '4:3', '16:9'] as const).map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => applyCropPreset(preset)}
                        className="rounded-lg border border-zinc-200 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                      >
                        {preset === 'full' ? 'Full' : preset === 'square' ? '1:1' : preset}
                      </button>
                    ))}
                  </div>
                  {options.crop.enabled && (
                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <div>
                        <label className="flex justify-between text-[11px] text-zinc-500">
                          <span>Width</span>
                          <span className="font-mono tabular-nums">{options.crop.widthPct}%</span>
                        </label>
                        <input
                          type="range"
                          min={10}
                          max={100}
                          value={options.crop.widthPct}
                          onChange={(e) => {
                            const w = Number(e.target.value);
                            setOptions((prev) => ({
                              ...prev,
                              crop: {
                                ...prev.crop,
                                widthPct: w,
                                xPct: Math.min(prev.crop.xPct, 100 - w),
                              },
                            }));
                          }}
                          className="mt-1 w-full accent-violet-600"
                        />
                      </div>
                      <div>
                        <label className="flex justify-between text-[11px] text-zinc-500">
                          <span>Height</span>
                          <span className="font-mono tabular-nums">{options.crop.heightPct}%</span>
                        </label>
                        <input
                          type="range"
                          min={10}
                          max={100}
                          value={options.crop.heightPct}
                          onChange={(e) => {
                            const h = Number(e.target.value);
                            setOptions((prev) => ({
                              ...prev,
                              crop: {
                                ...prev.crop,
                                heightPct: h,
                                yPct: Math.min(prev.crop.yPct, 100 - h),
                              },
                            }));
                          }}
                          className="mt-1 w-full accent-violet-600"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {controlSection === 'adjust' && (
              <div className="space-y-4">
                {[
                  { key: 'brightness' as const, label: 'Brightness', min: 50, max: 150, unit: '%' },
                  { key: 'contrast' as const, label: 'Contrast', min: 50, max: 150, unit: '%' },
                  { key: 'saturation' as const, label: 'Saturation', min: 0, max: 200, unit: '%' },
                  { key: 'grayscale' as const, label: 'Grayscale', min: 0, max: 100, unit: '%' },
                  { key: 'blur' as const, label: 'Blur', min: 0, max: 16, unit: 'px' },
                ].map((ctrl) => (
                  <div key={ctrl.key}>
                    <div className="flex justify-between text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      <span>{ctrl.label}</span>
                      <span className="font-mono tabular-nums">
                        {options.filters[ctrl.key]}
                        {ctrl.unit}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={ctrl.min}
                      max={ctrl.max}
                      value={options.filters[ctrl.key]}
                      onChange={(e) =>
                        setOptions((prev) => ({
                          ...prev,
                          filters: { ...prev.filters, [ctrl.key]: Number(e.target.value) },
                        }))
                      }
                      className="mt-1.5 w-full accent-violet-600"
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setOptions((prev) => ({
                      ...prev,
                      filters: { ...DEFAULT_IMAGE_OPTIONS.filters },
                    }))
                  }
                  className="text-xs font-medium text-violet-600 hover:text-violet-700 dark:text-violet-400"
                >
                  Reset adjustments
                </button>
              </div>
            )}

            {controlSection === 'watermark' && (
              <div className="space-y-4">
                <label className="flex items-center justify-between text-sm font-medium text-zinc-800 dark:text-zinc-200">
                  <span className="inline-flex items-center gap-2">
                    <Stamp className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                    <span>Enable text watermark</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={options.watermark.enabled}
                    onChange={(e) =>
                      setOptions((prev) => ({
                        ...prev,
                        watermark: { ...prev.watermark, enabled: e.target.checked },
                      }))
                    }
                    className="h-4 w-4 accent-violet-600"
                  />
                </label>

                <div className="space-y-3">
                  <input
                    type="text"
                    value={options.watermark.text}
                    onChange={(e) =>
                      setOptions((prev) => ({
                        ...prev,
                        watermark: { ...prev.watermark, text: e.target.value, enabled: true },
                      }))
                    }
                    placeholder="Watermark text"
                    className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-violet-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                  />

                  <select
                    aria-label="Watermark position"
                    value={options.watermark.position}
                    onChange={(e) =>
                      setOptions((prev) => ({
                        ...prev,
                        watermark: {
                          ...prev.watermark,
                          position: e.target.value as WatermarkPosition,
                        },
                      }))
                    }
                    className="h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-violet-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                  >
                    <option value="bottom-right">Bottom right</option>
                    <option value="bottom-left">Bottom left</option>
                    <option value="top-right">Top right</option>
                    <option value="top-left">Top left</option>
                    <option value="center">Center</option>
                  </select>

                  <div>
                    <div className="flex justify-between text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      <span>Font size</span>
                      <span className="font-mono tabular-nums">{options.watermark.fontSize}px</span>
                    </div>
                    <input
                      type="range"
                      min={12}
                      max={140}
                      value={options.watermark.fontSize}
                      onChange={(e) =>
                        setOptions((prev) => ({
                          ...prev,
                          watermark: { ...prev.watermark, fontSize: Number(e.target.value) },
                        }))
                      }
                      className="mt-1.5 w-full accent-violet-600"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      <span>Opacity</span>
                      <span className="font-mono tabular-nums">
                        {Math.round(options.watermark.opacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={options.watermark.opacity}
                      onChange={(e) =>
                        setOptions((prev) => ({
                          ...prev,
                          watermark: { ...prev.watermark, opacity: Number(e.target.value) },
                        }))
                      }
                      className="mt-1.5 w-full accent-violet-600"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label="Watermark color"
                      value={options.watermark.colorHex}
                      onChange={(e) =>
                        setOptions((prev) => ({
                          ...prev,
                          watermark: { ...prev.watermark, colorHex: e.target.value },
                        }))
                      }
                      className="h-9 w-12 cursor-pointer rounded-lg border border-zinc-200 bg-transparent p-0.5 dark:border-zinc-700"
                    />
                    <span className="font-mono text-xs uppercase text-zinc-500 dark:text-zinc-400">
                      {options.watermark.colorHex}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-zinc-200/70 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-900/40">
            <button
              type="button"
              disabled={!processedBlob || isEncoding}
              onClick={handleDownload}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-violet-700 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              <span>Download {options.format.toUpperCase()}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================== 2. BATCH IMAGE CONVERTER ==================== */
function BatchImageConverter() {
  const [queue, setQueue] = useState<QueuedFileItem[]>([]);
  const [format, setFormat] = useState<ImageOutputFormat>('webp');
  const [quality, setQuality] = useState(0.82);
  const [maxWidth, setMaxWidth] = useState<string>('');
  const [isRunning, setIsRunning] = useState(false);

  const queueRef = useRef(queue);
  queueRef.current = queue;

  useEffect(() => {
    return () => {
      queueRef.current.forEach((item) => revokeThumbnailIfObjectUrl(item.thumbnailUrl));
    };
  }, []);

  const updateItem = (id: string, patch: Partial<QueuedFileItem>) => {
    setQueue((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const runBatch = async (subset?: QueuedFileItem[]) => {
    const targets = subset ?? queueRef.current;
    if (targets.length === 0) return;
    setIsRunning(true);
    const widthVal = maxWidth.trim() ? Math.max(16, Number(maxWidth)) : undefined;

    for (const item of targets) {
      updateItem(item.id, { status: 'processing', progress: 35, errorMessage: undefined });
      try {
        const result = await processImageFile(item.file, {
          ...DEFAULT_IMAGE_OPTIONS,
          format,
          quality,
          resizeEnabled: Boolean(widthVal),
          targetWidth: widthVal,
          lockAspectRatio: true,
        });
        updateItem(item.id, {
          status: 'done',
          progress: 100,
          outputBlob: result.blob,
          outputFileName: result.fileName,
          outputSize: result.outputSize,
        });
      } catch (err) {
        updateItem(item.id, {
          status: 'error',
          progress: 0,
          errorMessage: err instanceof Error ? err.message : 'Conversion failed.',
        });
      }
    }
    setIsRunning(false);
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="batch-fmt" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Output format
            </label>
            <select
              id="batch-fmt"
              value={format}
              onChange={(e) => setFormat(e.target.value as ImageOutputFormat)}
              className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-violet-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            >
              <option value="webp">WebP</option>
              <option value="jpeg">JPG</option>
              <option value="png">PNG</option>
              <option value="bmp">BMP</option>
            </select>
          </div>
          <div>
            <label htmlFor="batch-q" className="flex justify-between text-xs font-medium text-zinc-700 dark:text-zinc-300">
              <span>Quality</span>
              <span className="font-mono tabular-nums">{Math.round(quality * 100)}%</span>
            </label>
            <input
              id="batch-q"
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="mt-3 w-full accent-violet-600"
            />
          </div>
          <div>
            <label htmlFor="batch-w" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Resize width (optional, px)
            </label>
            <input
              id="batch-w"
              type="number"
              min={16}
              value={maxWidth}
              onChange={(e) => setMaxWidth(e.target.value)}
              placeholder="Keep original width"
              className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 font-mono text-sm tabular-nums text-zinc-900 focus:border-violet-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </div>
        </div>
      </div>

      <FileDropzone
        accept="image/*,.svg,.bmp,.webp,.jpg,.jpeg,.png"
        allowedMimeTypes={['image/*']}
        allowedExtensions={['jpg', 'jpeg', 'png', 'webp', 'bmp', 'svg']}
        maxFileSizeBytes={MAX_IMAGE_SIZE}
        existingFileKeys={new Set(queue.map((q) => getFileKey(q.file)))}
        title="Drop multiple images to batch convert"
        subtitle="Apply the same format, compression quality, and width to every image, then download as one ZIP."
        onFilesValidated={(accepted) => {
          setQueue((prev) => [...prev, ...accepted]);
        }}
        compact={queue.length > 0}
      />

      {queue.length > 0 && (
        <>
          <div className="flex justify-end">
            <button
              type="button"
              disabled={isRunning}
              onClick={() => void runBatch()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-violet-700 disabled:opacity-50"
            >
              {isRunning && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isRunning ? 'Converting...' : `Convert ${queue.length} Images`}</span>
            </button>
          </div>

          <FileQueue
            items={queue}
            onRemove={(id) =>
              setQueue((prev) => {
                const t = prev.find((i) => i.id === id);
                if (t) revokeThumbnailIfObjectUrl(t.thumbnailUrl);
                return prev.filter((i) => i.id !== id);
              })
            }
            onRetry={(id) => {
              const target = queueRef.current.find((i) => i.id === id);
              if (target) void runBatch([target]);
            }}
            onClearAll={() => {
              queueRef.current.forEach((i) => revokeThumbnailIfObjectUrl(i.thumbnailUrl));
              setQueue([]);
            }}
          />

          <BatchDownloadBar items={queue} zipFileName={`fileverse-images-${format}.zip`} />
        </>
      )}
    </div>
  );
}

/* ==================== 3. GIF TO PNG FRAMES ==================== */
function GifFrameExtractor() {
  const [frames, setFrames] = useState<ExtractedGifFrame[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [modeNote, setModeNote] = useState<string | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [sourceName, setSourceName] = useState('');

  useEffect(() => {
    return () => {
      previewUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previewUrls]);

  const handleGif = async (file: File) => {
    previewUrls.forEach((url) => URL.revokeObjectURL(url));
    setPreviewUrls([]);
    setFrames([]);
    setError(null);
    setSourceName(file.name);
    setIsExtracting(true);
    setProgress(0);
    try {
      const res = await extractGifFrames(file, (pct) => setProgress(pct));
      setFrames(res.frames);
      setPreviewUrls(res.frames.map((f) => URL.createObjectURL(f.blob)));
      setModeNote(
        res.mode === 'multi-frame'
          ? `Extracted ${res.frames.length} animation frames using native ImageDecoder.`
          : 'Extracted the first frame as PNG (your browser decoded 1 frame or does not expose multi-frame GIF ImageDecoder).',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to extract GIF frames.');
    } finally {
      setIsExtracting(false);
    }
  };

  const downloadAllFrames = async () => {
    const { default: JSZip } = await import('jszip');
    const zip = new JSZip();
    frames.forEach((frame) => zip.file(frame.fileName, frame.blob));
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(zipBlob, `${stripExtension(sourceName)}-frames.zip`);
  };

  return (
    <div className="space-y-5">
      <FileDropzone
        accept=".gif,image/gif"
        allowedFormats={['gif']}
        maxFileSizeBytes={MAX_IMAGE_SIZE}
        multiple={false}
        title="Drop a GIF to extract PNG frames"
        subtitle="Uses native WebCodecs ImageDecoder for multi-frame extraction (with Canvas fallback on unsupported browsers)."
        onFilesValidated={(accepted) => {
          if (accepted[0]) void handleGif(accepted[0].file);
        }}
        compact={frames.length > 0}
      />

      {isExtracting && (
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-[#13161F]">
          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 tabular-nums">
            Extracting frames... {progress}%
          </p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            <div className="h-full rounded-full bg-violet-600 transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}

      {frames.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200/80 bg-white px-5 py-4 dark:border-zinc-800 dark:bg-[#13161F]">
            <div>
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                {frames.length} PNG {frames.length === 1 ? 'frame' : 'frames'} extracted
              </p>
              {modeNote && (
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{modeNote}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => void downloadAllFrames()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white hover:bg-violet-700 whitespace-nowrap"
            >
              <Archive className="h-4 w-4" />
              <span>Download Frames ZIP</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
            {frames.map((frame, i) => (
              <button
                key={frame.fileName}
                type="button"
                onClick={() => downloadBlob(frame.blob, frame.fileName)}
                className="group overflow-hidden rounded-xl border border-zinc-200/80 bg-white p-2 text-left transition-colors hover:border-violet-400 dark:border-zinc-800 dark:bg-[#13161F]"
              >
                <div className="flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-900">
                  {previewUrls[i] && (
                    <img src={previewUrls[i]} alt={frame.fileName} className="max-h-full max-w-full object-contain" />
                  )}
                </div>
                <p className="mt-1.5 font-mono text-[11px] tabular-nums text-zinc-600 dark:text-zinc-400">
                  #{frame.index} · {formatFileSize(frame.blob.size)}
                </p>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* ==================== 4. ICO / FAVICON GENERATOR ==================== */
function FaviconGenerator() {
  const [assets, setAssets] = useState<FaviconBundleAsset[]>([]);
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      Object.values(previewUrls).forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previewUrls]);

  const handleImage = async (file: File) => {
    Object.values(previewUrls).forEach((url) => URL.revokeObjectURL(url));
    setPreviewUrls({});
    setAssets([]);
    setError(null);
    setIsGenerating(true);

    try {
      const { img, objectUrl } = await loadImageElement(file);
      try {
        const bundle = await generateFaviconBundle(img, [16, 32, 48, 180]);
        const urls: Record<string, string> = {};
        bundle.forEach((asset) => {
          urls[asset.fileName] = URL.createObjectURL(asset.blob);
        });
        setAssets(bundle);
        setPreviewUrls(urls);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate favicons.');
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadZip = async () => {
    const { default: JSZip } = await import('jszip');
    const zip = new JSZip();
    assets.forEach((asset) => zip.file(asset.fileName, asset.blob));
    const blob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(blob, 'fileverse-favicons.zip');
  };

  return (
    <div className="space-y-5">
      <FileDropzone
        accept="image/*,.svg,.png,.jpg,.jpeg,.webp"
        allowedMimeTypes={['image/*']}
        allowedExtensions={['png', 'jpg', 'jpeg', 'webp', 'svg', 'bmp']}
        maxFileSizeBytes={MAX_IMAGE_SIZE}
        multiple={false}
        title="Drop a logo or square image to generate favicons"
        subtitle="Produces a real multi-size favicon.ico (16, 32, 48) plus PNG assets at 16×16, 32×32, 48×48, and 180×180."
        onFilesValidated={(accepted) => {
          if (accepted[0]) void handleImage(accepted[0].file);
        }}
        compact={assets.length > 0}
      />

      {isGenerating && (
        <div className="flex items-center gap-2 rounded-2xl border border-zinc-200 bg-white p-5 text-sm dark:border-zinc-800 dark:bg-[#13161F]">
          <Loader2 className="h-4 w-4 animate-spin text-violet-600" />
          <span>Generating ICO and PNG favicon pack...</span>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}

      {assets.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200/80 bg-white px-5 py-4 dark:border-zinc-800 dark:bg-[#13161F]">
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Favicon pack ready ({assets.length} files)
            </p>
            <button
              type="button"
              onClick={() => void downloadZip()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white hover:bg-violet-700 whitespace-nowrap"
            >
              <Archive className="h-4 w-4" />
              <span>Download Favicon Pack (.zip)</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {assets.map((asset) => (
              <div
                key={asset.fileName}
                className="flex flex-col items-center rounded-2xl border border-zinc-200/80 bg-white p-5 text-center subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]"
              >
                <div className="flex h-20 w-20 items-center justify-center rounded-xl bg-zinc-100 dark:bg-zinc-900">
                  {previewUrls[asset.fileName] && (
                    <img
                      src={previewUrls[asset.fileName]}
                      alt={asset.fileName}
                      style={{
                        width: asset.dimension ? Math.min(64, Math.max(20, asset.dimension)) : 48,
                        height: asset.dimension ? Math.min(64, Math.max(20, asset.dimension)) : 48,
                        imageRendering: asset.dimension && asset.dimension <= 32 ? 'pixelated' : 'auto',
                      }}
                      className="object-contain"
                    />
                  )}
                </div>
                <p className="mt-3 w-full truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  {asset.fileName}
                </p>
                <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                  {asset.sizeLabel} · <span className="font-mono tabular-nums">{formatFileSize(asset.blob.size)}</span>
                </p>
                <button
                  type="button"
                  onClick={() => downloadBlob(asset.blob, asset.fileName)}
                  className="mt-3 inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-200 px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Save</span>
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
