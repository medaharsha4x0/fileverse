import { useEffect, useRef, useState } from 'react';
import { Archive, ChevronDown, Download, Loader2 } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { downloadBlob, formatFileSize, type QueuedFileItem } from './fileValidation';

export interface BatchDownloadBarProps {
  items: QueuedFileItem[];
  zipFileName?: string;
  onDownloadItem?: (item: QueuedFileItem) => void;
}

function deduplicateFilename(rawName: string, usedNames: Map<string, number>): string {
  const sanitized = rawName.trim() || 'file';
  const currentCount = usedNames.get(sanitized);
  if (currentCount === undefined) {
    usedNames.set(sanitized, 1);
    return sanitized;
  }

  const dotIdx = sanitized.lastIndexOf('.');
  const base = dotIdx > 0 ? sanitized.slice(0, dotIdx) : sanitized;
  const ext = dotIdx > 0 ? sanitized.slice(dotIdx) : '';

  let next = currentCount + 1;
  let candidate = `${base} (${next})${ext}`;
  while (usedNames.has(candidate)) {
    next += 1;
    candidate = `${base} (${next})${ext}`;
  }
  usedNames.set(sanitized, next);
  usedNames.set(candidate, 1);
  return candidate;
}

export function BatchDownloadBar({
  items,
  zipFileName = 'fileverse-batch.zip',
  onDownloadItem,
}: BatchDownloadBarProps) {
  const [isZipping, setIsZipping] = useState(false);
  const [zipProgress, setZipProgress] = useState(0);
  const [zipError, setZipError] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const completedItems = items.filter(
    (item): item is QueuedFileItem & { outputBlob: Blob } =>
      item.status === 'done' && item.outputBlob instanceof Blob,
  );

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [menuOpen]);

  if (completedItems.length === 0) return null;

  const totalOutputBytes = completedItems.reduce(
    (sum, item) => sum + (item.outputSize ?? item.outputBlob.size),
    0,
  );
  const totalInputBytes = completedItems.reduce((sum, item) => sum + item.size, 0);
  const savedBytes = totalInputBytes - totalOutputBytes;
  const savedPct =
    totalInputBytes > 0 && savedBytes > 0
      ? Math.round((savedBytes / totalInputBytes) * 100)
      : null;

  const handleSingleDownload = (item: QueuedFileItem & { outputBlob: Blob }) => {
    if (onDownloadItem) {
      onDownloadItem(item);
    } else {
      downloadBlob(item.outputBlob, item.outputFileName ?? item.name);
    }
    setMenuOpen(false);
  };

  const handleDownloadZip = async () => {
    if (isZipping || completedItems.length === 0) return;
    setZipError(null);
    setZipProgress(0);
    setIsZipping(true);

    try {
      const { default: JSZip } = await import('jszip');
      const zip = new JSZip();
      const usedNames = new Map<string, number>();

      for (const item of completedItems) {
        const entryName = deduplicateFilename(item.outputFileName ?? item.name, usedNames);
        zip.file(entryName, item.outputBlob);
      }

      const zipBlob = await zip.generateAsync(
        { type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } },
        (metadata) => {
          setZipProgress(Math.round(metadata.percent));
        },
      );

      downloadBlob(zipBlob, zipFileName);
    } catch (err) {
      setZipError(
        err instanceof Error
          ? `Could not create ZIP archive: ${err.message}`
          : 'Could not create ZIP archive in the browser.',
      );
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <div className="rounded-2xl border border-zinc-200/80 bg-white px-5 py-4 subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
            {completedItems.length} {completedItems.length === 1 ? 'file' : 'files'} ready to download
          </p>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
            Total output: <span className="font-mono">{formatFileSize(totalOutputBytes)}</span>
            {savedPct !== null && savedPct > 0 && ` · ${savedPct}% smaller than input`}
            {isZipping && ` · Packing ZIP ${zipProgress}%`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {completedItems.length === 1 ? (
            <button
              type="button"
              onClick={() => handleSingleDownload(completedItems[0])}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>Download File</span>
            </button>
          ) : (
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap"
              >
                <Download className="h-4 w-4" />
                <span>Individual Files</span>
                <ChevronDown
                  className={`h-4 w-4 text-zinc-400 transition-transform ${menuOpen ? 'rotate-180' : ''}`}
                />
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    role="menu"
                    initial={{ opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute bottom-12 left-0 z-30 w-72 overflow-hidden rounded-2xl border border-zinc-200/90 bg-white p-1.5 shadow-xl sm:bottom-auto sm:left-auto sm:right-0 sm:top-12 dark:border-zinc-700 dark:bg-[#171B26]"
                  >
                    <div className="max-h-60 overflow-y-auto">
                      {completedItems.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          role="menuitem"
                          onClick={() => handleSingleDownload(item)}
                          className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-xs transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800"
                        >
                          <span className="truncate font-medium text-zinc-800 dark:text-zinc-100">
                            {item.outputFileName ?? item.name}
                          </span>
                          <span className="shrink-0 font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                            {formatFileSize(item.outputSize ?? item.outputBlob.size)}
                          </span>
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          <button
            type="button"
            disabled={isZipping}
            onClick={() => void handleDownloadZip()}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-70 whitespace-nowrap"
          >
            {isZipping ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="tabular-nums">Creating ZIP ({zipProgress}%)</span>
              </>
            ) : (
              <>
                <Archive className="h-4 w-4" />
                <span>Download All as ZIP</span>
              </>
            )}
          </button>
        </div>
      </div>

      {zipError && (
        <p role="alert" className="mt-3 text-xs font-medium text-rose-600 dark:text-rose-400">
          {zipError}
        </p>
      )}
    </div>
  );
}
