export type ProgressCallback = (percent: number, statusText?: string) => void;

export interface PdfPageThumbnail {
  sourceIndex: number; // 0-based original page index
  pageNumber: number; // 1-based original page number
  dataUrl: string;
  width: number;
  height: number;
}

let cachedPdfLib: Promise<typeof import('pdf-lib')> | null = null;
let cachedPdfJs: Promise<typeof import('pdfjs-dist')> | null = null;
let workerReady = false;

/**
 * Dynamically imports pdf-lib on demand so initial app bundle stays fast.
 */
export function loadPdfLib() {
  if (!cachedPdfLib) {
    cachedPdfLib = import('pdf-lib');
  }
  return cachedPdfLib;
}

/**
 * Dynamically imports pdfjs-dist and configures the local bundled worker.
 */
export async function loadPdfJs() {
  if (!cachedPdfJs) {
    cachedPdfJs = Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]).then(([pdfjsLib, workerMod]) => {
      if (!workerReady) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default;
        workerReady = true;
      }
      return pdfjsLib;
    });
  }
  return cachedPdfJs;
}

/**
 * Converts a CSS hex color (#RRGGBB or #RGB) to normalized 0..1 RGB values.
 */
export function hexToRgb01(hex: string): { r: number; g: number; b: number } {
  const cleaned = hex.replace('#', '').trim();
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : cleaned.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 0.39, g: 0.4, b: 0.95 };
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255,
  };
}

/**
 * Parses a human page range string (e.g. "1-3, 5, 7-9") into sorted unique 0-based indices.
 * Throws a descriptive error if the syntax is invalid or out of bounds.
 */
export function parsePageRanges(rangeInput: string, totalPages: number): number[] {
  const trimmed = rangeInput.trim();
  if (!trimmed) {
    throw new Error('Enter at least one page number or range (for example: 1-3, 5).');
  }

  const parts = trimmed.split(',').map((p) => p.trim()).filter(Boolean);
  const selected = new Set<number>();

  for (const part of parts) {
    if (part.includes('-')) {
      const bounds = part.split('-').map((b) => b.trim());
      if (bounds.length !== 2 || !bounds[0] || !bounds[1]) {
        throw new Error(`Invalid range "${part}". Use format like 1-3.`);
      }
      const start = Number(bounds[0]);
      const end = Number(bounds[1]);
      if (!Number.isInteger(start) || !Number.isInteger(end)) {
        throw new Error(`Range "${part}" must contain whole numbers.`);
      }
      if (start < 1 || end < 1 || start > totalPages || end > totalPages) {
        throw new Error(
          `Range "${part}" is out of bounds. This PDF has ${totalPages} ${totalPages === 1 ? 'page' : 'pages'}.`,
        );
      }
      const lo = Math.min(start, end);
      const hi = Math.max(start, end);
      for (let p = lo; p <= hi; p += 1) {
        selected.add(p - 1);
      }
    } else {
      const pageNum = Number(part);
      if (!Number.isInteger(pageNum) || pageNum < 1 || pageNum > totalPages) {
        throw new Error(
          `Page "${part}" is invalid. Enter numbers between 1 and ${totalPages}.`,
        );
      }
      selected.add(pageNum - 1);
    }
  }

  return Array.from(selected).sort((a, b) => a - b);
}

export function stripPdfExtension(filename: string): string {
  return filename.replace(/\.pdf$/i, '') || 'document';
}

/**
 * Renders every page of a PDF to PNG thumbnail data URLs using PDF.js.
 */
export async function renderPdfPagesToThumbnails(
  file: File,
  onProgress?: ProgressCallback,
  targetWidth = 220,
): Promise<{ pageCount: number; thumbnails: PdfPageThumbnail[] }> {
  onProgress?.(5, 'Loading PDF renderer...');
  const pdfjsLib = await loadPdfJs();
  const data = new Uint8Array(await file.arrayBuffer());

  const loadingTask = pdfjsLib.getDocument({
    data,
    disableFontFace: true,
    useSystemFonts: true,
  });

  const pdf = await loadingTask.promise;
  const pageCount = pdf.numPages;
  const thumbnails: PdfPageThumbnail[] = [];

  try {
    for (let i = 1; i <= pageCount; i += 1) {
      const page = await pdf.getPage(i);
      const baseViewport = page.getViewport({ scale: 1 });
      const scale = Math.min(1.5, Math.max(0.25, targetWidth / Math.max(baseViewport.width, 1)));
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const ctx = canvas.getContext('2d');

      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvas, canvasContext: ctx, viewport }).promise;
        thumbnails.push({
          sourceIndex: i - 1,
          pageNumber: i,
          dataUrl: canvas.toDataURL('image/jpeg', 0.82),
          width: baseViewport.width,
          height: baseViewport.height,
        });
      }

      onProgress?.(
        Math.round(10 + (i / pageCount) * 90),
        `Rendering thumbnail ${i} of ${pageCount}`,
      );
    }
  } finally {
    pdf.cleanup();
    await loadingTask.destroy();
  }

  return { pageCount, thumbnails };
}

export async function getPdfPageCount(file: File): Promise<number> {
  const { PDFDocument } = await loadPdfLib();
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  return doc.getPageCount();
}

export function pdfBytesToBlob(bytes: Uint8Array): Blob {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: 'application/pdf' });
}
