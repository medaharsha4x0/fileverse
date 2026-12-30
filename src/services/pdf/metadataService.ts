import {
  loadPdfLib,
  pdfBytesToBlob,
  stripPdfExtension,
  type ProgressCallback,
} from './pdfLoader';

export interface PdfMetadataFields {
  title: string;
  author: string;
  subject: string;
  keywords: string;
}

export interface PdfMetadataInfo extends PdfMetadataFields {
  creator: string;
  producer: string;
  pageCount: number;
  creationDate: string | null;
  modificationDate: string | null;
}

/**
 * Reads standard metadata properties from a PDF file.
 */
export async function readPdfMetadata(file: File): Promise<PdfMetadataInfo> {
  const { PDFDocument } = await loadPdfLib();
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });

  const creationDate = doc.getCreationDate();
  const modificationDate = doc.getModificationDate();

  return {
    title: doc.getTitle() ?? '',
    author: doc.getAuthor() ?? '',
    subject: doc.getSubject() ?? '',
    keywords: doc.getKeywords() ?? '',
    creator: doc.getCreator() ?? '',
    producer: doc.getProducer() ?? '',
    pageCount: doc.getPageCount(),
    creationDate: creationDate ? creationDate.toISOString() : null,
    modificationDate: modificationDate ? modificationDate.toISOString() : null,
  };
}

/**
 * Updates Title, Author, Subject, and Keywords inside a PDF and exports a fresh Blob.
 */
export async function updatePdfMetadata(
  file: File,
  fields: PdfMetadataFields,
  onProgress?: ProgressCallback,
): Promise<{ blob: Blob; fileName: string }> {
  onProgress?.(15, 'Loading PDF...');
  const { PDFDocument } = await loadPdfLib();
  const bytes = await file.arrayBuffer();
  const doc = await PDFDocument.load(bytes);

  onProgress?.(55, 'Writing metadata fields...');
  doc.setTitle(fields.title.trim());
  doc.setAuthor(fields.author.trim());
  doc.setSubject(fields.subject.trim());

  const keywordList = fields.keywords
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);
  doc.setKeywords(keywordList);
  doc.setModificationDate(new Date());

  onProgress?.(88, 'Saving updated PDF...');
  const outputBytes = await doc.save();
  onProgress?.(100, 'Done');

  return {
    blob: pdfBytesToBlob(outputBytes),
    fileName: `${stripPdfExtension(file.name)}-metadata.pdf`,
  };
}
