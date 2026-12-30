import {
  loadPdfLib,
  parsePageRanges,
  pdfBytesToBlob,
  stripPdfExtension,
  type ProgressCallback,
} from './pdfLoader';

export interface SplitPdfOutput {
  fileName: string;
  blob: Blob;
  pageCount: number;
  label: string;
}

/**
 * Merges multiple PDF files into a single PDF document preserving array order.
 */
export async function mergePdfs(
  files: File[],
  onProgress?: ProgressCallback,
): Promise<{ blob: Blob; fileName: string; totalPages: number }> {
  if (files.length < 2) {
    throw new Error('Add at least 2 PDF files to merge.');
  }

  onProgress?.(5, 'Loading PDF engine...');
  const { PDFDocument } = await loadPdfLib();
  const mergedDoc = await PDFDocument.create();

  for (let i = 0; i < files.length; i += 1) {
    const file = files[i];
    onProgress?.(
      Math.round(10 + (i / files.length) * 75),
      `Merging ${file.name} (${i + 1} of ${files.length})`,
    );
    const bytes = await file.arrayBuffer();
    const srcDoc = await PDFDocument.load(bytes);
    const copiedPages = await mergedDoc.copyPages(srcDoc, srcDoc.getPageIndices());
    copiedPages.forEach((page) => mergedDoc.addPage(page));
  }

  onProgress?.(92, 'Saving merged PDF...');
  const outputBytes = await mergedDoc.save();
  onProgress?.(100, 'Done');

  const firstBase = stripPdfExtension(files[0].name);
  return {
    blob: pdfBytesToBlob(outputBytes),
    fileName: `${firstBase}-merged-${files.length}-files.pdf`,
    totalPages: mergedDoc.getPageCount(),
  };
}

/**
 * Extracts user-specified page ranges into a single PDF.
 */
export async function splitPdfByRanges(
  file: File,
  rangeInput: string,
  onProgress?: ProgressCallback,
): Promise<SplitPdfOutput> {
  onProgress?.(10, 'Loading source PDF...');
  const { PDFDocument } = await loadPdfLib();
  const bytes = await file.arrayBuffer();
  const srcDoc = await PDFDocument.load(bytes);
  const totalPages = srcDoc.getPageCount();
  const indices = parsePageRanges(rangeInput, totalPages);

  onProgress?.(45, `Extracting ${indices.length} ${indices.length === 1 ? 'page' : 'pages'}...`);
  const outDoc = await PDFDocument.create();
  const copiedPages = await outDoc.copyPages(srcDoc, indices);
  copiedPages.forEach((page) => outDoc.addPage(page));

  onProgress?.(85, 'Saving extracted PDF...');
  const outputBytes = await outDoc.save();
  onProgress?.(100, 'Done');

  const base = stripPdfExtension(file.name);
  const safeRange = rangeInput.trim().replace(/[^0-9a-zA-Z,-]+/g, '').replace(/,/g, '_');
  return {
    fileName: `${base}-pages-${safeRange || 'extract'}.pdf`,
    blob: pdfBytesToBlob(outputBytes),
    pageCount: indices.length,
    label: `Pages ${rangeInput.trim()}`,
  };
}

/**
 * Splits every page of a PDF into its own separate downloadable PDF.
 */
export async function splitPdfEveryPage(
  file: File,
  onProgress?: ProgressCallback,
): Promise<SplitPdfOutput[]> {
  onProgress?.(5, 'Loading source PDF...');
  const { PDFDocument } = await loadPdfLib();
  const bytes = await file.arrayBuffer();
  const srcDoc = await PDFDocument.load(bytes);
  const totalPages = srcDoc.getPageCount();
  const base = stripPdfExtension(file.name);
  const outputs: SplitPdfOutput[] = [];

  for (let i = 0; i < totalPages; i += 1) {
    const outDoc = await PDFDocument.create();
    const [page] = await outDoc.copyPages(srcDoc, [i]);
    outDoc.addPage(page);
    const outputBytes = await outDoc.save();
    outputs.push({
      fileName: `${base}-page-${String(i + 1).padStart(String(totalPages).length, '0')}.pdf`,
      blob: pdfBytesToBlob(outputBytes),
      pageCount: 1,
      label: `Page ${i + 1}`,
    });
    onProgress?.(
      Math.round(10 + ((i + 1) / totalPages) * 90),
      `Splitting page ${i + 1} of ${totalPages}`,
    );
  }

  return outputs;
}
