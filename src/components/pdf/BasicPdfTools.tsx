import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  FileText,
  Trash2,
  X,
} from 'lucide-react';
import {
  BatchDownloadBar,
  FileDropzone,
  formatFileSize,
  getFileKey,
  revokeThumbnailIfObjectUrl,
  type QueuedFileItem,
} from '../upload';
import {
  addPageNumbersToPdf,
  addWatermarkToPdf,
  getPdfPageCount,
  mergePdfs,
  readPdfMetadata,
  splitPdfByRanges,
  splitPdfEveryPage,
  updatePdfMetadata,
  type PageNumberFormat,
  type PageNumberPosition,
  type PdfMetadataInfo,
} from '../../services/pdf';
import { PdfProgressPanel } from './PdfProgressPanel';

const MAX_PDF_SIZE = 150 * 1024 * 1024;

function useResetOnFileChange(file: File | null, resetFn: () => void) {
  useEffect(() => {
    resetFn();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file]);
}

function SelectedPdfChip({
  file,
  pageCount,
  onClear,
}: {
  file: File;
  pageCount?: number | null;
  onClear: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-200/80 bg-white px-4 py-3.5 dark:border-zinc-800 dark:bg-[#13161F]">
      <div className="flex min-w-0 items-center gap-3">
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
          <FileText className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {file.name}
          </p>
          <p className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
            {formatFileSize(file.size)}
            {pageCount ? ` · ${pageCount} ${pageCount === 1 ? 'page' : 'pages'}` : ''}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onClear}
        aria-label={`Remove ${file.name}`}
        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

/* =========================== 1. MERGE PDF =========================== */
export function MergePdfTool({ initialFiles }: { initialFiles?: File[] }) {
  const [items, setItems] = useState<QueuedFileItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ blob: Blob; fileName: string; detail: string } | null>(null);

  useEffect(() => {
    if (!initialFiles || initialFiles.length === 0) return;
    const pdfs = initialFiles.filter(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'),
    );
    if (pdfs.length === 0) return;
    void import('../upload/fileValidation').then(({ validateFiles }) =>
      validateFiles(pdfs, { allowedFormats: ['pdf'], maxFileSizeBytes: MAX_PDF_SIZE }).then(
        (res) => setItems((prev) => (prev.length === 0 ? res.accepted : prev)),
      ),
    );
  }, [initialFiles]);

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

  const handleMerge = async () => {
    setIsProcessing(true);
    setError(null);
    setResult(null);
    setProgress(0);
    try {
      const res = await mergePdfs(
        items.map((item) => item.file),
        (pct, text) => {
          setProgress(pct);
          if (text) setStatusText(text);
        },
      );
      setResult({
        blob: res.blob,
        fileName: res.fileName,
        detail: `${res.totalPages} total pages merged`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to merge PDFs.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-5">
      <FileDropzone
        accept=".pdf,application/pdf"
        allowedFormats={['pdf']}
        maxFileSizeBytes={MAX_PDF_SIZE}
        existingFileKeys={new Set(items.map((i) => getFileKey(i.file)))}
        title="Add PDF files to merge"
        subtitle="Drop two or more PDFs, arrange them in the exact order you want, and export a single combined PDF."
        onFilesValidated={(accepted) => {
          setItems((prev) => [...prev, ...accepted]);
          setResult(null);
          setError(null);
        }}
        compact={items.length > 0}
      />

      {items.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
          <div className="flex items-center justify-between border-b border-zinc-200/70 px-5 py-3.5 dark:border-zinc-800">
            <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
              Merge order ({items.length} {items.length === 1 ? 'file' : 'files'})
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
                  <span className="w-6 shrink-0 font-mono text-xs font-medium tabular-nums text-zinc-400">
                    {idx + 1}.
                  </span>
                  <div className="flex h-11 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-zinc-200/80 bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900">
                    {item.thumbnailUrl ? (
                      <img src={item.thumbnailUrl} alt={item.name} className="h-full w-full object-cover" />
                    ) : (
                      <FileText className="h-4 w-4 text-rose-500" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      {item.name}
                    </p>
                    <p className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                      {formatFileSize(item.size)}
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

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200/70 bg-zinc-50/70 px-5 py-3.5 dark:border-zinc-800 dark:bg-zinc-900/40">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {items.length < 2 ? 'Add at least 1 more PDF to merge.' : 'Ready to combine in the order shown.'}
            </p>
            <button
              type="button"
              disabled={items.length < 2 || isProcessing}
              onClick={() => void handleMerge()}
              className="inline-flex min-h-[42px] items-center rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Merge PDFs
            </button>
          </div>
        </div>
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

/* =========================== 2. SPLIT PDF =========================== */
export function SplitPdfTool() {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [mode, setMode] = useState<'ranges' | 'every'>('ranges');
  const [rangeInput, setRangeInput] = useState('1-2');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [singleResult, setSingleResult] = useState<{ blob: Blob; fileName: string; detail: string } | null>(null);
  const [batchOutputs, setBatchOutputs] = useState<QueuedFileItem[]>([]);

  useResetOnFileChange(sourceFile, () => {
    setError(null);
    setSingleResult(null);
    setBatchOutputs([]);
  });

  const handleFile = async (file: File) => {
    setSourceFile(file);
    try {
      const count = await getPdfPageCount(file);
      setPageCount(count);
      setRangeInput(count > 1 ? `1-${Math.min(2, count)}` : '1');
    } catch {
      setPageCount(null);
    }
  };

  const handleSplit = async () => {
    if (!sourceFile) return;
    setIsProcessing(true);
    setError(null);
    setSingleResult(null);
    setBatchOutputs([]);
    setProgress(0);

    try {
      if (mode === 'ranges') {
        const res = await splitPdfByRanges(sourceFile, rangeInput, (pct, text) => {
          setProgress(pct);
          if (text) setStatusText(text);
        });
        setSingleResult({
          blob: res.blob,
          fileName: res.fileName,
          detail: `${res.pageCount} ${res.pageCount === 1 ? 'page' : 'pages'} extracted`,
        });
      } else {
        const outputs = await splitPdfEveryPage(sourceFile, (pct, text) => {
          setProgress(pct);
          if (text) setStatusText(text);
        });
        setBatchOutputs(
          outputs.map((out, i) => ({
            id: `split-${i}-${out.fileName}`,
            file: sourceFile,
            name: out.fileName,
            size: sourceFile.size,
            detectedMime: 'application/pdf',
            detectedFormat: 'pdf',
            signatureLabel: 'PDF Document',
            signatureHex: '25 50 44 46',
            extensionMismatch: false,
            confidence: 'magic',
            status: 'done',
            progress: 100,
            outputBlob: out.blob,
            outputFileName: out.fileName,
            outputSize: out.blob.size,
          })),
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not split this PDF.');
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
          title="Select a PDF to split"
          subtitle="Extract specific page ranges or burst every single page into its own PDF file."
          onFilesValidated={(accepted) => {
            if (accepted[0]) void handleFile(accepted[0].file);
          }}
        />
      ) : (
        <>
          <SelectedPdfChip
            file={sourceFile}
            pageCount={pageCount}
            onClear={() => {
              setSourceFile(null);
              setPageCount(null);
            }}
          />

          <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
            <div className="inline-flex rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800/80">
              <button
                type="button"
                onClick={() => setMode('ranges')}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                  mode === 'ranges'
                    ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-950 dark:text-white'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                Extract page ranges
              </button>
              <button
                type="button"
                onClick={() => setMode('every')}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                  mode === 'every'
                    ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-950 dark:text-white'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                Split every page
              </button>
            </div>

            {mode === 'ranges' ? (
              <div className="mt-5">
                <label
                  htmlFor="split-range-input"
                  className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
                >
                  Page ranges
                </label>
                <input
                  id="split-range-input"
                  type="text"
                  value={rangeInput}
                  onChange={(e) => setRangeInput(e.target.value)}
                  placeholder="e.g. 1-3, 5, 7-9"
                  className="mt-1.5 h-11 w-full max-w-md rounded-xl border border-zinc-200 bg-zinc-50/80 px-3.5 font-mono text-sm text-zinc-900 focus:border-violet-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
                <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                  Separate pages or ranges with commas (e.g. <span className="font-mono">1-3, 5</span>).
                  {pageCount ? ` Total available: ${pageCount}.` : ''}
                </p>
              </div>
            ) : (
              <p className="mt-5 text-sm text-zinc-600 dark:text-zinc-400">
                Every page will be saved as an individual PDF file ready to download separately or bundled in one ZIP archive.
              </p>
            )}

            <button
              type="button"
              disabled={isProcessing}
              onClick={() => void handleSplit()}
              className="mt-6 inline-flex min-h-[42px] items-center rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-violet-700 disabled:opacity-50"
            >
              {mode === 'ranges' ? 'Extract Pages' : 'Split All Pages'}
            </button>
          </div>

          <PdfProgressPanel
            isProcessing={isProcessing}
            progress={progress}
            statusText={statusText}
            error={error}
            result={singleResult}
          />

          {batchOutputs.length > 0 && (
            <BatchDownloadBar
              items={batchOutputs}
              zipFileName={`${sourceFile.name.replace(/\.pdf$/i, '')}-split-pages.zip`}
            />
          )}
        </>
      )}
    </div>
  );
}

/* =========================== 5. WATERMARK =========================== */
export function WatermarkPdfTool() {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [text, setText] = useState('CONFIDENTIAL');
  const [opacity, setOpacity] = useState(0.25);
  const [angle, setAngle] = useState(-35);
  const [fontSize, setFontSize] = useState(48);
  const [colorHex, setColorHex] = useState('#6366F1');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ blob: Blob; fileName: string; detail: string } | null>(null);

  useResetOnFileChange(sourceFile, () => {
    setError(null);
    setResult(null);
  });

  const handleApply = async () => {
    if (!sourceFile) return;
    setIsProcessing(true);
    setError(null);
    setResult(null);
    try {
      const res = await addWatermarkToPdf(
        sourceFile,
        { text, opacity, angle, fontSize, colorHex },
        (pct, msg) => {
          setProgress(pct);
          if (msg) setStatusText(msg);
        },
      );
      setResult({
        blob: res.blob,
        fileName: res.fileName,
        detail: `Stamped across ${res.pageCount} ${res.pageCount === 1 ? 'page' : 'pages'}`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to apply watermark.');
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
          title="Select a PDF to watermark"
          subtitle="Add a customizable text watermark with opacity, angle, size, and color directly in your browser."
          onFilesValidated={(accepted) => {
            if (accepted[0]) setSourceFile(accepted[0].file);
          }}
        />
      ) : (
        <>
          <SelectedPdfChip file={sourceFile} onClear={() => setSourceFile(null)} />

          <div className="grid grid-cols-1 gap-6 rounded-2xl border border-zinc-200/80 bg-white p-6 subtle-card-shadow lg:grid-cols-12 dark:border-zinc-800 dark:bg-[#13161F]">
            <div className="space-y-4 lg:col-span-7">
              <div>
                <label htmlFor="wm-text" className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
                  Watermark text
                </label>
                <input
                  id="wm-text"
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50/80 px-3.5 text-sm text-zinc-900 focus:border-violet-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="wm-opacity" className="flex justify-between text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    <span>Opacity</span>
                    <span className="font-mono tabular-nums">{Math.round(opacity * 100)}%</span>
                  </label>
                  <input
                    id="wm-opacity"
                    type="range"
                    min={0.05}
                    max={1}
                    step={0.05}
                    value={opacity}
                    onChange={(e) => setOpacity(Number(e.target.value))}
                    className="mt-2 w-full accent-violet-600"
                  />
                </div>

                <div>
                  <label htmlFor="wm-angle" className="flex justify-between text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    <span>Angle</span>
                    <span className="font-mono tabular-nums">{angle}°</span>
                  </label>
                  <input
                    id="wm-angle"
                    type="range"
                    min={-90}
                    max={90}
                    step={5}
                    value={angle}
                    onChange={(e) => setAngle(Number(e.target.value))}
                    className="mt-2 w-full accent-violet-600"
                  />
                </div>

                <div>
                  <label htmlFor="wm-size" className="flex justify-between text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    <span>Font size</span>
                    <span className="font-mono tabular-nums">{fontSize} pt</span>
                  </label>
                  <input
                    id="wm-size"
                    type="range"
                    min={14}
                    max={120}
                    step={2}
                    value={fontSize}
                    onChange={(e) => setFontSize(Number(e.target.value))}
                    className="mt-2 w-full accent-violet-600"
                  />
                </div>

                <div>
                  <label htmlFor="wm-color" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Color
                  </label>
                  <div className="mt-1.5 flex items-center gap-2">
                    <input
                      id="wm-color"
                      type="color"
                      value={colorHex}
                      onChange={(e) => setColorHex(e.target.value)}
                      className="h-9 w-12 cursor-pointer rounded-lg border border-zinc-200 bg-transparent p-0.5 dark:border-zinc-700"
                    />
                    <span className="font-mono text-xs uppercase text-zinc-600 dark:text-zinc-400">
                      {colorHex}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={isProcessing || !text.trim()}
                onClick={() => void handleApply()}
                className="inline-flex min-h-[42px] items-center rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-violet-700 disabled:opacity-50"
              >
                Apply Watermark
              </button>
            </div>

            {/* Live Placement Preview */}
            <div className="flex items-center justify-center lg:col-span-5">
              <div className="relative flex aspect-[3/4] w-full max-w-[220px] items-center justify-center overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-700">
                <div className="pointer-events-none space-y-2.5 p-6 opacity-25">
                  <div className="h-2.5 w-28 rounded bg-zinc-400" />
                  <div className="h-2 w-36 rounded bg-zinc-300" />
                  <div className="h-2 w-32 rounded bg-zinc-300" />
                  <div className="h-2 w-24 rounded bg-zinc-300" />
                </div>
                <span
                  style={{
                    color: colorHex,
                    opacity,
                    transform: `rotate(${-angle}deg)`,
                    fontSize: `${Math.max(10, Math.min(36, fontSize * 0.42))}px`,
                  }}
                  className="pointer-events-none absolute select-none whitespace-nowrap font-bold tracking-wide"
                >
                  {text || 'WATERMARK'}
                </span>
              </div>
            </div>
          </div>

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

/* =========================== 6. PAGE NUMBERS =========================== */
export function PageNumbersPdfTool() {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [position, setPosition] = useState<PageNumberPosition>('bottom-center');
  const [format, setFormat] = useState<PageNumberFormat>('page-n-of-total');
  const [startNumber, setStartNumber] = useState(1);
  const [fontSize, setFontSize] = useState(11);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ blob: Blob; fileName: string; detail: string } | null>(null);

  useResetOnFileChange(sourceFile, () => {
    setError(null);
    setResult(null);
  });

  const handleApply = async () => {
    if (!sourceFile) return;
    setIsProcessing(true);
    setError(null);
    setResult(null);
    try {
      const res = await addPageNumbersToPdf(
        sourceFile,
        { position, format, startNumber, fontSize },
        (pct, msg) => {
          setProgress(pct);
          if (msg) setStatusText(msg);
        },
      );
      setResult({
        blob: res.blob,
        fileName: res.fileName,
        detail: `Numbered ${res.pageCount} ${res.pageCount === 1 ? 'page' : 'pages'}`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add page numbers.');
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
          title="Select a PDF to number"
          subtitle="Choose position, starting page number, and numbering style."
          onFilesValidated={(accepted) => {
            if (accepted[0]) setSourceFile(accepted[0].file);
          }}
        />
      ) : (
        <>
          <SelectedPdfChip file={sourceFile} onClear={() => setSourceFile(null)} />

          <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="pn-pos" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Position
                </label>
                <select
                  id="pn-pos"
                  value={position}
                  onChange={(e) => setPosition(e.target.value as PageNumberPosition)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-violet-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                >
                  <option value="bottom-center">Bottom center</option>
                  <option value="bottom-right">Bottom right</option>
                  <option value="bottom-left">Bottom left</option>
                  <option value="top-center">Top center</option>
                  <option value="top-right">Top right</option>
                  <option value="top-left">Top left</option>
                </select>
              </div>

              <div>
                <label htmlFor="pn-fmt" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Format
                </label>
                <select
                  id="pn-fmt"
                  value={format}
                  onChange={(e) => setFormat(e.target.value as PageNumberFormat)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-violet-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                >
                  <option value="page-n-of-total">Page 1 of N</option>
                  <option value="n-of-total">1 / N</option>
                  <option value="page-n">Page 1</option>
                  <option value="number">1</option>
                </select>
              </div>

              <div>
                <label htmlFor="pn-start" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Start number
                </label>
                <input
                  id="pn-start"
                  type="number"
                  min={0}
                  value={startNumber}
                  onChange={(e) => setStartNumber(Math.max(0, Number(e.target.value) || 0))}
                  className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 font-mono text-sm tabular-nums text-zinc-900 focus:border-violet-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>

              <div>
                <label htmlFor="pn-size" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Font size (pt)
                </label>
                <input
                  id="pn-size"
                  type="number"
                  min={8}
                  max={28}
                  value={fontSize}
                  onChange={(e) => setFontSize(Math.min(28, Math.max(8, Number(e.target.value) || 11)))}
                  className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 font-mono text-sm tabular-nums text-zinc-900 focus:border-violet-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
            </div>

            <button
              type="button"
              disabled={isProcessing}
              onClick={() => void handleApply()}
              className="mt-6 inline-flex min-h-[42px] items-center rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-violet-700 disabled:opacity-50"
            >
              Add Page Numbers
            </button>
          </div>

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

/* =========================== 9. METADATA EDITOR =========================== */
export function MetadataPdfTool() {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [meta, setMeta] = useState<PdfMetadataInfo | null>(null);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [subject, setSubject] = useState('');
  const [keywords, setKeywords] = useState('');
  const [loadingMeta, setLoadingMeta] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ blob: Blob; fileName: string; detail: string } | null>(null);

  const loadMetadata = useCallback(async (file: File) => {
    setSourceFile(file);
    setLoadingMeta(true);
    setError(null);
    setResult(null);
    try {
      const info = await readPdfMetadata(file);
      setMeta(info);
      setTitle(info.title);
      setAuthor(info.author);
      setSubject(info.subject);
      setKeywords(info.keywords);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read metadata from this PDF.');
      setMeta(null);
    } finally {
      setLoadingMeta(false);
    }
  }, []);

  const handleSave = async () => {
    if (!sourceFile) return;
    setIsProcessing(true);
    setError(null);
    setResult(null);
    try {
      const res = await updatePdfMetadata(
        sourceFile,
        { title, author, subject, keywords },
        (pct, msg) => {
          setProgress(pct);
          if (msg) setStatusText(msg);
        },
      );
      setResult({
        blob: res.blob,
        fileName: res.fileName,
        detail: 'Updated document metadata saved',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update metadata.');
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
          title="Select a PDF to inspect or edit metadata"
          subtitle="View and modify title, author, subject, and keywords stored inside the PDF file."
          onFilesValidated={(accepted) => {
            if (accepted[0]) void loadMetadata(accepted[0].file);
          }}
        />
      ) : (
        <>
          <SelectedPdfChip
            file={sourceFile}
            pageCount={meta?.pageCount}
            onClear={() => {
              setSourceFile(null);
              setMeta(null);
              setResult(null);
              setError(null);
            }}
          />

          {loadingMeta ? (
            <PdfProgressPanel isProcessing progress={45} statusText="Reading PDF metadata..." />
          ) : meta ? (
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="meta-title" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Title
                  </label>
                  <input
                    id="meta-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Document title"
                    className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-violet-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                  />
                </div>
                <div>
                  <label htmlFor="meta-author" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Author
                  </label>
                  <input
                    id="meta-author"
                    type="text"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder="Author name"
                    className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-violet-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="meta-subject" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Subject
                  </label>
                  <input
                    id="meta-subject"
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Short description or subject"
                    className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-violet-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="meta-keywords" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Keywords (comma-separated)
                  </label>
                  <input
                    id="meta-keywords"
                    type="text"
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    placeholder="invoice, 2026, finance"
                    className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-900 focus:border-violet-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                  />
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 border-t border-zinc-100 pt-4 text-xs text-zinc-500 sm:grid-cols-2 dark:border-zinc-800 dark:text-zinc-400">
                <p>Creator: {meta.creator || 'Not set'}</p>
                <p>Producer: {meta.producer || 'Not set'}</p>
                <p>
                  Created: {meta.creationDate ? new Date(meta.creationDate).toLocaleString() : 'Not set'}
                </p>
                <p>
                  Modified: {meta.modificationDate ? new Date(meta.modificationDate).toLocaleString() : 'Not set'}
                </p>
              </div>

              <button
                type="button"
                disabled={isProcessing}
                onClick={() => void handleSave()}
                className="mt-6 inline-flex min-h-[42px] items-center rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-violet-700 disabled:opacity-50"
              >
                Save Updated PDF
              </button>
            </div>
          ) : null}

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
