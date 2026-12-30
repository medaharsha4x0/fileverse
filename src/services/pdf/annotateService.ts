import {
  hexToRgb01,
  loadPdfLib,
  pdfBytesToBlob,
  stripPdfExtension,
  type ProgressCallback,
} from './pdfLoader';

export interface WatermarkOptions {
  text: string;
  opacity: number; // 0.05..1
  angle: number; // degrees (-90..90)
  fontSize: number; // pt
  colorHex: string;
}

export type PageNumberPosition =
  | 'bottom-center'
  | 'bottom-right'
  | 'bottom-left'
  | 'top-center'
  | 'top-right'
  | 'top-left';

export type PageNumberFormat = 'number' | 'page-n' | 'n-of-total' | 'page-n-of-total';

export interface PageNumberOptions {
  position: PageNumberPosition;
  startNumber: number;
  format: PageNumberFormat;
  fontSize?: number;
  colorHex?: string;
}

function formatPageNumberLabel(
  current: number,
  lastDisplayed: number,
  format: PageNumberFormat,
): string {
  switch (format) {
    case 'page-n':
      return `Page ${current}`;
    case 'n-of-total':
      return `${current} / ${lastDisplayed}`;
    case 'page-n-of-total':
      return `Page ${current} of ${lastDisplayed}`;
    case 'number':
    default:
      return `${current}`;
  }
}

/**
 * Stamps a text watermark across every page of a PDF.
 */
export async function addWatermarkToPdf(
  file: File,
  options: WatermarkOptions,
  onProgress?: ProgressCallback,
): Promise<{ blob: Blob; fileName: string; pageCount: number }> {
  const text = options.text.trim();
  if (!text) {
    throw new Error('Enter watermark text before applying.');
  }

  onProgress?.(10, 'Loading PDF and font...');
  const { PDFDocument, StandardFonts, degrees, rgb } = await loadPdfLib();
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes);
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const pages = doc.getPages();
  const { r, g, b } = hexToRgb01(options.colorHex);
  const opacity = Math.max(0.05, Math.min(1, options.opacity));
  const fontSize = Math.max(8, Math.min(180, options.fontSize));
  const angleRad = (options.angle * Math.PI) / 180;

  pages.forEach((page, i) => {
    const { width, height } = page.getSize();
    const textWidth = font.widthOfTextAtSize(text, fontSize);
    const textHeight = font.heightAtSize(fontSize);

    // Center the rotated baseline precisely at the center of the page
    const cx = width / 2;
    const cy = height / 2;
    const x = cx - (textWidth / 2) * Math.cos(angleRad) + (textHeight / 2) * Math.sin(angleRad);
    const y = cy - (textWidth / 2) * Math.sin(angleRad) - (textHeight / 2) * Math.cos(angleRad);

    page.drawText(text, {
      x,
      y,
      size: fontSize,
      font,
      color: rgb(r, g, b),
      opacity,
      rotate: degrees(options.angle),
    });

    onProgress?.(
      Math.round(15 + ((i + 1) / pages.length) * 70),
      `Watermarking page ${i + 1} of ${pages.length}`,
    );
  });

  onProgress?.(92, 'Saving watermarked PDF...');
  const outputBytes = await doc.save();
  onProgress?.(100, 'Done');

  return {
    blob: pdfBytesToBlob(outputBytes),
    fileName: `${stripPdfExtension(file.name)}-watermarked.pdf`,
    pageCount: pages.length,
  };
}

/**
 * Adds page numbers to every page of a PDF at the chosen position and format.
 */
export async function addPageNumbersToPdf(
  file: File,
  options: PageNumberOptions,
  onProgress?: ProgressCallback,
): Promise<{ blob: Blob; fileName: string; pageCount: number }> {
  onProgress?.(10, 'Loading PDF and font...');
  const { PDFDocument, StandardFonts, rgb } = await loadPdfLib();
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages();
  const fontSize = options.fontSize ?? 11;
  const margin = 28;
  const start = Number.isFinite(options.startNumber) ? Math.max(0, Math.floor(options.startNumber)) : 1;
  const lastDisplayed = start + pages.length - 1;
  const { r, g, b } = hexToRgb01(options.colorHex ?? '#374151');

  pages.forEach((page, i) => {
    const { width, height } = page.getSize();
    const label = formatPageNumberLabel(start + i, lastDisplayed, options.format);
    const textWidth = font.widthOfTextAtSize(label, fontSize);

    let x = width / 2 - textWidth / 2;
    let y = margin;

    if (options.position.endsWith('left')) {
      x = margin;
    } else if (options.position.endsWith('right')) {
      x = width - margin - textWidth;
    }

    if (options.position.startsWith('top')) {
      y = height - margin - fontSize;
    }

    page.drawText(label, {
      x,
      y,
      size: fontSize,
      font,
      color: rgb(r, g, b),
    });

    onProgress?.(
      Math.round(15 + ((i + 1) / pages.length) * 70),
      `Numbering page ${i + 1} of ${pages.length}`,
    );
  });

  onProgress?.(92, 'Saving numbered PDF...');
  const outputBytes = await doc.save();
  onProgress?.(100, 'Done');

  return {
    blob: pdfBytesToBlob(outputBytes),
    fileName: `${stripPdfExtension(file.name)}-numbered.pdf`,
    pageCount: pages.length,
  };
}
