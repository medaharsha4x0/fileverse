import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  FileArchive,
  FileAudio,
  FileText,
  FileVideo,
  File as GenericFile,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  downloadBlob,
  formatFileSize,
  type QueuedFileItem,
  type SupportedMagicFormat,
} from './fileValidation';

export interface FileQueueProps {
  items: QueuedFileItem[];
  selectedId?: string | null;
  onSelect?: (item: QueuedFileItem) => void;
  onRemove: (id: string) => void;
  onRetry?: (id: string) => void;
  onClearAll?: () => void;
  onDownloadItem?: (item: QueuedFileItem) => void;
  title?: string;
}

function FormatIcon({ format }: { format: SupportedMagicFormat }) {
  switch (format) {
    case 'pdf':
      return <FileText className="h-5 w-5 text-rose-600 dark:text-rose-400" />;
    case 'png':
    case 'jpg':
    case 'gif':
    case 'webp':
      return <ImageIcon className="h-5 w-5 text-violet-600 dark:text-violet-400" />;
    case 'zip':
      return <FileArchive className="h-5 w-5 text-amber-600 dark:text-amber-400" />;
    case 'mp4':
      return <FileVideo className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />;
    case 'mp3':
    case 'wav':
      return <FileAudio className="h-5 w-5 text-sky-600 dark:text-sky-400" />;
    default:
      return <GenericFile className="h-5 w-5 text-zinc-500 dark:text-zinc-400" />;
  }
}

function StatusLabel({ item }: { item: QueuedFileItem }) {
  if (item.status === 'queued') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
        <Clock className="h-3.5 w-3.5" />
        <span>Queued</span>
      </span>
    );
  }
  if (item.status === 'processing') {
    const clamped = Math.max(0, Math.min(100, Math.round(item.progress)));
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-600 dark:text-violet-400">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        <span className="tabular-nums">Processing · {clamped}%</span>
      </span>
    );
  }
  if (item.status === 'done') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
        <CheckCircle2 className="h-3.5 w-3.5" />
        <span>Done</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
      <AlertTriangle className="h-3.5 w-3.5" />
      <span>Error</span>
    </span>
  );
}

export function FileQueue({
  items,
  selectedId,
  onSelect,
  onRemove,
  onRetry,
  onClearAll,
  onDownloadItem,
  title = 'File Queue',
}: FileQueueProps) {
  if (items.length === 0) return null;

  const totalSize = items.reduce((sum, item) => sum + item.size, 0);
  const completedCount = items.filter((item) => item.status === 'done').length;

  const handleDownload = (item: QueuedFileItem) => {
    if (onDownloadItem) {
      onDownloadItem(item);
      return;
    }
    if (item.outputBlob) {
      downloadBlob(item.outputBlob, item.outputFileName ?? item.name);
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/70 px-5 py-3.5 dark:border-zinc-800">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <h3 className="font-display font-semibold text-zinc-900 dark:text-zinc-100">
            {title}
          </h3>
          <span className="text-zinc-400" aria-hidden="true">·</span>
          <span className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
            {completedCount}/{items.length} done
          </span>
          <span className="text-zinc-400" aria-hidden="true">·</span>
          <span className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
            {formatFileSize(totalSize)}
          </span>
        </div>

        {onClearAll && (
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-rose-600 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear queue</span>
          </button>
        )}
      </div>

      <ul className="divide-y divide-zinc-200/60 dark:divide-zinc-800/80">
        <AnimatePresence initial={false}>
          {items.map((item) => {
            const isSelected = selectedId === item.id;
            const clampedProgress = Math.max(0, Math.min(100, Math.round(item.progress)));
            const rowClickable = Boolean(onSelect);

            return (
              <motion.li
                key={item.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                onClick={rowClickable ? () => onSelect?.(item) : undefined}
                className={`px-5 py-4 transition-colors ${
                  rowClickable ? 'cursor-pointer' : ''
                } ${
                  isSelected
                    ? 'bg-violet-500/[0.06] dark:bg-violet-500/[0.1]'
                    : rowClickable
                      ? 'hover:bg-zinc-50/80 dark:hover:bg-zinc-800/30'
                      : ''
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  {/* Thumbnail + File Info */}
                  <div className="flex min-w-0 flex-1 items-center gap-3.5">
                    <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-200/80 bg-zinc-50 dark:border-zinc-700/80 dark:bg-zinc-900">
                      {item.thumbnailUrl ? (
                        <img
                          src={item.thumbnailUrl}
                          alt={`Preview of ${item.name}`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <FormatIcon format={item.detectedFormat} />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                          {item.name}
                        </p>
                      </div>

                      <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                        <span className="font-mono">{item.detectedMime}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatFileSize(item.size)}
                        </span>
                        {item.outputSize !== undefined && item.status === 'done' && (
                          <>
                            <span aria-hidden="true">→</span>
                            <span className="font-mono tabular-nums text-zinc-700 dark:text-zinc-200">
                              {formatFileSize(item.outputSize)}
                            </span>
                          </>
                        )}
                        {item.confidence === 'magic' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>header verified</span>
                          </>
                        )}
                      </div>

                      {item.extensionMismatch && (
                        <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            Extension does not match magic bytes ({item.signatureLabel})
                          </span>
                        </p>
                      )}

                      {item.status === 'error' && item.errorMessage && (
                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                          {item.errorMessage}
                        </p>
                      )}

                      {item.status === 'processing' && (
                        <div className="mt-2 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-800">
                          <div
                            className="h-full rounded-full bg-violet-600 transition-all duration-150 dark:bg-violet-500"
                            style={{ width: `${clampedProgress}%` }}
                            role="progressbar"
                            aria-valuenow={clampedProgress}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-label={`Processing ${item.name}`}
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Status + Actions */}
                  <div
                    className="flex shrink-0 items-center justify-between gap-3 sm:justify-end"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <StatusLabel item={item} />

                    <div className="flex items-center gap-1.5">
                      {item.status === 'done' && item.outputBlob && (
                        <button
                          type="button"
                          onClick={() => handleDownload(item)}
                          aria-label={`Download ${item.outputFileName ?? item.name}`}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:border-violet-300 hover:text-violet-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-violet-500/50 dark:hover:text-violet-300 whitespace-nowrap"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Save</span>
                        </button>
                      )}

                      {item.status === 'error' && onRetry && (
                        <button
                          type="button"
                          onClick={() => onRetry(item.id)}
                          aria-label={`Retry ${item.name}`}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25 whitespace-nowrap"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Retry</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onRemove(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </div>
  );
}
