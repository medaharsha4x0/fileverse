import { useCallback, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, FolderOpen, SearchCode, Trash2, Upload, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { createDetectedFileEntry, formatBytes, getCategoryById } from '../data/tools';
import type { DetectedFileEntry, ToolCategoryId } from '../types';
import { ToolIcon } from './ToolIcon';

interface DropzoneProps {
  title?: string;
  subtitle?: string;
  accept?: string;
  filterCategory?: ToolCategoryId;
  compact?: boolean;
  onFilesSelected?: (entries: DetectedFileEntry[]) => void;
}

export function Dropzone({
  title = 'Drop files here to get started',
  subtitle = 'Select one or multiple files. Type and size are detected locally in your browser.',
  accept,
  compact = false,
  onFilesSelected,
}: DropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [entries, setEntries] = useState<DetectedFileEntry[]>([]);
  const dragDepthRef = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const processFiles = useCallback(
    (fileList: FileList | null) => {
      if (!fileList || fileList.length === 0) return;
      const incoming = Array.from(fileList).map(createDetectedFileEntry);
      setEntries((prev) => [...prev, ...incoming]);
      onFilesSelected?.(incoming);
    },
    [onFilesSelected],
  );

  const handleDragEnter = (event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current += 1;
    setIsDragging(true);
  };

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
  };

  const handleDragLeave = (event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragging(false);
    processFiles(event.dataTransfer.files);
  };

  const removeEntry = (id: string) => {
    setEntries((prev) => prev.filter((item) => item.id !== id));
  };

  const clearAll = () => {
    setEntries([]);
    if (inputRef.current) inputRef.current.value = '';
  };

  const openInspector = (entry: DetectedFileEntry) => {
    navigate('/inspector', { state: { files: [entry.file] } });
  };

  const openSuggestedRoute = (entry: DetectedFileEntry) => {
    navigate(entry.suggestedRoute, { state: { files: [entry.file] } });
  };

  const totalSize = entries.reduce((sum, item) => sum + item.size, 0);

  return (
    <div className="w-full">
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={accept}
        onChange={(e) => {
          processFiles(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
        aria-label="Choose files from your device"
      />

      <motion.div
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        animate={{ scale: isDragging ? 1.01 : 1 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className={`relative rounded-2xl border-2 border-dashed transition-colors ${
          compact ? 'px-6 py-8 sm:px-8 sm:py-10' : 'px-6 py-11 sm:px-10 sm:py-14'
        } ${
          isDragging
            ? 'border-violet-500 bg-violet-500/[0.06] dark:border-violet-400 dark:bg-violet-500/[0.1]'
            : 'border-zinc-300/90 bg-white subtle-card-shadow hover:border-violet-400/70 dark:border-zinc-700/90 dark:bg-[#13161F] dark:hover:border-violet-500/60'
        }`}
      >
        <div className="flex flex-col items-center text-center">
          <div
            className={`flex h-14 w-14 items-center justify-center rounded-2xl transition-colors ${
              isDragging
                ? 'bg-violet-600 text-white'
                : 'bg-violet-500/10 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400'
            }`}
          >
            <Upload className="h-6 w-6" />
          </div>

          <h2 className="mt-5 font-display text-lg font-semibold text-zinc-900 sm:text-xl dark:text-zinc-50">
            {isDragging ? 'Release to detect files locally' : title}
          </h2>
          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            {subtitle}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-violet-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-700 whitespace-nowrap shrink-0"
            >
              <FolderOpen className="h-4 w-4" />
              <span>Choose Files</span>
            </button>
          </div>

          <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400">
            PDF · Images · Video · Audio · ZIP · Any file format
          </p>
        </div>
      </motion.div>

      <AnimatePresence>
        {entries.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="mt-4 overflow-hidden rounded-2xl border border-zinc-200/80 bg-white subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200/70 px-5 py-3.5 dark:border-zinc-800">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                  {entries.length} {entries.length === 1 ? 'file' : 'files'} ready
                </span>
                <span className="text-zinc-400" aria-hidden="true">·</span>
                <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                  {formatBytes(totalSize)} total
                </span>
              </div>

              <div className="flex items-center gap-3">
                {entries.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      navigate('/inspector', {
                        state: { files: entries.map((item) => item.file) },
                      })
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-600 transition-colors hover:text-violet-700 dark:text-violet-400 dark:hover:text-violet-300"
                  >
                    <span>Inspect all</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={clearAll}
                  className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 transition-colors hover:text-rose-600 dark:text-zinc-400 dark:hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear</span>
                </button>
              </div>
            </div>

            <ul className="divide-y divide-zinc-200/60 dark:divide-zinc-800/80">
              {entries.map((entry) => {
                const cat = getCategoryById(entry.category);
                return (
                  <li
                    key={entry.id}
                    className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${cat.accentBg} ${cat.accentText}`}
                      >
                        <ToolIcon name={cat.iconName} className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                          {entry.name}
                        </p>
                        <p className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                          <span className="font-mono uppercase">
                            {entry.extension || 'bin'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {formatBytes(entry.size)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate max-w-[200px]">{entry.mimeType}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2 sm:pl-4">
                      <button
                        type="button"
                        onClick={() => openInspector(entry)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800 whitespace-nowrap"
                      >
                        <SearchCode className="h-3.5 w-3.5" />
                        <span>Inspect</span>
                      </button>

                      {entry.suggestedRoute !== '/inspector' && (
                        <button
                          type="button"
                          onClick={() => openSuggestedRoute(entry)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-violet-600 px-3 text-xs font-medium text-white transition-colors hover:bg-violet-700 whitespace-nowrap"
                        >
                          <span>Open {cat.shortName}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => removeEntry(entry.id)}
                        aria-label={`Remove ${entry.name}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
