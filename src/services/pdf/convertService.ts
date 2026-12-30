import {
  loadPdfJs,
  loadPdfLib,
  pdfBytesToBlob,
  stripPdfExtension,
  type ProgressCallback,
} from './pdfLoader';

export interface PdfToImageOptions {
  format: 'png' | 'jpeg';
  scale: number; // 1 = 72 DPI, 2 = 144 DPI, 3 = 216 DPI
  quality: number; // 0.5..1 for JPEG
}

export interface RenderedImageOutput {
  fileName: string;
  blob: Blob;
  pageNumber: number;
  width: number;
  height: number;
}

export type ImageToPdfPageSize = 'a4' | 'letter' | 'fit';
export type ImageToPdfOrientation = 'portrait' | 'landscape';

export interface ImageToPdfOptions {
  pageSize: ImageToPdfPageSize;
  orientation: ImageToPdfOrientation;
  marginPt: number;
}

const PAGE_DIMS: Record<'a4' | 'letter', [number, number]> = {
  a4: [595.28, 841.89],
  letter: [612, 792],
};

/**
 * Renders every page of a PDF to PNG or JPEG Blobs using PDF.js canvas rendering.
 */
export async function pdfToImages(
  file: File,
  options: PdfToImageOptions,
  onProgress?: ProgressCallback,
): Promise<RenderedImageOutput[]> {
  onProgress?.(5, 'Loading PDF renderer...');
  const pdfjsLib = await loadPdfJs();
  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjsLib.getDocument({ data });
  const pdf = await loadingTask.promise;
  const totalPages = pdf.numPages;
  const base = stripPdfExtension(file.name);
  const ext = options.format === 'jpeg' ? 'jpg' : 'png';
  const mime = options.format === 'jpeg' ? 'image/jpeg' : 'image/png';
  const outputs: RenderedImageOutput[] = [];

  try {
    for (let i = 1; i <= totalPages; i += 1) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: options.scale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Could not initialize browser canvas context.');
      }

      if (options.format === 'jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      await page.render({ canvas, canvasContext: ctx, viewport }).promise;

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (result) => {
            if (result) resolve(result);
            else reject(new Error(`Failed to encode page ${i} as ${ext.toUpperCase()}.`));
          },
          mime,
          options.format === 'jpeg' ? options.quality : undefined,
        );
      });

      outputs.push({
        fileName: `${base}-page-${String(i).padStart(String(totalPages).length, '0')}.${ext}`,
        blob,
        pageNumber: i,
        width: canvas.width,
        height: canvas.height,
      });

      onProgress?.(
        Math.round(10 + (i / totalPages) * 90),
        `Rendered page ${i} of ${totalPages}`,
      );
    }
  } finally {
    pdf.cleanup();
    await loadingTask.destroy();
  }

  return outputs;
}

async function convertImageFileToPngBytes(file: File): Promise<{ bytes: Uint8Array; width: number; height: number }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Could not decode image "${file.name}".`));
      el.src = objectUrl;
    });

    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not create canvas context to convert WebP image.');
    }
    ctx.drawImage(img, 0, 0);

    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error(`Failed to convert "${file.name}" to PNG.`));
      }, 'image/png');
    });

    return {
      bytes: new Uint8Array(await pngBlob.arrayBuffer()),
      width: img.naturalWidth,
      height: img.naturalHeight,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Combines JPG, PNG, and WEBP images into a single PDF document.
 */
export async function imagesToPdf(
  files: File[],
  options: ImageToPdfOptions,
  onProgress?: ProgressCallback,
): Promise<{ blob: Blob; fileName: string; pageCount: number }> {
  if (files.length === 0) {
    throw new Error('Add at least one JPG, PNG, or WebP image.');
  }

  onProgress?.(5, 'Loading PDF engine...');
  const { PDFDocument } = await loadPdfLib();
  const pdfDoc = await PDFDocument.create();
  const margin = Math.max(0, options.marginPt);

  for (let i = 0; i < files.length; i += 1) {
    const file = files[i];
    onProgress?.(
      Math.round(10 + (i / files.length) * 78),
      `Embedding ${file.name} (${i + 1} of ${files.length})`,
    );

    const lowerName = file.name.toLowerCase();
    const headerBytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const isJpeg =
      headerBytes[0] === 0xff && headerBytes[1] === 0xd8 && headerBytes[2] === 0xff;
    const isPng =
      headerBytes[0] === 0x89 &&
      headerBytes[1] === 0x50 &&
      headerBytes[2] === 0x4e &&
      headerBytes[3] === 0x47;

    let embeddedImage;
    if (isJpeg) {
      const bytes = await file.arrayBuffer();
      embeddedImage = await pdfDoc.embedJpg(bytes);
    } else if (isPng) {
      const bytes = await file.arrayBuffer();
      embeddedImage = await pdfDoc.embedPng(bytes);
    } else if (
      file.type === 'image/webp' ||
      lowerName.endsWith('.webp') ||
      file.type.startsWith('image/')
    ) {
      const converted = await convertImageFileToPngBytes(file);
      embeddedImage = await pdfDoc.embedPng(converted.bytes);
    } else {
      throw new Error(`Unsupported image format: "${file.name}".`);
    }

    const imgW = embeddedImage.width;
    const imgH = embeddedImage.height;

    if (options.pageSize === 'fit') {
      const pageW = imgW + margin * 2;
      const pageH = imgH + margin * 2;
      const page = pdfDoc.addPage([pageW, pageH]);
      page.drawImage(embeddedImage, {
        x: margin,
        y: margin,
        width: imgW,
        height: imgH,
      });
    } else {
      const [baseW, baseH] = PAGE_DIMS[options.pageSize];
      const pageW = options.orientation === 'landscape' ? baseH : baseW;
      const pageH = options.orientation === 'landscape' ? baseW : baseH;
      const availW = Math.max(10, pageW - margin * 2);
      const availH = Math.max(10, pageH - margin * 2);
      const scale = Math.min(availW / imgW, availH / imgH);
      const drawW = imgW * scale;
      const drawH = imgH * scale;
      const x = (pageW - drawW) / 2;
      const y = (pageH - drawH) / 2;

      const page = pdfDoc.addPage([pageW, pageH]);
      page.drawImage(embeddedImage, { x, y, width: drawW, height: drawH });
    }
  }

  onProgress?.(94, 'Saving PDF document...');
  const outputBytes = await pdfDoc.save();
  onProgress?.(100, 'Done');

  const firstName = files[0].name.replace(/\.[^.]+$/, '') || 'images';
  return {
    blob: pdfBytesToBlob(outputBytes),
    fileName:
      files.length === 1 ? `${firstName}.pdf` : `${firstName}-and-${files.length - 1}-more.pdf`,
    pageCount: pdfDoc.getPageCount(),
  };
}
