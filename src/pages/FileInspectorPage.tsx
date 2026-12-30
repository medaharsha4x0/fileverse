import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Binary,
  Braces,
  Check,
  Copy,
  FileDiff,
  FileSearch,
  Lock,
  QrCode,
} from 'lucide-react';
import {
  BatchDownloadBar,
  FileDropzone,
  FileQueue,
  formatFileSize,
  getFileKey,
  revokeThumbnailIfObjectUrl,
  validateFiles,
  type QueuedFileItem,
} from '../components/upload';
import {
  Base64ToolPanel,
  JsonFormatterPanel,
  QrCodeGeneratorPanel,
  TextDiffPanel,
} from '../components/utilities/UtilityPanels';

type UtilityTabId = 'inspector' | 'base64' | 'json' | 'qr' | 'diff';

const UTILITY_TABS: Array<{
  id: UtilityTabId;
  label: string;
  description: string;
  icon: typeof FileSearch;
}> = [
  {
    id: 'inspector',
    label: 'File & Hash',
    description:
      'Verify real magic-byte MIME types, preview thumbnails, compute SHA-256 checksums, and export JSON reports.',
    icon: FileSearch,
  },
  {
    id: 'base64',
    label: 'Base64',
    description:
      'UTF-8 safe Base64 encoding and decoding, plus file-to-data-URL conversion strictly inside your browser.',
    icon: Binary,
  },
  {
    id: 'json',
    label: 'JSON',
    description:
      'Validate syntax, inspect structure, format with 2 or 4 spaces, minify, and download clean JSON.',
    icon: Braces,
  },
  {
    id: 'qr',
    label: 'QR Code',
    description:
      'Generate crisp PNG and SVG QR codes with custom colors, quiet zone, and error correction levels.',
    icon: QrCode,
  },
  {
    id: 'diff',
    label: 'Text Diff',
    description:
      'Compare two text snippets line by line with inline and side-by-side views.',
    icon: FileDiff,
  },
];

function parseTabFromHash(hash: string): UtilityTabId {
  const clean = hash.replace(/^#/, '').toLowerCase();
  if (clean === 'base64' || clean === 'json' || clean === 'qr' || clean === 'diff') {
    return clean;
  }
  return 'inspector';
}

const MAX_INSPECT_FILE_SIZE = 200 * 1024 * 1024; // 200 MB per file

interface InspectionDetails {
  sha256: string;
  hexPreview: string;
  asciiPreview: string;
  lastModifiedIso: string;
  imageWidth?: number;
  imageHeight?: number;
  mediaDuration?: number;
  mediaWidth?: number;
  mediaHeight?: number;
  textPreview?: string;
  textStats?: { lines: number; words: number; chars: number };
}

function formatHexAndAscii(bytes: Uint8Array): { hexPreview: string; asciiPreview: string } {
  const slice = bytes.slice(0, 64);
  const rows: string[] = [];
  const asciiRows: string[] = [];
  for (let i = 0; i < slice.length; i += 16) {
    const row = slice.slice(i, i + 16);
    rows.push(
      Array.from(row)
        .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
        .join(' '),
    );
    asciiRows.push(
      Array.from(row)
        .map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.'))
        .join(''),
    );
  }
  return {
    hexPreview: rows.join('\n'),
    asciiPreview: asciiRows.join('\n'),
  };
}

function isLikelyTextFile(file: File): boolean {
  if (file.type.startsWith('text/')) return true;
  const dot = file.name.lastIndexOf('.');
  const ext = dot > 0 ? file.name.slice(dot + 1).toLowerCase() : '';
  return [
    'txt',
    'md',
    'json',
    'csv',
    'xml',
    'html',
    'css',
    'js',
    'ts',
    'tsx',
    'jsx',
    'svg',
    'yml',
    'yaml',
    'log',
    'ini',
  ].includes(ext);
}

function formatDuration(seconds: number): string {
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

async function computeSha256(buffer: ArrayBuffer): Promise<string> {
  if (!crypto?.subtle) {
    return 'Web Crypto unavailable in this browser context';
  }
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function FileInspectorPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<UtilityTabId>(() => parseTabFromHash(location.hash));
  const [queue, setQueue] = useState<QueuedFileItem[]>([]);
  const [detailsMap, setDetailsMap] = useState<Record<string, InspectionDetails>>({});
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [copiedHash, setCopiedHash] = useState(false);

  useEffect(() => {
    setActiveTab(parseTabFromHash(location.hash));
  }, [location.hash]);

  const selectTab = (tab: UtilityTabId) => {
    setActiveTab(tab);
    navigate({ pathname: location.pathname, hash: tab === 'inspector' ? '' : `#${tab}` }, { replace: true });
  };

  const queueRef = useRef<QueuedFileItem[]>([]);
  queueRef.current = queue;
  const handledRouteFilesRef = useRef(false);

  useEffect(() => {
    return () => {
      queueRef.current.forEach((item) => revokeThumbnailIfObjectUrl(item.thumbnailUrl));
    };
  }, []);

  const existingFileKeys = useMemo(
    () => new Set(queue.map((item) => getFileKey(item.file))),
    [queue],
  );

  const updateItem = useCallback((id: string, patch: Partial<QueuedFileItem>) => {
    setQueue((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }, []);

  const processItem = useCallback(
    async (item: QueuedFileItem) => {
      updateItem(item.id, { status: 'processing', progress: 15, errorMessage: undefined });

      try {
        const headerBuffer = await item.file.slice(0, 64).arrayBuffer();
        const { hexPreview, asciiPreview } = formatHexAndAscii(new Uint8Array(headerBuffer));
        updateItem(item.id, { progress: 35 });

        let sha256 = 'Skipped for files over 150 MB to preserve browser memory';
        if (item.file.size <= 150 * 1024 * 1024) {
          const fullBuffer = await item.file.arrayBuffer();
          sha256 = await computeSha256(fullBuffer);
        }
        updateItem(item.id, { progress: 70 });

        const details: InspectionDetails = {
          sha256,
          hexPreview,
          asciiPreview,
          lastModifiedIso: new Date(item.file.lastModified).toISOString(),
        };

        if (item.detectedMime.startsWith('image/')) {
          const tempUrl = URL.createObjectURL(item.file);
          await new Promise<void>((resolve) => {
            const img = new Image();
            img.onload = () => {
              details.imageWidth = img.naturalWidth;
              details.imageHeight = img.naturalHeight;
              URL.revokeObjectURL(tempUrl);
              resolve();
            };
            img.onerror = () => {
              URL.revokeObjectURL(tempUrl);
              resolve();
            };
            img.src = tempUrl;
          });
        } else if (
          item.detectedMime.startsWith('video/') ||
          item.detectedMime.startsWith('audio/')
        ) {
          const tempUrl = URL.createObjectURL(item.file);
          await new Promise<void>((resolve) => {
            const el = document.createElement(
              item.detectedMime.startsWith('video/') ? 'video' : 'audio',
            );
            el.preload = 'metadata';
            const done = () => {
              URL.revokeObjectURL(tempUrl);
              resolve();
            };
            el.onloadedmetadata = () => {
              if (Number.isFinite(el.duration)) details.mediaDuration = el.duration;
              if (el instanceof HTMLVideoElement && el.videoWidth > 0) {
                details.mediaWidth = el.videoWidth;
                details.mediaHeight = el.videoHeight;
              }
              done();
            };
            el.onerror = done;
            el.src = tempUrl;
          });
        }

        if (isLikelyTextFile(item.file) && item.file.size <= 5 * 1024 * 1024) {
          const text = await item.file.text();
          const lines = text.length === 0 ? 0 : text.split(/\r?\n/).length;
          const words = text.trim().length === 0 ? 0 : text.trim().split(/\s+/).length;
          details.textStats = { lines, words, chars: text.length };
          details.textPreview = text.slice(0, 1200);
        }

        updateItem(item.id, { progress: 92 });

        const reportPayload = {
          fileName: item.name,
          sizeBytes: item.size,
          detectedMime: item.detectedMime,
          detectedFormat: item.detectedFormat,
          signatureLabel: item.signatureLabel,
          signatureHex: item.signatureHex,
          extensionMismatch: item.extensionMismatch,
          lastModified: details.lastModifiedIso,
          sha256: details.sha256,
          imageDimensions:
            details.imageWidth && details.imageHeight
              ? { width: details.imageWidth, height: details.imageHeight }
              : undefined,
          mediaMetadata:
            details.mediaDuration !== undefined
              ? {
                  durationSeconds: Number(details.mediaDuration.toFixed(2)),
                  width: details.mediaWidth,
                  height: details.mediaHeight,
                }
              : undefined,
          textStats: details.textStats,
          headerHexFirst64Bytes: details.hexPreview,
        };

        const reportBlob = new Blob([JSON.stringify(reportPayload, null, 2)], {
          type: 'application/json',
        });

        setDetailsMap((prev) => ({ ...prev, [item.id]: details }));
        updateItem(item.id, {
          status: 'done',
          progress: 100,
          outputBlob: reportBlob,
          outputFileName: `${item.name}.inspect.json`,
          outputSize: reportBlob.size,
        });
      } catch (err) {
        updateItem(item.id, {
          status: 'error',
          progress: 0,
          errorMessage:
            err instanceof Error ? err.message : 'Unable to read this file in the browser.',
        });
      }
    },
    [updateItem],
  );

  const enqueueAccepted = useCallback(
    (accepted: QueuedFileItem[]) => {
      if (accepted.length === 0) return;
      setQueue((prev) => [...prev, ...accepted]);
      setSelectedId((prev) => prev ?? accepted[0].id);
      accepted.forEach((item) => {
        void processItem(item);
      });
    },
    [processItem],
  );

  useEffect(() => {
    if (handledRouteFilesRef.current) return;
    const routedFiles = (location.state as { files?: File[] } | null)?.files;
    if (!routedFiles || routedFiles.length === 0) return;
    handledRouteFilesRef.current = true;

    void validateFiles(routedFiles, {
      maxFileSizeBytes: MAX_INSPECT_FILE_SIZE,
      verifyMagicBytes: true,
      generateThumbnails: true,
    }).then((result) => {
      enqueueAccepted(result.accepted);
    });
  }, [location.state, enqueueAccepted]);

  const handleRemove = useCallback((id: string) => {
    setQueue((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) revokeThumbnailIfObjectUrl(target.thumbnailUrl);
      const next = prev.filter((item) => item.id !== id);
      setSelectedId((curr) => (curr === id ? next[0]?.id ?? null : curr));
      return next;
    });
    setDetailsMap((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  }, []);

  const handleRetry = useCallback(
    (id: string) => {
      const target = queueRef.current.find((item) => item.id === id);
      if (target) {
        void processItem(target);
      }
    },
    [processItem],
  );

  const handleClearAll = useCallback(() => {
    queueRef.current.forEach((item) => revokeThumbnailIfObjectUrl(item.thumbnailUrl));
    setQueue([]);
    setDetailsMap({});
    setSelectedId(null);
  }, []);

  const selectedItem = queue.find((item) => item.id === selectedId) ?? queue[0] ?? null;
  const selectedDetails = selectedItem ? detailsMap[selectedItem.id] : undefined;

  const copyHash = async (hash: string) => {
    try {
      await navigator.clipboard.writeText(hash);
      setCopiedHash(true);
      window.setTimeout(() => setCopiedHash(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const activeTabMeta = UTILITY_TABS.find((t) => t.id === activeTab) ?? UTILITY_TABS[0];

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-[-0.025em] text-zinc-950 sm:text-4xl dark:text-white">
            File Inspector &amp; Utilities
          </h1>
          <p className="mt-2 max-w-2xl text-[15px] text-zinc-600 dark:text-zinc-400">
            {activeTabMeta.description}
          </p>
        </div>
        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 whitespace-nowrap shrink-0">
          <Lock className="h-3.5 w-3.5" />
          <span>100% live locally · Zero uploads</span>
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Utility tools"
        className="mt-7 flex gap-1.5 overflow-x-auto rounded-2xl border border-zinc-200/80 bg-zinc-100/80 p-1.5 dark:border-zinc-800 dark:bg-zinc-900/70"
      >
        {UTILITY_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => selectTab(tab.id)}
              className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-white text-zinc-950 shadow-xs dark:bg-[#13161F] dark:text-white'
                  : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <Icon className={`h-4 w-4 ${isActive ? 'text-violet-600 dark:text-violet-400' : ''}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-6 space-y-5">
        {activeTab === 'base64' && <Base64ToolPanel />}
        {activeTab === 'json' && <JsonFormatterPanel />}
        {activeTab === 'qr' && <QrCodeGeneratorPanel />}
        {activeTab === 'diff' && <TextDiffPanel />}

        {activeTab === 'inspector' && (
          <>
        <FileDropzone
          maxFileSizeBytes={MAX_INSPECT_FILE_SIZE}
          maxFiles={25}
          currentFileCount={queue.length}
          existingFileKeys={existingFileKeys}
          title="Drop any files to inspect & verify headers"
          subtitle="Magic bytes are inspected for PDF, PNG, JPG, GIF, WEBP, ZIP, MP4, MP3, and WAV. Files stay strictly in memory."
          formatsHint={`Any format · Magic-byte verified · Max ${formatFileSize(MAX_INSPECT_FILE_SIZE)} per file`}
          onFilesValidated={(accepted) => enqueueAccepted(accepted)}
        />

        {queue.length > 0 ? (
          <>
            <FileQueue
              items={queue}
              selectedId={selectedItem?.id ?? null}
              onSelect={(item) => setSelectedId(item.id)}
              onRemove={handleRemove}
              onRetry={handleRetry}
              onClearAll={handleClearAll}
              title="Inspection Queue"
            />

            <BatchDownloadBar
              items={queue}
              zipFileName="fileverse-inspection-reports.zip"
            />
          </>
        ) : (
          <div className="rounded-2xl border border-zinc-200/80 bg-white px-6 py-16 text-center dark:border-zinc-800 dark:bg-[#13161F]">
            <FileSearch className="mx-auto h-10 w-10 text-zinc-300 dark:text-zinc-600" />
            <h2 className="mt-4 font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              No files in queue
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-zinc-500 dark:text-zinc-400">
              Drop one or multiple files above to detect real MIME signatures, generate previews, compute SHA-256 hashes, and download reports as a single ZIP.
            </p>
          </div>
        )}

        {/* Selected File Detail Panel */}
        {selectedItem && selectedDetails && (
          <div className="space-y-5 pt-2">
            <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
              <div className="border-b border-zinc-200/70 px-6 py-4 dark:border-zinc-800">
                <h2 className="truncate font-display text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                  {selectedItem.name}
                </h2>
                <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                  Detected header: {selectedItem.signatureLabel}
                  {selectedItem.extensionMismatch
                    ? ' · Extension mismatch detected'
                    : ''}
                </p>
              </div>

              <dl className="grid grid-cols-1 divide-y divide-zinc-100 sm:grid-cols-2 sm:divide-y-0 dark:divide-zinc-800">
                <div className="border-zinc-100 px-6 py-4 sm:border-b sm:border-r dark:border-zinc-800">
                  <dt className="text-xs font-medium text-zinc-500 dark:text-zinc-400">File Size</dt>
                  <dd className="mt-1 font-mono text-sm font-medium tabular-nums text-zinc-900 dark:text-zinc-100">
                    {formatFileSize(selectedItem.size)} ({selectedItem.size.toLocaleString()} bytes)
                  </dd>
                </div>
                <div className="border-zinc-100 px-6 py-4 sm:border-b dark:border-zinc-800">
                  <dt className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    Detected MIME Type
                  </dt>
                  <dd className="mt-1 font-mono text-sm text-zinc-900 dark:text-zinc-100">
                    {selectedItem.detectedMime}
                  </dd>
                </div>
                <div className="border-zinc-100 px-6 py-4 sm:border-r dark:border-zinc-800">
                  <dt className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    Detection Source
                  </dt>
                  <dd className="mt-1 text-sm text-zinc-900 dark:text-zinc-100">
                    {selectedItem.confidence === 'magic'
                      ? 'Magic-byte header verification'
                      : selectedItem.confidence === 'browser'
                        ? 'Browser-reported MIME type'
                        : 'Unrecognized binary header'}
                  </dd>
                </div>
                <div className="px-6 py-4">
                  <dt className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    Last Modified
                  </dt>
                  <dd className="mt-1 font-mono text-sm tabular-nums text-zinc-900 dark:text-zinc-100">
                    {new Date(selectedItem.file.lastModified).toLocaleString()}
                  </dd>
                </div>

                {selectedDetails.imageWidth && selectedDetails.imageHeight && (
                  <div className="border-t border-zinc-100 px-6 py-4 sm:col-span-2 dark:border-zinc-800">
                    <dt className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      Image Dimensions
                    </dt>
                    <dd className="mt-1 font-mono text-sm tabular-nums text-zinc-900 dark:text-zinc-100">
                      {selectedDetails.imageWidth} × {selectedDetails.imageHeight} px · Ratio{' '}
                      {(selectedDetails.imageWidth / selectedDetails.imageHeight).toFixed(2)}:1
                    </dd>
                  </div>
                )}

                {selectedDetails.mediaDuration !== undefined && (
                  <div className="border-t border-zinc-100 px-6 py-4 sm:col-span-2 dark:border-zinc-800">
                    <dt className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      Media Metadata
                    </dt>
                    <dd className="mt-1 font-mono text-sm tabular-nums text-zinc-900 dark:text-zinc-100">
                      Duration {formatDuration(selectedDetails.mediaDuration)}
                      {selectedDetails.mediaWidth && selectedDetails.mediaHeight
                        ? ` · ${selectedDetails.mediaWidth} × ${selectedDetails.mediaHeight} px`
                        : ''}
                    </dd>
                  </div>
                )}

                {selectedDetails.textStats && (
                  <div className="border-t border-zinc-100 px-6 py-4 sm:col-span-2 dark:border-zinc-800">
                    <dt className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                      Text Statistics
                    </dt>
                    <dd className="mt-1 font-mono text-sm tabular-nums text-zinc-900 dark:text-zinc-100">
                      {selectedDetails.textStats.lines.toLocaleString()} lines ·{' '}
                      {selectedDetails.textStats.words.toLocaleString()} words ·{' '}
                      {selectedDetails.textStats.chars.toLocaleString()} characters
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  SHA-256 Checksum
                </h3>
                <button
                  type="button"
                  onClick={() => void copyHash(selectedDetails.sha256)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                >
                  {copiedHash ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <p className="mt-3 break-all rounded-xl bg-zinc-50 px-4 py-3 font-mono text-xs text-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-200">
                {selectedDetails.sha256}
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
              <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Magic-Byte Header (First 64 bytes)
              </h3>
              <div className="mt-3 grid grid-cols-1 gap-4 overflow-x-auto rounded-xl bg-zinc-50 p-4 font-mono text-xs leading-relaxed text-zinc-700 md:grid-cols-12 dark:bg-zinc-900/90 dark:text-zinc-300">
                <pre className="md:col-span-8">{selectedDetails.hexPreview || 'Empty file'}</pre>
                <pre className="border-t border-zinc-200 pt-3 text-zinc-500 md:col-span-4 md:border-l md:border-t-0 md:pl-4 md:pt-0 dark:border-zinc-800 dark:text-zinc-400">
                  {selectedDetails.asciiPreview}
                </pre>
              </div>
            </div>

            {selectedDetails.textPreview !== undefined && (
              <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
                <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Text Preview (first 1,200 characters)
                </h3>
                <pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-zinc-50 p-4 font-mono text-xs leading-relaxed text-zinc-700 dark:bg-zinc-900/90 dark:text-zinc-300">
                  {selectedDetails.textPreview}
                </pre>
              </div>
            )}
          </div>
        )}
          </>
        )}
      </div>
    </div>
  );
}
