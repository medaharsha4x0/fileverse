import { AlertCircle, CheckCircle2, Download, Loader2 } from 'lucide-react';
import { downloadBlob, formatFileSize } from '../upload';

interface PdfProgressPanelProps {
  isProcessing: boolean;
  progress: number;
  statusText?: string;
  error?: string | null;
  result?: { blob: Blob; fileName: string; detail?: string } | null;
  onDownload?: () => void;
}

export function PdfProgressPanel({
  isProcessing,
  progress,
  statusText,
  error,
  result,
  onDownload,
}: PdfProgressPanelProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));

  if (!isProcessing && !error && !result) return null;

  return (
    <div className="space-y-3">
      {isProcessing && (
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-[#13161F]">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="inline-flex items-center gap-2 font-medium text-zinc-900 dark:text-zinc-100">
              <Loader2 className="h-4 w-4 animate-spin text-violet-600 dark:text-violet-400" />
              <span>{statusText || 'Processing in browser...'}</span>
            </span>
            <span className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
              {clamped}%
            </span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-800">
            <div
              className="h-full rounded-full bg-violet-600 transition-all duration-150 dark:bg-violet-500"
              style={{ width: `${clamped}%` }}
              role="progressbar"
              aria-valuenow={clamped}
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
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
          <p className="leading-relaxed">{error}</p>
        </div>
      )}

      {!isProcessing && result && (
        <div className="flex flex-col gap-3 rounded-2xl border border-emerald-200/90 bg-emerald-50/70 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-emerald-500/30 dark:bg-emerald-500/10">
          <div className="flex min-w-0 items-center gap-3">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {result.fileName}
              </p>
              <p className="text-xs text-zinc-600 dark:text-zinc-300 tabular-nums">
                <span className="font-mono">{formatFileSize(result.blob.size)}</span>
                {result.detail ? ` · ${result.detail}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => (onDownload ? onDownload() : downloadBlob(result.blob, result.fileName))}
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-violet-700 whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            <span>Download PDF</span>
          </button>
        </div>
      )}
    </div>
  );
}
