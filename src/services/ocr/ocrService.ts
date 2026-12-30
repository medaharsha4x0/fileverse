import { loadPdfJs } from '../pdf/pdfLoader';

export type OcrLanguageCode = 'eng' | 'spa' | 'fra' | 'hin' | 'deu';

export interface OcrLanguageOption {
  code: OcrLanguageCode;
  label: string;
  nativeLabel: string;
}

export const OCR_LANGUAGES: OcrLanguageOption[] = [
  { code: 'eng', label: 'English', nativeLabel: 'English' },
  { code: 'spa', label: 'Spanish', nativeLabel: 'Español' },
  { code: 'fra', label: 'French', nativeLabel: 'Français' },
  { code: 'hin', label: 'Hindi', nativeLabel: 'हिन्दी' },
  { code: 'deu', label: 'German', nativeLabel: 'Deutsch' },
];

export interface OcrPageResult {
  pageNumber: number;
  text: string;
  confidence: number;
}

export interface OcrProgressUpdate {
  percent: number;
  status: string;
}

function normalizeTesseractStatus(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.includes('loading tesseract core')) return 'Loading OCR core...';
  if (lower.includes('initializing tesseract')) return 'Initializing OCR engine...';
  if (lower.includes('loading language')) return 'Loading language pack...';
  if (lower.includes('initializing api')) return 'Preparing recognition...';
  if (lower.includes('recognizing text')) return 'Recognizing text...';
  return raw || 'Processing...';
}

async function renderPdfPagesAsBlobs(
  file: File,
  onProgress?: (update: OcrProgressUpdate) => void,
): Promise<Blob[]> {
  onProgress?.({ percent: 3, status: 'Loading PDF renderer...' });
  const pdfjsLib = await loadPdfJs();
  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjsLib.getDocument({ data });
  const pdf = await loadingTask.promise;
  const pageBlobs: Blob[] = [];

  try {
    for (let i = 1; i <= pdf.numPages; i += 1) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 2.0 });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Could not initialize canvas for PDF page OCR.');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas, canvasContext: ctx, viewport }).promise;

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (res) => (res ? resolve(res) : reject(new Error(`Failed to rasterize page ${i}.`))),
          'image/png',
        );
      });
      pageBlobs.push(blob);
      onProgress?.({
        percent: Math.round(3 + (i / pdf.numPages) * 12),
        status: `Rendered PDF page ${i} of ${pdf.numPages}`,
      });
    }
  } finally {
    pdf.cleanup();
    await loadingTask.destroy();
  }

  return pageBlobs;
}

/**
 * Extracts text from an image (PNG/JPG/WEBP) or PDF file using Tesseract.js
 * dynamically loaded on demand.
 */
export async function runOcrExtraction(
  file: File,
  language: OcrLanguageCode,
  onProgress?: (update: OcrProgressUpdate) => void,
): Promise<{ pages: OcrPageResult[]; fullText: string; avgConfidence: number }> {
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  const sources: (File | Blob)[] = isPdf
    ? await renderPdfPagesAsBlobs(file, onProgress)
    : [file];

  onProgress?.({ percent: isPdf ? 16 : 5, status: 'Loading Tesseract OCR engine...' });
  const { createWorker } = await import('tesseract.js');

  const totalPages = sources.length;
  let currentPageIndex = 0;

  const worker = await createWorker(language, 1, {
    logger: (msg) => {
      if (typeof msg.progress === 'number') {
        const baseOffset = isPdf ? 18 : 8;
        const span = 100 - baseOffset;
        const pageProgress = (currentPageIndex + msg.progress) / Math.max(1, totalPages);
        const pct = Math.max(baseOffset, Math.min(99, Math.round(baseOffset + pageProgress * span)));
        const label = normalizeTesseractStatus(msg.status || '');
        onProgress?.({
          percent: pct,
          status:
            totalPages > 1
              ? `Page ${currentPageIndex + 1}/${totalPages} — ${label}`
              : label,
        });
      }
    },
  });

  const pages: OcrPageResult[] = [];
  try {
    for (let i = 0; i < totalPages; i += 1) {
      currentPageIndex = i;
      const { data } = await worker.recognize(sources[i]);
      pages.push({
        pageNumber: i + 1,
        text: data.text.trim(),
        confidence: Math.round(data.confidence ?? 0),
      });
    }
  } finally {
    await worker.terminate();
  }

  const fullText =
    pages.length === 1
      ? pages[0].text
      : pages
          .map((page) => `--- Page ${page.pageNumber} ---\n${page.text}`)
          .join('\n\n');

  const avgConfidence =
    pages.length > 0
      ? Math.round(pages.reduce((sum, p) => sum + p.confidence, 0) / pages.length)
      : 0;

  onProgress?.({ percent: 100, status: 'Done' });
  return { pages, fullText, avgConfidence };
}
