import { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import type JSZip from 'jszip';
import {
  AlertTriangle,
  Archive,
  Download,
  File,
  Folder,
  FolderArchive,
  Heart,
  Loader2,
  Lock,
  PackageOpen,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { downloadBlob, FileDropzone, formatFileSize, getFileKey } from '../components/upload';
import { useApp } from '../context/AppContext';
import {
  createZipArchive,
  extractSingleZipEntry,
  inspectZipArchive,
  repackSafeZipEntries,
  type ArchiveEntryInfo,
} from '../services/archive/zipService';

const MAX_ARCHIVE_FILE_SIZE = 250 * 1024 * 1024;

export function ArchiveToolsPage() {
  const location = useLocation();
  const { isFavorite, toggleFavorite } = useApp();
  const fav = isFavorite('zip-creator');

  const [tab, setTab] = useState<'create' | 'extract'>(() =>
    location.hash === '#zip-extractor' ? 'extract' : 'create',
  );

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-3.5">
          <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
            <FolderArchive className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-display text-3xl font-bold tracking-[-0.025em] text-zinc-950 sm:text-4xl dark:text-white">
              Archive Converter
            </h1>
            <p className="mt-1 text-sm text-zinc-600 sm:text-[15px] dark:text-zinc-400">
              Create compressed ZIP archives or safely inspect and extract existing ZIP files with traversal checks.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
            <Lock className="h-3.5 w-3.5" />
            <span>Processed locally via JSZip</span>
          </p>
          <button
            type="button"
            onClick={() => toggleFavorite('zip-creator')}
            aria-label={fav ? 'Remove ZIP Creator from favorites' : 'Save ZIP Creator to favorites'}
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

      <div className="mt-8 inline-flex rounded-2xl bg-zinc-200/55 p-1.5 dark:bg-zinc-900">
        <button
          type="button"
          onClick={() => setTab('create')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
            tab === 'create'
              ? 'bg-white text-zinc-950 shadow-sm dark:bg-zinc-800 dark:text-white'
              : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
          }`}
        >
          <Archive className="h-4 w-4" />
          <span>Create ZIP</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('extract')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
            tab === 'extract'
              ? 'bg-white text-zinc-950 shadow-sm dark:bg-zinc-800 dark:text-white'
              : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
          }`}
        >
          <PackageOpen className="h-4 w-4" />
          <span>Inspect &amp; Extract ZIP</span>
        </button>
      </div>

      <div className="mt-7">{tab === 'create' ? <CreateZipPanel /> : <ExtractZipPanel />}</div>
    </div>
  );
}

function CreateZipPanel() {
  const [files, setFiles] = useState<File[]>([]);
  const [archiveName, setArchiveName] = useState('fileverse-archive');
  const [level, setLevel] = useState(6);
  const [isZipping, setIsZipping] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const totalSize = files.reduce((sum, f) => sum + f.size, 0);

  const handleCreate = async () => {
    if (files.length === 0) return;
    setIsZipping(true);
    setProgress(0);
    setError(null);
    try {
      const { blob } = await createZipArchive(files, level, (pct) => setProgress(pct));
      const cleanName = (archiveName.trim() || 'archive').replace(/[^a-zA-Z0-9._-]+/g, '-');
      downloadBlob(blob, cleanName.endsWith('.zip') ? cleanName : `${cleanName}.zip`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create ZIP archive.');
    } finally {
      setIsZipping(false);
    }
  };

  return (
    <div className="space-y-5">
      <FileDropzone
        maxFileSizeBytes={MAX_ARCHIVE_FILE_SIZE}
        existingFileKeys={new Set(files.map(getFileKey))}
        generateThumbnails={false}
        title="Add files to pack into a ZIP archive"
        subtitle="Select documents, images, audio, or any files to compress into a single downloadable .zip."
        onFilesValidated={(accepted) => {
          setFiles((prev) => [...prev, ...accepted.map((a) => a.file)]);
        }}
        compact={files.length > 0}
      />

      {files.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/70 px-5 py-4 dark:border-zinc-800">
            <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
              {files.length} {files.length === 1 ? 'file' : 'files'} ·{' '}
              <span className="font-mono text-xs font-normal text-zinc-500">
                {formatFileSize(totalSize)} uncompressed
              </span>
            </div>
            <button
              type="button"
              onClick={() => setFiles([])}
              className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-rose-600 dark:text-zinc-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear</span>
            </button>
          </div>

          <ul className="max-h-72 divide-y divide-zinc-100 overflow-y-auto dark:divide-zinc-800/80">
            {files.map((file, idx) => (
              <li key={`${file.name}-${idx}`} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
                <div className="flex min-w-0 items-center gap-2.5">
                  <File className="h-4 w-4 shrink-0 text-zinc-400" />
                  <span className="truncate text-zinc-900 dark:text-zinc-100">{file.name}</span>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="font-mono text-xs tabular-nums text-zinc-500">
                    {formatFileSize(file.size)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label={`Remove ${file.name}`}
                    className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-rose-600 dark:hover:bg-zinc-800"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="grid grid-cols-1 gap-4 border-t border-zinc-200/70 bg-zinc-50/70 p-5 sm:grid-cols-12 sm:items-end dark:border-zinc-800 dark:bg-zinc-900/40">
            <div className="sm:col-span-5">
              <label htmlFor="zip-name" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Archive filename
              </label>
              <input
                id="zip-name"
                type="text"
                value={archiveName}
                onChange={(e) => setArchiveName(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-900 focus:border-violet-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div className="sm:col-span-4">
              <label htmlFor="zip-level" className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Compression
              </label>
              <select
                id="zip-level"
                value={level}
                onChange={(e) => setLevel(Number(e.target.value))}
                className="mt-1 h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm text-zinc-900 focus:border-violet-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              >
                <option value={0}>Store (Fastest, no compression)</option>
                <option value={3}>Light (Level 3)</option>
                <option value={6}>Balanced (Level 6)</option>
                <option value={9}>Maximum (Level 9)</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <button
                type="button"
                disabled={isZipping}
                onClick={() => void handleCreate()}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60 whitespace-nowrap"
              >
                {isZipping ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span className="tabular-nums">{progress}%</span>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    <span>Create ZIP</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}
    </div>
  );
}

function ExtractZipPanel() {
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [zipRef, setZipRef] = useState<JSZip | null>(null);
  const [entries, setEntries] = useState<ArchiveEntryInfo[]>([]);
  const [unsafeCount, setUnsafeCount] = useState(0);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadZip = async (file: File) => {
    setError(null);
    setBusy(true);
    try {
      const inspected = await inspectZipArchive(file);
      setZipFile(file);
      setZipRef(inspected.zip);
      setEntries(inspected.entries);
      setUnsafeCount(inspected.unsafeCount);
      setSelectedIds(
        new Set(
          inspected.entries.filter((e) => !e.isDirectory && !e.unsafe).map((e) => e.id),
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read this ZIP archive.');
      setZipFile(null);
      setZipRef(null);
      setEntries([]);
    } finally {
      setBusy(false);
    }
  };

  const visibleEntries = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((e) => e.rawPath.toLowerCase().includes(q));
  }, [entries, filter]);

  const safeFiles = useMemo(() => entries.filter((e) => !e.isDirectory && !e.unsafe), [entries]);
  const selectedSafeEntries = useMemo(
    () => safeFiles.filter((e) => selectedIds.has(e.id)),
    [safeFiles, selectedIds],
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleDownloadSelected = async () => {
    if (!zipRef || selectedSafeEntries.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      if (selectedSafeEntries.length === 1) {
        const single = await extractSingleZipEntry(zipRef, selectedSafeEntries[0]);
        downloadBlob(single.blob, single.downloadName);
      } else {
        const cleanBlob = await repackSafeZipEntries(zipRef, selectedSafeEntries);
        const base = zipFile?.name.replace(/\.zip$/i, '') || 'archive';
        downloadBlob(cleanBlob, `${base}-selected-safe.zip`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Extraction failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadOne = async (entry: ArchiveEntryInfo) => {
    if (!zipRef) return;
    setError(null);
    try {
      const { blob, downloadName } = await extractSingleZipEntry(zipRef, entry);
      downloadBlob(blob, downloadName);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not extract file.');
    }
  };

  return (
    <div className="space-y-5">
      <FileDropzone
        accept=".zip,application/zip,application/x-zip-compressed"
        allowedFormats={['zip']}
        maxFileSizeBytes={MAX_ARCHIVE_FILE_SIZE}
        multiple={false}
        generateThumbnails={false}
        title="Drop a ZIP archive to inspect & extract"
        subtitle="Every file path is verified against directory traversal (../) and absolute paths before extraction."
        onFilesValidated={(accepted) => {
          if (accepted[0]) void loadZip(accepted[0].file);
        }}
        compact={entries.length > 0}
      />

      {error && (
        <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}

      {zipFile && entries.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
          <div className="flex flex-col gap-3 border-b border-zinc-200/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800">
            <div>
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {zipFile.name}
              </p>
              <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                <span className="tabular-nums">{safeFiles.length} safe files</span>
                <span aria-hidden="true">·</span>
                {unsafeCount > 0 ? (
                  <span className="inline-flex items-center gap-1 font-medium text-rose-600 dark:text-rose-400">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>{unsafeCount} unsafe path(s) blocked</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>All paths passed traversal check</span>
                  </span>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  placeholder="Filter paths..."
                  className="h-9 w-44 rounded-lg border border-zinc-200 bg-zinc-50 pl-8 pr-2.5 text-xs focus:border-violet-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900"
                />
              </div>

              <button
                type="button"
                disabled={busy || selectedSafeEntries.length === 0}
                onClick={() => void handleDownloadSelected()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-violet-600 px-3.5 text-xs font-semibold text-white hover:bg-violet-700 disabled:opacity-50 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>
                  {selectedSafeEntries.length === 1
                    ? 'Extract Selected (1)'
                    : `Download Selected (${selectedSafeEntries.length})`}
                </span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-4 border-b border-zinc-100 px-5 py-2 text-xs text-zinc-500 dark:border-zinc-800/80 dark:text-zinc-400">
            <button
              type="button"
              onClick={() => setSelectedIds(new Set(safeFiles.map((f) => f.id)))}
              className="font-medium text-violet-600 hover:underline dark:text-violet-400"
            >
              Select all safe
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              Select none
            </button>
          </div>

          <ul className="max-h-96 divide-y divide-zinc-100 overflow-y-auto dark:divide-zinc-800/80">
            {visibleEntries.map((entry) => (
              <li
                key={entry.id}
                className={`flex items-center justify-between gap-3 px-5 py-3 text-sm ${
                  entry.unsafe ? 'bg-rose-50/60 dark:bg-rose-500/10' : ''
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  {!entry.isDirectory && !entry.unsafe ? (
                    <input
                      type="checkbox"
                      checked={selectedIds.has(entry.id)}
                      onChange={() => toggleSelect(entry.id)}
                      aria-label={`Select ${entry.rawPath}`}
                      className="h-4 w-4 accent-violet-600"
                    />
                  ) : (
                    <span className="w-4 shrink-0" />
                  )}

                  {entry.unsafe ? (
                    <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                  ) : entry.isDirectory ? (
                    <Folder className="h-4 w-4 shrink-0 text-amber-500" />
                  ) : (
                    <File className="h-4 w-4 shrink-0 text-zinc-400" />
                  )}

                  <div className="min-w-0">
                    <p className="truncate font-mono text-xs text-zinc-900 dark:text-zinc-100">
                      {entry.rawPath}
                    </p>
                    {entry.unsafe && (
                      <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                        Blocked: {entry.unsafeReason}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  {!entry.isDirectory && (
                    <span className="font-mono text-xs tabular-nums text-zinc-500">
                      {formatFileSize(entry.uncompressedSize)}
                    </span>
                  )}
                  {!entry.isDirectory && !entry.unsafe && (
                    <button
                      type="button"
                      onClick={() => void handleDownloadOne(entry)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-zinc-200 px-2.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                    >
                      <Download className="h-3 w-3" />
                      <span>Save</span>
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
