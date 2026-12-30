import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, FileText, Image as ImageIcon, Trash2, X } from 'lucide-react';
import {
  BatchDownloadBar,
  FileDropzone,
  formatFileSize,
  getFileKey,
  revokeThumbnailIfObjectUrl,
  type QueuedFileItem,
} from '../upload';
import {
  imagesToPdf,
  pdfToImages,
  rebuildPdfFromPagePlan,
  renderPdfPagesToThumbnails,
  rotatePdfPages,
  type ImageToPdfOrientation,
  type ImageToPdfPageSize,
} from '../../services/pdf';
import { PdfPageGridEditor, type EditablePageItem } from './PdfPageGridEditor';
import { PdfProgressPanel } from './PdfProgressPanel';

const MAX_PDF_SIZE = 150 * 1024 * 1024;
const MAX_IMG_SIZE = 60 * 1024 * 1024;

/* =================== 3 & 4. ROTATE / ORGANIZE PDF =================== */
export function VisualPageTool({ mode }: { mode: 'rotate' | 'organize' }) {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [pages, setPages] = useState<EditablePageItem[]>([]);
  const [loadingThumbs, setLoadingThumbs] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ blob: Blob; fileName: string; detail: string } | null>(null);

  const loadPages = async (file: File) => {
    setSourceFile(file);
    setPages([]);
    setResult(null);
    setError(null);
    setLoadingThumbs(true);
    setProgress(0);
    try {
      const { thumbnails } = await renderPdfPagesToThumbnails(file, (pct, msg) => {
        setProgress(pct);
        if (msg) setStatusText(msg);
      });
      setPages(
        thumbnails.map((thumb) => ({
          ...thumb,
          uid: `page-${thumb.sourceIndex}-${Date.now()}`,
          rotationDelta: 0,
        })),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to render PDF pages.');
    } finally {
      setLoadingThumbs(false);
    }
  };

  const handleExport = async () => {
    if (!sourceFile || pages.length === 0) return;
    setIsProcessing(true);
    setError(null);
    setResult(null);
    setProgress(0);
    try {
      if (mode === 'rotate') {
        const rotations: Record<number, number> = {};
        pages.forEach((p) => {
          rotations[p.sourceIndex] = p.rotationDelta;
        });
        const res = await rotatePdfPages(sourceFile, rotations, (pct, msg) => {
          setProgress(pct);
          if (msg) setStatusText(msg);
        });
        setResult({
          blob: res.blob,
          fileName: res.fileName,
          detail: `${res.rotatedCount} ${res.rotatedCount === 1 ? 'page' : 'pages'} rotated`,
        });
      } else {
        const res = await rebuildPdfFromPagePlan(
          sourceFile,
          pages.map((p) => ({ sourceIndex: p.sourceIndex, rotationDelta: p.rotationDelta })),
          (pct, msg) => {
            setProgress(pct);
            if (msg) setStatusText(msg);
          },
        );
        setResult({
          blob: res.blob,
          fileName: res.fileName,
          detail: `${res.pageCount} ${res.pageCount === 1 ? 'page' : 'pages'} exported`,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export PDF.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-5">
      {!sourceFile ? (
        <FileDropzone
          accept=".pdf,application/pdf"
          allowedFormats={['pdf']}
          maxFileSizeBytes={MAX_PDF_SIZE}
          multiple={false}
          title={
            mode === 'rotate'
              ? 'Select a PDF to rotate pages'
              : 'Select a PDF to reorder, rotate, or delete pages'
          }
          subtitle="PDF.js renders crisp local thumbnails so you can visually adjust every page before exporting."
          onFilesValidated={(accepted) => {
            if (accepted[0]) void loadPages(accepted[0].file);
          }}
        />
      ) : (
        <>
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-200/80 bg-white px-4 py-3.5 dark:border-zinc-800 dark:bg-[#13161F]">
            <div className="flex min-w-0 items-center gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
                <FileText className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {sourceFile.name}
                </p>
                <p className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                  {formatFileSize(sourceFile.size)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setSourceFile(null);
                setPages([]);
                setResult(null);
                setError(null);
              }}
              aria-label="Remove PDF"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {loadingThumbs ? (
            <PdfProgressPanel isProcessing progress={progress} statusText={statusText} />
          ) : pages.length > 0 ? (
            <>
              <PdfPageGridEditor
                pages={pages}
                mode={mode}
                onChange={(next) => {
                  setPages(next);
                  setResult(null);
                }}
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={isProcessing || pages.length === 0}
                  onClick={() => void handleExport()}
                  className="inline-flex min-h-[44px] items-center rounded-xl bg-violet-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-violet-700 disabled:opacity-50"
                >
                  {mode === 'rotate' ? 'Export Rotated PDF' : `Export PDF (${pages.length} pages)`}
                </button>
              </div>
            </>
          ) : (
            <div className="rounded-2xl border border-zinc-200/80 bg-white px-6 py-10 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-[#13161F] dark:text-zinc-400">
              All pages were removed. Reload the PDF to start over.
            </div>
          )}

          <PdfProgressPanel
            isProcessing={isProcessing}
            progress={progress}
            statusText={statusText}
            error={error}
            result={result}
          />
        </>
      )}
    </div>
  );
}

/* =========================== 7. PDF TO IMAGE =========================== */
export function PdfToImageTool() {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [format, setFormat] = useState<'png' | 'jpeg'>('png');
  const [scale, setScale] = useState(2);
  const [quality, setQuality] = useState(0.9);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [outputs, setOutputs] = useState<QueuedFileItem[]>([]);
  const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    return () => {
      Object.values(previewUrls).forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previewUrls]);

  const handleConvert = async () => {
    if (!sourceFile) return;
    Object.values(previewUrls).forEach((url) => URL.revokeObjectURL(url));
    setPreviewUrls({});
    setOutputs([]);
    setIsProcessing(true);
    setError(null);
    setProgress(0);

    try {
      const rendered = await pdfToImages(
        sourceFile,
        { format, scale, quality },
        (pct, msg) => {
          setProgress(pct);
          if (msg) setStatusText(msg);
        },
      );

      const urlMap: Record<string, string> = {};
      const queued: QueuedFileItem[] = rendered.map((img) => {
        const id = `pdf-img-${img.pageNumber}-${Date.now()}`;
        urlMap[id] = URL.createObjectURL(img.blob);
        return {
          id,
          file: sourceFile,
          name: img.fileName,
          size: img.blob.size,
          detectedMime: format === 'jpeg' ? 'image/jpeg' : 'image/png',
          detectedFormat: format === 'jpeg' ? 'jpg' : 'png',
          signatureLabel: format === 'jpeg' ? 'JPEG Image' : 'PNG Image',
          signatureHex: format === 'jpeg' ? 'FF D8 FF' : '89 50 4E 47',
          extensionMismatch: false,
          confidence: 'magic',
          status: 'done',
          progress: 100,
          outputBlob: img.blob,
          outputFileName: img.fileName,
          outputSize: img.blob.size,
        };
      });

      setPreviewUrls(urlMap);
      setOutputs(queued);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to render PDF pages to images.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-5">
      {!sourceFile ? (
        <FileDropzone
          accept=".pdf,application/pdf"
          allowedFormats={['pdf']}
          maxFileSizeBytes={MAX_PDF_SIZE}
          multiple={false}
          title="Select a PDF to convert to images"
          subtitle="Render every page locally via PDF.js canvas to crisp PNG or JPG images and download as a ZIP."
          onFilesValidated={(accepted) => {
            if (accepted[0]) setSourceFile(accepted[0].file);
          }}
        />
      ) : (
        <>
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-200/80 bg-white px-4 py-3.5 dark:border-zinc-800 dark:bg-[#13161F]">
            <div className="flex min-w-0 items-center gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
                <FileText className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {sourceFile.name}
                </p>
                <p className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                  {formatFileSize(sourceFile.size)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setSourceFile(null);
                setOutputs([]);
                setError(null);
              }}
              aria-label="Remove PDF"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              <div>
                <label htmlFor="p2i-fmt" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Output format
                </label>
                <select
                  id="p2i-fmt"
                  value={format}
                  onChange={(e) => setFormat(e.target.value as 'png' | 'jpeg')}
                  className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-violet-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                >
                  <option value="png">PNG (lossless)</option>
                  <option value="jpeg">JPG (smaller size)</option>
                </select>
              </div>

              <div>
                <label htmlFor="p2i-scale" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Resolution
                </label>
                <select
                  id="p2i-scale"
                  value={scale}
                  onChange={(e) => setScale(Number(e.target.value))}
                  className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-violet-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                >
                  <option value={1}>Standard (72 DPI)</option>
                  <option value={2}>Sharp (144 DPI)</option>
                  <option value={3}>High (216 DPI)</option>
                </select>
              </div>

              {format === 'jpeg' && (
                <div>
                  <label htmlFor="p2i-q" className="flex justify-between text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    <span>JPG quality</span>
                    <span className="font-mono tabular-nums">{Math.round(quality * 100)}%</span>
                  </label>
                  <input
                    id="p2i-q"
                    type="range"
                    min={0.5}
                    max={1}
                    step={0.05}
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="mt-3 w-full accent-violet-600"
                  />
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={isProcessing}
              onClick={() => void handleConvert()}
              className="mt-6 inline-flex min-h-[42px] items-center rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-violet-700 disabled:opacity-50"
            >
              Render Pages to {format === 'jpeg' ? 'JPG' : 'PNG'}
            </button>
          </div>

          <PdfProgressPanel isProcessing={isProcessing} progress={progress} statusText={statusText} error={error} />

          {outputs.length > 0 && (
            <>
              <BatchDownloadBar
                items={outputs}
                zipFileName={`${sourceFile.name.replace(/\.pdf$/i, '')}-images.zip`}
              />

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                {outputs.map((out) => (
                  <div
                    key={out.id}
                    className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white p-2.5 dark:border-zinc-800 dark:bg-[#13161F]"
                  >
                    <div className="flex aspect-[3/4] items-center justify-center overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-900">
                      {previewUrls[out.id] && (
                        <img
                          src={previewUrls[out.id]}
                          alt={out.name}
                          className="h-full w-full object-contain"
                        />
                      )}
                    </div>
                    <p className="mt-2 truncate text-xs font-medium text-zinc-800 dark:text-zinc-200">
                      {out.name}
                    </p>
                    <p className="font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                      {formatFileSize(out.outputSize ?? out.size)}
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

/* =========================== 8. IMAGE TO PDF =========================== */
export function ImageToPdfTool() {
  const [items, setItems] = useState<QueuedFileItem[]>([]);
  const [pageSize, setPageSize] = useState<ImageToPdfPageSize>('a4');
  const [orientation, setOrientation] = useState<ImageToPdfOrientation>('portrait');
  const [marginPt, setMarginPt] = useState(24);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ blob: Blob; fileName: string; detail: string } | null>(null);

  const moveItem = (from: number, to: number) => {
    if (to < 0 || to >= items.length) return;
    setItems((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(from, 1);
      copy.splice(to, 0, moved);
      return copy;
    });
    setResult(null);
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) revokeThumbnailIfObjectUrl(target.thumbnailUrl);
      return prev.filter((i) => i.id !== id);
    });
    setResult(null);
  };

  const handleBuildPdf = async () => {
    if (items.length === 0) return;
    setIsProcessing(true);
    setError(null);
    setResult(null);
    setProgress(0);
    try {
      const res = await imagesToPdf(
        items.map((item) => item.file),
        { pageSize, orientation, marginPt },
        (pct, msg) => {
          setProgress(pct);
          if (msg) setStatusText(msg);
        },
      );
      setResult({
        blob: res.blob,
        fileName: res.fileName,
        detail: `${res.pageCount} ${res.pageCount === 1 ? 'page' : 'pages'} created`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to build PDF from images.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-5">
      <FileDropzone
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        allowedFormats={['jpg', 'png', 'webp']}
        maxFileSizeBytes={MAX_IMG_SIZE}
        existingFileKeys={new Set(items.map((i) => getFileKey(i.file)))}
        title="Add JPG, PNG, or WebP images"
        subtitle="Combine multiple photos or scans into one PDF with custom page size, orientation, and margins."
        onFilesValidated={(accepted) => {
          setItems((prev) => [...prev, ...accepted]);
          setResult(null);
          setError(null);
        }}
        compact={items.length > 0}
      />

      {items.length > 0 && (
        <>
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="i2p-size" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Page size
                </label>
                <select
                  id="i2p-size"
                  value={pageSize}
                  onChange={(e) => setPageSize(e.target.value as ImageToPdfPageSize)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-violet-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                >
                  <option value="a4">A4 (210 × 297 mm)</option>
                  <option value="letter">US Letter (8.5 × 11 in)</option>
                  <option value="fit">Fit to image size</option>
                </select>
              </div>

              <div>
                <label htmlFor="i2p-ori" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Orientation
                </label>
                <select
                  id="i2p-ori"
                  value={orientation}
                  disabled={pageSize === 'fit'}
                  onChange={(e) => setOrientation(e.target.value as ImageToPdfOrientation)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-violet-500 focus:outline-none disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                >
                  <option value="portrait">Portrait</option>
                  <option value="landscape">Landscape</option>
                </select>
              </div>

              <div>
                <label htmlFor="i2p-margin" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Margins
                </label>
                <select
                  id="i2p-margin"
                  value={marginPt}
                  onChange={(e) => setMarginPt(Number(e.target.value))}
                  className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-violet-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                >
                  <option value={0}>None (0 pt)</option>
                  <option value={16}>Small (16 pt)</option>
                  <option value={24}>Medium (24 pt)</option>
                  <option value={48}>Large (48 pt)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
            <div className="flex items-center justify-between border-b border-zinc-200/70 px-5 py-3.5 dark:border-zinc-800">
              <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                Image order ({items.length})
              </span>
              <button
                type="button"
                onClick={() => {
                  items.forEach((i) => revokeThumbnailIfObjectUrl(i.thumbnailUrl));
                  setItems([]);
                  setResult(null);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-rose-600 dark:text-zinc-400 dark:hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            </div>
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
              {items.map((item, idx) => (
                <li key={item.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="w-6 shrink-0 font-mono text-xs tabular-nums text-zinc-400">
                      {idx + 1}.
                    </span>
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-900">
                      {item.thumbnailUrl ? (
                        <img src={item.thumbnailUrl} alt={item.name} className="h-full w-full object-cover" />
                      ) : (
                        <ImageIcon className="h-4 w-4 text-violet-500" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                        {item.name}
                      </p>
                      <p className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                        {item.detectedMime} · {formatFileSize(item.size)}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveItem(idx, idx - 1)}
                      aria-label={`Move ${item.name} up`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 disabled:opacity-30 dark:hover:bg-zinc-800"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === items.length - 1}
                      onClick={() => moveItem(idx, idx + 1)}
                      aria-label={`Move ${item.name} down`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 disabled:opacity-30 dark:hover:bg-zinc-800"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex justify-end border-t border-zinc-200/70 bg-zinc-50/70 px-5 py-3.5 dark:border-zinc-800 dark:bg-zinc-900/40">
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => void handleBuildPdf()}
                className="inline-flex min-h-[42px] items-center rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-violet-700 disabled:opacity-50"
              >
                Create PDF
              </button>
            </div>
          </div>
        </>
      )}

      <PdfProgressPanel
        isProcessing={isProcessing}
        progress={progress}
        statusText={statusText}
        error={error}
        result={result}
      />
    </div>
  );
}
