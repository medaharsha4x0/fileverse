export type SupportedMagicFormat =
  | 'pdf'
  | 'png'
  | 'jpg'
  | 'gif'
  | 'webp'
  | 'zip'
  | 'mp4'
  | 'mp3'
  | 'wav'
  | 'unknown';

export type FileQueueStatus = 'queued' | 'processing' | 'done' | 'error';

export interface MagicDetectionResult {
  format: SupportedMagicFormat;
  mimeType: string;
  label: string;
  extension: string;
  signatureHex: string;
  confidence: 'magic' | 'browser' | 'unknown';
  extensionMismatch: boolean;
}

export interface QueuedFileItem {
  id: string;
  file: File;
  name: string;
  size: number;
  detectedMime: string;
  detectedFormat: SupportedMagicFormat;
  signatureLabel: string;
  signatureHex: string;
  extensionMismatch: boolean;
  confidence: 'magic' | 'browser' | 'unknown';
  thumbnailUrl?: string;
  status: FileQueueStatus;
  progress: number;
  errorMessage?: string;
  outputBlob?: Blob;
  outputFileName?: string;
  outputSize?: number;
}

export interface FileValidationError {
  id: string;
  fileName: string;
  fileSize: number;
  reason: 'format' | 'size' | 'empty' | 'duplicate' | 'max-files';
  message: string;
}

export interface ValidateFilesOptions {
  allowedFormats?: SupportedMagicFormat[];
  allowedMimeTypes?: string[];
  allowedExtensions?: string[];
  maxFileSizeBytes?: number;
  maxFiles?: number;
  currentFileCount?: number;
  existingFileKeys?: Set<string>;
  allowEmpty?: boolean;
  verifyMagicBytes?: boolean;
  generateThumbnails?: boolean;
}

export interface ValidateFilesResult {
  accepted: QueuedFileItem[];
  errors: FileValidationError[];
}

export const FORMAT_METADATA: Record<
  SupportedMagicFormat,
  { mimeType: string; label: string; extensions: string[] }
> = {
  pdf: { mimeType: 'application/pdf', label: 'PDF Document', extensions: ['pdf'] },
  png: { mimeType: 'image/png', label: 'PNG Image', extensions: ['png'] },
  jpg: { mimeType: 'image/jpeg', label: 'JPEG Image', extensions: ['jpg', 'jpeg', 'jpe', 'jfif'] },
  gif: { mimeType: 'image/gif', label: 'GIF Image', extensions: ['gif'] },
  webp: { mimeType: 'image/webp', label: 'WebP Image', extensions: ['webp'] },
  zip: { mimeType: 'application/zip', label: 'ZIP Archive', extensions: ['zip', 'docx', 'xlsx', 'pptx', 'epub', 'jar', 'odt'] },
  mp4: { mimeType: 'video/mp4', label: 'MP4 Video', extensions: ['mp4', 'm4v', 'm4a', 'mov'] },
  mp3: { mimeType: 'audio/mpeg', label: 'MP3 Audio', extensions: ['mp3'] },
  wav: { mimeType: 'audio/wav', label: 'WAV Audio', extensions: ['wav', 'wave'] },
  unknown: { mimeType: 'application/octet-stream', label: 'Binary / Unknown', extensions: [] },
};

export function getExtension(filename: string): string {
  const dotIndex = filename.lastIndexOf('.');
  if (dotIndex <= 0 || dotIndex === filename.length - 1) return '';
  return filename.slice(dotIndex + 1).toLowerCase();
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const k = 1024;
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), units.length - 1);
  const value = bytes / Math.pow(k, index);
  return `${value >= 100 || index === 0 ? Math.round(value) : value.toFixed(1)} ${units[index]}`;
}

export function getFileKey(file: File): string {
  return `${file.name}::${file.size}::${file.lastModified}`;
}

function bytesToHex(bytes: Uint8Array, length = 12): string {
  return Array.from(bytes.slice(0, length))
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join(' ');
}

function matchesSequence(bytes: Uint8Array, seq: number[], offset = 0): boolean {
  if (bytes.length < offset + seq.length) return false;
  for (let i = 0; i < seq.length; i += 1) {
    if (bytes[offset + i] !== seq[i]) return false;
  }
  return true;
}

function asciiAt(bytes: Uint8Array, offset: number, length: number): string {
  if (bytes.length < offset + length) return '';
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += String.fromCharCode(bytes[offset + i]);
  }
  return out;
}

/**
 * Checks whether bytes begin with a plausible MPEG Audio Layer III frame sync.
 * Guards against false positives on random 0xFF bytes by validating version,
 * layer (Layer III = 01), and bitrate/sample-rate reserved patterns.
 */
function hasMp3FrameSync(bytes: Uint8Array): boolean {
  if (bytes.length < 4) return false;
  const maxOffset = Math.min(bytes.length - 3, 4096);
  for (let i = 0; i < maxOffset; i += 1) {
    if (bytes[i] !== 0xff) continue;
    const b1 = bytes[i + 1];
    const b2 = bytes[i + 2];
    const frameSync = (b1 & 0xe0) === 0xe0;
    const mpegVersion = (b1 >> 3) & 0x03; // 01 is reserved
    const layer = (b1 >> 1) & 0x03; // 01 is Layer III
    const bitrateIdx = (b2 >> 4) & 0x0f; // 1111 is bad
    const sampleRateIdx = (b2 >> 2) & 0x03; // 11 is reserved
    if (
      frameSync &&
      mpegVersion !== 0x01 &&
      layer === 0x01 &&
      bitrateIdx !== 0x0f &&
      bitrateIdx !== 0x00 &&
      sampleRateIdx !== 0x03
    ) {
      return i === 0;
    }
  }
  return false;
}

/**
 * Detects file format from raw magic-byte header signatures.
 * Supports: PDF, PNG, JPG, GIF, WEBP, ZIP, MP4, MP3, WAV.
 */
export function detectFormatFromBytes(
  bytes: Uint8Array,
  fileName: string,
  browserMime = '',
): MagicDetectionResult {
  const ext = getExtension(fileName);
  const signatureHex = bytesToHex(bytes, 12);

  let detected: SupportedMagicFormat | null = null;
  let customLabel: string | undefined;
  let customMime: string | undefined;

  // PDF: %PDF (25 50 44 46)
  if (matchesSequence(bytes, [0x25, 0x50, 0x44, 0x46])) {
    detected = 'pdf';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  else if (matchesSequence(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    detected = 'png';
  }
  // JPG / JPEG: FF D8 FF
  else if (matchesSequence(bytes, [0xff, 0xd8, 0xff])) {
    detected = 'jpg';
  }
  // GIF: GIF87a or GIF89a
  else if (
    matchesSequence(bytes, [0x47, 0x49, 0x46, 0x38, 0x37, 0x61]) ||
    matchesSequence(bytes, [0x47, 0x49, 0x46, 0x38, 0x39, 0x61])
  ) {
    detected = 'gif';
  }
  // RIFF container: WEBP or WAV
  else if (asciiAt(bytes, 0, 4) === 'RIFF') {
    const formType = asciiAt(bytes, 8, 4);
    if (formType === 'WEBP') {
      detected = 'webp';
    } else if (formType === 'WAVE') {
      detected = 'wav';
    }
  }
  // ZIP: PK\x03\x04, PK\x05\x06 (empty), PK\x07\x08 (spanned)
  else if (
    matchesSequence(bytes, [0x50, 0x4b, 0x03, 0x04]) ||
    matchesSequence(bytes, [0x50, 0x4b, 0x05, 0x06]) ||
    matchesSequence(bytes, [0x50, 0x4b, 0x07, 0x08])
  ) {
    detected = 'zip';
  }
  // MP4 / ISO Base Media File Format: "ftyp" at offset 4
  else if (asciiAt(bytes, 4, 4) === 'ftyp') {
    const brand = asciiAt(bytes, 8, 4);
    detected = 'mp4';
    if (brand === 'M4A ') {
      customLabel = 'M4A / MP4 Audio Container';
      customMime = 'audio/mp4';
    } else if (brand === 'qt  ') {
      customLabel = 'QuickTime MOV / MP4 Container';
      customMime = 'video/quicktime';
    } else {
      customLabel = `MP4 Video (${brand.trim() || 'ftyp'})`;
    }
  }
  // MP3: ID3v2 header or MPEG Layer III frame sync
  else if (matchesSequence(bytes, [0x49, 0x44, 0x33]) || hasMp3FrameSync(bytes)) {
    detected = 'mp3';
  }

  if (detected) {
    const meta = FORMAT_METADATA[detected];
    const extensionMismatch =
      ext !== '' && !meta.extensions.includes(ext);

    return {
      format: detected,
      mimeType: customMime ?? meta.mimeType,
      label: customLabel ?? meta.label,
      extension: ext || meta.extensions[0] || '',
      signatureHex,
      confidence: 'magic',
      extensionMismatch,
    };
  }

  // Fallback for non-magic text/other formats reported by browser
  if (browserMime) {
    return {
      format: 'unknown',
      mimeType: browserMime,
      label: browserMime,
      extension: ext,
      signatureHex,
      confidence: 'browser',
      extensionMismatch: false,
    };
  }

  return {
    format: 'unknown',
    mimeType: 'application/octet-stream',
    label: 'Unrecognized header',
    extension: ext,
    signatureHex,
    confidence: 'unknown',
    extensionMismatch: false,
  };
}

export async function inspectFileMagicBytes(file: File): Promise<MagicDetectionResult> {
  const headerLength = Math.min(file.size, 64);
  const buffer = headerLength > 0 ? await file.slice(0, headerLength).arrayBuffer() : new ArrayBuffer(0);
  return detectFormatFromBytes(new Uint8Array(buffer), file.name, file.type);
}

let pdfWorkerConfigured = false;

async function renderPdfThumbnail(file: File): Promise<string | undefined> {
  try {
    const [pdfjsLib, workerModule] = await Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]);

    if (!pdfWorkerConfigured) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerModule.default;
      pdfWorkerConfigured = true;
    }

    const data = new Uint8Array(await file.arrayBuffer());
    const loadingTask = pdfjsLib.getDocument({
      data,
      disableFontFace: true,
      useSystemFonts: true,
    });
    const pdf = await loadingTask.promise;
    const page = await pdf.getPage(1);

    const baseViewport = page.getViewport({ scale: 1 });
    const targetWidth = 160;
    const scale = targetWidth / Math.max(baseViewport.width, 1);
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      pdf.cleanup();
      await loadingTask.destroy();
      return undefined;
    }

    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    const dataUrl = canvas.toDataURL('image/png');
    pdf.cleanup();
    await loadingTask.destroy();
    return dataUrl;
  } catch {
    return undefined;
  }
}

export async function generatePreviewThumbnail(
  file: File,
  detectedFormat: SupportedMagicFormat,
): Promise<string | undefined> {
  if (
    detectedFormat === 'png' ||
    detectedFormat === 'jpg' ||
    detectedFormat === 'gif' ||
    detectedFormat === 'webp' ||
    file.type.startsWith('image/')
  ) {
    return URL.createObjectURL(file);
  }

  if (detectedFormat === 'pdf') {
    return renderPdfThumbnail(file);
  }

  return undefined;
}

export function revokeThumbnailIfObjectUrl(url?: string) {
  if (url && url.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
}

function isFormatAllowed(
  file: File,
  detection: MagicDetectionResult,
  options: ValidateFilesOptions,
): boolean {
  const { allowedFormats, allowedMimeTypes, allowedExtensions } = options;
  const hasAnyConstraint =
    (allowedFormats && allowedFormats.length > 0) ||
    (allowedMimeTypes && allowedMimeTypes.length > 0) ||
    (allowedExtensions && allowedExtensions.length > 0);

  if (!hasAnyConstraint) return true;

  if (allowedFormats && allowedFormats.length > 0 && allowedFormats.includes(detection.format)) {
    return true;
  }

  if (allowedMimeTypes && allowedMimeTypes.length > 0) {
    const candidateMime = detection.mimeType.toLowerCase();
    const matched = allowedMimeTypes.some((pattern) => {
      const normalized = pattern.toLowerCase();
      if (normalized.endsWith('/*')) {
        return candidateMime.startsWith(normalized.slice(0, -1));
      }
      return candidateMime === normalized;
    });
    if (matched) return true;
  }

  // Only allow extension match when magic bytes did not contradict it
  if (
    allowedExtensions &&
    allowedExtensions.length > 0 &&
    detection.confidence !== 'magic'
  ) {
    const ext = getExtension(file.name);
    if (ext && allowedExtensions.map((e) => e.toLowerCase().replace(/^\./, '')).includes(ext)) {
      return true;
    }
  }

  return false;
}

function createError(
  file: File,
  reason: FileValidationError['reason'],
  message: string,
): FileValidationError {
  return {
    id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    fileName: file.name,
    fileSize: file.size,
    reason,
    message,
  };
}

export async function validateFiles(
  fileList: File[] | FileList,
  options: ValidateFilesOptions = {},
): Promise<ValidateFilesResult> {
  const {
    maxFileSizeBytes,
    maxFiles,
    currentFileCount = 0,
    existingFileKeys,
    allowEmpty = false,
    verifyMagicBytes = true,
    generateThumbnails = true,
  } = options;

  const incoming = Array.from(fileList);
  const accepted: QueuedFileItem[] = [];
  const errors: FileValidationError[] = [];
  const seenKeys = new Set(existingFileKeys ?? []);

  let runningCount = currentFileCount;

  for (const file of incoming) {
    if (maxFiles !== undefined && runningCount >= maxFiles) {
      errors.push(
        createError(
          file,
          'max-files',
          `Maximum of ${maxFiles} ${maxFiles === 1 ? 'file' : 'files'} reached. Remove a file to add "${file.name}".`,
        ),
      );
      continue;
    }

    if (!allowEmpty && file.size === 0) {
      errors.push(
        createError(file, 'empty', `"${file.name}" is empty (0 B) and cannot be processed.`),
      );
      continue;
    }

    if (maxFileSizeBytes !== undefined && file.size > maxFileSizeBytes) {
      errors.push(
        createError(
          file,
          'size',
          `"${file.name}" (${formatFileSize(file.size)}) exceeds the ${formatFileSize(maxFileSizeBytes)} limit.`,
        ),
      );
      continue;
    }

    const key = getFileKey(file);
    if (seenKeys.has(key)) {
      errors.push(
        createError(file, 'duplicate', `"${file.name}" is already in the queue.`),
      );
      continue;
    }

    const detection: MagicDetectionResult = verifyMagicBytes
      ? await inspectFileMagicBytes(file)
      : {
          format: 'unknown',
          mimeType: file.type || 'application/octet-stream',
          label: file.type || 'Browser-reported type',
          extension: getExtension(file.name),
          signatureHex: '',
          confidence: file.type ? 'browser' : 'unknown',
          extensionMismatch: false,
        };

    if (!isFormatAllowed(file, detection, options)) {
      const allowedList =
        options.allowedFormats?.map((f) => f.toUpperCase()).join(', ') ??
        options.allowedExtensions?.map((e) => e.toUpperCase()).join(', ') ??
        'supported formats';
      errors.push(
        createError(
          file,
          'format',
          `"${file.name}" was detected as ${detection.mimeType} (${detection.label}), which is not supported here. Allowed: ${allowedList}.`,
        ),
      );
      continue;
    }

    const thumbnailUrl = generateThumbnails
      ? await generatePreviewThumbnail(file, detection.format)
      : undefined;

    seenKeys.add(key);
    runningCount += 1;

    accepted.push({
      id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      file,
      name: file.name,
      size: file.size,
      detectedMime: detection.mimeType,
      detectedFormat: detection.format,
      signatureLabel: detection.label,
      signatureHex: detection.signatureHex,
      extensionMismatch: detection.extensionMismatch,
      confidence: detection.confidence,
      thumbnailUrl,
      status: 'queued',
      progress: 0,
    });
  }

  return { accepted, errors };
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
