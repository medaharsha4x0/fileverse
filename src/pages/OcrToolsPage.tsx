import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Heart,
  Loader2,
  Lock,
  ScanText,
  Search,
  X,
} from 'lucide-react';
import { downloadBlob, FileDropzone, formatFileSize } from '../components/upload';
import { useApp } from '../context/AppContext';
import {
  OCR_LANGUAGES,
  runOcrExtraction,
  type OcrLanguageCode,
} from '../services/ocr/ocrService';

const MAX_OCR_SIZE = 60 * 1024 * 1024;

function HighlightedText({ text, query }: { text: string; query: string }) {
  const trimmed = query.trim();
  if (!trimmed) {
    return <>{text}</>;
  }

  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = text.split(regex);

  return (
    <>
      {parts.map((part, index) =>
        part.toLowerCase() === trimmed.toLowerCase() ? (
          <mark
            key={index}
            className="rounded bg-amber-200/90 px-0.5 text-zinc-950 dark:bg-amber-400/40 dark:text-amber-50"
          >
            {part}
          </mark>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  );
}

export function OcrToolsPage() {
  const { isFavorite, toggleFavorite } = useApp();
  const fav = isFavorite('ocr-extract');

  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [language, setLanguage] = useState<OcrLanguageCode>('eng');
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [extractedText, setExtractedText] = useState('');
  const [confidence, setConfidence] = useState<number | null>(null);
  const [pageCount, setPageCount] = useState<number>(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [copied, setCopied] = useState(false);

  const matchCount = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q || !extractedText) return 0;
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return (extractedText.match(new RegExp(escaped, 'gi')) ?? []).length;
  }, [extractedText, searchTerm]);

  const handleRunOcr = async () => {
    if (!sourceFile) return;
    setIsRunning(true);
    setProgress(2);
    setStatusText('Starting OCR...');
    setError(null);

    try {
      const res = await runOcrExtraction(sourceFile, language, (update) => {
        setProgress(update.percent);
        setStatusText(update.status);
      });
      setExtractedText(res.fullText);
      setConfidence(res.avgConfidence);
      setPageCount(res.pages.length);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not extract text from this file. Please try a clearer image.',
      );
    } finally {
      setIsRunning(false);
    }
  };

  const handleCopy = async () => {
    if (!extractedText) return;
    try {
      await navigator.clipboard.writeText(extractedText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleExportTxt = () => {
    if (!extractedText || !sourceFile) return;
    const base = sourceFile.name.replace(/\.[^.]+$/, '') || 'extracted';
    const blob = new Blob([extractedText], { type: 'text/plain;charset=utf-8' });
    downloadBlob(blob, `${base}-ocr.txt`);
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-3.5">
          <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
            <ScanText className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-display text-3xl font-bold tracking-[-0.025em] text-zinc-950 sm:text-4xl dark:text-white">
              OCR Text Extractor
            </h1>
            <p className="mt-1 text-sm text-zinc-600 sm:text-[15px] dark:text-zinc-400">
              Extract searchable text from PNG, JPG, WebP images, and PDF pages using Tesseract.js.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
            <Lock className="h-3.5 w-3.5" />
            <span>Processed locally via Tesseract.js</span>
          </p>
          <button
            type="button"
            onClick={() => toggleFavorite('ocr-extract')}
            aria-label={fav ? 'Remove OCR from favorites' : 'Save OCR to favorites'}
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
        {/* Language selector + dropzone */}
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
          <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Document language
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {OCR_LANGUAGES.map((lang) => {
              const active = language === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setLanguage(lang.code)}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'border-violet-600 bg-violet-600 text-white'
                      : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800'
                  }`}
                >
                  {lang.label}
                  {lang.nativeLabel !== lang.label ? ` · ${lang.nativeLabel}` : ''}
                </button>
              );
            })}
          </div>
        </div>

        {!sourceFile ? (
          <FileDropzone
            accept=".png,.jpg,.jpeg,.webp,.pdf,image/png,image/jpeg,image/webp,application/pdf"
            allowedFormats={['png', 'jpg', 'webp', 'pdf']}
            maxFileSizeBytes={MAX_OCR_SIZE}
            multiple={false}
            title="Drop an image or PDF to extract text"
            subtitle="Supports PNG, JPG, WebP, and multi-page PDF documents. Real Tesseract recognition runs in your browser."
            onFilesValidated={(accepted) => {
              if (accepted[0]) {
                setSourceFile(accepted[0].file);
                setExtractedText('');
                setConfidence(null);
                setError(null);
                setSearchTerm('');
              }
            }}
          />
        ) : (
          <div className="flex flex-col gap-3 rounded-2xl border border-zinc-200/80 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800 dark:bg-[#13161F]">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {sourceFile.name}
              </p>
              <p className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                {formatFileSize(sourceFile.size)}
                {confidence !== null ? ` · Confidence ${confidence}%` : ''}
                {pageCount > 0 ? ` · ${pageCount} ${pageCount === 1 ? 'page' : 'pages'}` : ''}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                disabled={isRunning}
                onClick={() => void handleRunOcr()}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-violet-700 disabled:opacity-50 whitespace-nowrap"
              >
                {isRunning && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{isRunning ? 'Extracting...' : extractedText ? 'Run Again' : 'Extract Text'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSourceFile(null);
                  setExtractedText('');
                  setConfidence(null);
                  setError(null);
                }}
                aria-label="Remove file"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {isRunning && (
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
            <p className="leading-relaxed">{error}</p>
          </div>
        )}

        {extractedText && (
          <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
            <div className="flex flex-col gap-3 border-b border-zinc-200/70 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800">
              <div className="relative flex-1 sm:max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search inside extracted text..."
                  aria-label="Search extracted text"
                  className="h-9 w-full rounded-lg border border-zinc-200 bg-zinc-50 pl-9 pr-16 text-xs text-zinc-900 focus:border-violet-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
                {searchTerm.trim() && (
                  <span className="absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-[11px] tabular-nums text-zinc-500">
                    {matchCount}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleExportTxt}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-violet-600 px-3.5 text-xs font-semibold text-white hover:bg-violet-700"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export TXT</span>
                </button>
              </div>
            </div>

            <div className="max-h-[460px] overflow-auto whitespace-pre-wrap break-words bg-zinc-50/60 p-5 font-mono text-[13px] leading-relaxed text-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-200">
              <HighlightedText text={extractedText} query={searchTerm} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
