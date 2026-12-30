import {
  loadPdfLib,
  pdfBytesToBlob,
  stripPdfExtension,
  type ProgressCallback,
} from './pdfLoader';

export interface PagePlanEntry {
  sourceIndex: number; // 0-based index from original PDF
  rotationDelta: number; // additional degrees (0, 90, 180, 270)
}

/**
 * Rotates individual or all pages of a PDF by the specified additional degrees.
 */
export async function rotatePdfPages(
  file: File,
  rotationsByIndex: Record<number, number>,
  onProgress?: ProgressCallback,
): Promise<{ blob: Blob; fileName: string; rotatedCount: number }> {
  onProgress?.(10, 'Loading PDF...');
  const { PDFDocument, degrees } = await loadPdfLib();
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes);
  const pages = doc.getPages();
  let rotatedCount = 0;

  pages.forEach((page, index) => {
    const delta = rotationsByIndex[index] ?? 0;
    const normalized = ((delta % 360) + 360) % 360;
    if (normalized !== 0) {
      const current = page.getRotation().angle;
      page.setRotation(degrees((current + normalized) % 360));
      rotatedCount += 1;
    }
    onProgress?.(
      Math.round(15 + ((index + 1) / pages.length) * 65),
      `Updating page ${index + 1} of ${pages.length}`,
    );
  });

  onProgress?.(90, 'Saving rotated PDF...');
  const outputBytes = await doc.save();
  onProgress?.(100, 'Done');

  return {
    blob: pdfBytesToBlob(outputBytes),
    fileName: `${stripPdfExtension(file.name)}-rotated.pdf`,
    rotatedCount,
  };
}

/**
 * Rebuilds a PDF using a custom page order, optional rotations, and deleted pages omitted.
 */
export async function rebuildPdfFromPagePlan(
  file: File,
  pagePlan: PagePlanEntry[],
  onProgress?: ProgressCallback,
): Promise<{ blob: Blob; fileName: string; pageCount: number }> {
  if (pagePlan.length === 0) {
    throw new Error('Keep at least one page before exporting.');
  }

  onProgress?.(10, 'Loading PDF...');
  const { PDFDocument, degrees } = await loadPdfLib();
  const bytes = await file.arrayBuffer();
  const srcDoc = await PDFDocument.load(bytes);
  const outDoc = await PDFDocument.create();

  const sourceIndices = pagePlan.map((entry) => entry.sourceIndex);
  onProgress?.(35, 'Copying reordered pages...');
  const copiedPages = await outDoc.copyPages(srcDoc, sourceIndices);

  copiedPages.forEach((page, i) => {
    const delta = ((pagePlan[i].rotationDelta % 360) + 360) % 360;
    if (delta !== 0) {
      const current = page.getRotation().angle;
      page.setRotation(degrees((current + delta) % 360));
    }
    outDoc.addPage(page);
    onProgress?.(
      Math.round(40 + ((i + 1) / copiedPages.length) * 45),
      `Assembling page ${i + 1} of ${copiedPages.length}`,
    );
  });

  onProgress?.(92, 'Saving organized PDF...');
  const outputBytes = await outDoc.save();
  onProgress?.(100, 'Done');

  return {
    blob: pdfBytesToBlob(outputBytes),
    fileName: `${stripPdfExtension(file.name)}-organized.pdf`,
    pageCount: pagePlan.length,
  };
}
