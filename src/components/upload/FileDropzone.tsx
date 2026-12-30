import { useCallback, useRef, useState } from 'react';
import { AlertCircle, FolderOpen, Loader2, Upload, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  formatFileSize,
  validateFiles,
  type FileValidationError,
  type QueuedFileItem,
  type SupportedMagicFormat,
} from './fileValidation';

export interface FileDropzoneProps {
  accept?: string;
  allowedFormats?: SupportedMagicFormat[];
  allowedMimeTypes?: string[];
  allowedExtensions?: string[];
  maxFileSizeBytes?: number;
  maxFiles?: number;
  currentFileCount?: number;
  existingFileKeys?: Set<string>;
  multiple?: boolean;
  disabled?: boolean;
  allowEmpty?: boolean;
  verifyMagicBytes?: boolean;
  generateThumbnails?: boolean;
  title?: string;
  subtitle?: string;
  formatsHint?: string;
  compact?: boolean;
  onFilesValidated: (accepted: QueuedFileItem[], errors: FileValidationError[]) => void;
  onFilesError?: (errors: FileValidationError[]) => void;
}

export function FileDropzone({
  accept,
  allowedFormats,
  allowedMimeTypes,
  allowedExtensions,
  maxFileSizeBytes,
  maxFiles,
  currentFileCount = 0,
  existingFileKeys,
  multiple = true,
  disabled = false,
  allowEmpty = false,
  verifyMagicBytes = true,
  generateThumbnails = true,
  title = 'Drop files here to begin',
  subtitle = 'Drag and drop or browse from your device. Every file header is checked locally in your browser.',
  formatsHint,
  compact = false,
  onFilesValidated,
  onFilesError,
}: FileDropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [errors, setErrors] = useState<FileValidationError[]>([]);
  const dragDepthRef = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const computedHint =
    formatsHint ??
    [
      allowedFormats && allowedFormats.length > 0
        ? allowedFormats.map((f) => f.toUpperCase()).join(' · ')
        : 'All file formats',
      maxFileSizeBytes ? `Max ${formatFileSize(maxFileSizeBytes)} per file` : null,
      maxFiles ? `Up to ${maxFiles} ${maxFiles === 1 ? 'file' : 'files'}` : null,
    ]
      .filter(Boolean)
      .join(' · ');

  const processSelection = useCallback(
    async (fileList: FileList | null) => {
      if (!fileList || fileList.length === 0 || disabled) return;

      setIsValidating(true);
      try {
        const result = await validateFiles(fileList, {
          allowedFormats,
          allowedMimeTypes,
          allowedExtensions,
          maxFileSizeBytes,
          maxFiles,
          currentFileCount,
          existingFileKeys,
          allowEmpty,
          verifyMagicBytes,
          generateThumbnails,
        });

        setErrors(result.errors);
        if (result.errors.length > 0) {
          onFilesError?.(result.errors);
        }
        onFilesValidated(result.accepted, result.errors);
      } finally {
        setIsValidating(false);
      }
    },
    [
      disabled,
      allowedFormats,
      allowedMimeTypes,
      allowedExtensions,
      maxFileSizeBytes,
      maxFiles,
      currentFileCount,
      existingFileKeys,
      allowEmpty,
      verifyMagicBytes,
      generateThumbnails,
      onFilesValidated,
      onFilesError,
    ],
  );

  const handleDragEnter = (event: React.DragEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (disabled) return;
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
    if (disabled) return;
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
    if (disabled) return;
    void processSelection(event.dataTransfer.files);
  };

  const dismissError = (id: string) => {
    setErrors((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="w-full">
      <input
        ref={inputRef}
        type="file"
        multiple={multiple}
        accept={accept}
        disabled={disabled || isValidating}
        onChange={(event) => {
          void processSelection(event.target.files);
          event.target.value = '';
        }}
        className="hidden"
        aria-label="Browse files from your device"
      />

      <motion.div
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        animate={{ scale: isDragging ? 1.008 : 1 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className={`relative rounded-2xl border-2 border-dashed transition-colors ${
          compact ? 'px-6 py-8 sm:px-8 sm:py-9' : 'px-6 py-11 sm:px-10 sm:py-13'
        } ${
          disabled
            ? 'cursor-not-allowed border-zinc-200 bg-zinc-50 opacity-60 dark:border-zinc-800 dark:bg-zinc-900/50'
            : isDragging
              ? 'border-violet-500 bg-violet-500/[0.06] dark:border-violet-400 dark:bg-violet-500/[0.12]'
              : 'border-zinc-300/90 bg-white subtle-card-shadow hover:border-violet-400/75 dark:border-zinc-700/90 dark:bg-[#13161F] dark:hover:border-violet-500/60'
        }`}
      >
        <div className="flex flex-col items-center text-center">
          <div
            className={`flex h-13 w-13 items-center justify-center rounded-2xl transition-colors ${
              isDragging
                ? 'bg-violet-600 text-white'
                : 'bg-violet-500/10 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400'
            }`}
          >
            {isValidating ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : (
              <Upload className="h-6 w-6" />
            )}
          </div>

          <h3 className="mt-4 font-display text-lg font-semibold text-zinc-900 sm:text-xl dark:text-zinc-50">
            {isValidating
              ? 'Inspecting file headers...'
              : isDragging
                ? 'Release to add files'
                : title}
          </h3>
          <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            {subtitle}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              disabled={disabled || isValidating}
              onClick={() => inputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-violet-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <FolderOpen className="h-4 w-4" />
              <span>{multiple ? 'Browse Files' : 'Browse File'}</span>
            </button>
          </div>

          <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400">
            {computedHint}
          </p>
        </div>
      </motion.div>

      <AnimatePresence>
        {errors.length > 0 && (
          <motion.div
            role="alert"
            aria-live="polite"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="mt-3 overflow-hidden rounded-2xl border border-rose-200/90 bg-rose-50/85 dark:border-rose-500/30 dark:bg-rose-500/10"
          >
            <div className="flex items-center justify-between border-b border-rose-200/70 px-4 py-2.5 dark:border-rose-500/20">
              <div className="flex items-center gap-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span className="tabular-nums">
                  {errors.length} {errors.length === 1 ? 'file could' : 'files could'} not be added
                </span>
              </div>
              <button
                type="button"
                onClick={() => setErrors([])}
                className="text-xs font-medium text-rose-600 transition-colors hover:text-rose-800 dark:text-rose-300 dark:hover:text-rose-100"
              >
                Dismiss all
              </button>
            </div>
            <ul className="divide-y divide-rose-200/60 dark:divide-rose-500/15">
              {errors.map((err) => (
                <li
                  key={err.id}
                  className="flex items-start justify-between gap-3 px-4 py-2.5 text-xs text-rose-800 dark:text-rose-200"
                >
                  <p className="leading-relaxed">{err.message}</p>
                  <button
                    type="button"
                    onClick={() => dismissError(err.id)}
                    aria-label={`Dismiss error for ${err.fileName}`}
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-rose-500 transition-colors hover:bg-rose-200/60 hover:text-rose-800 dark:text-rose-300 dark:hover:bg-rose-500/20"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
