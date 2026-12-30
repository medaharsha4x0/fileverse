import type * as XLSXTypes from 'xlsx';

let cachedXlsx: Promise<typeof import('xlsx')> | null = null;
let cachedMarkdownStack: Promise<{
  marked: typeof import('marked').marked;
  DOMPurify: typeof import('dompurify').default;
}> | null = null;

function loadXlsx() {
  if (!cachedXlsx) {
    cachedXlsx = import('xlsx');
  }
  return cachedXlsx;
}

function loadMarkdownStack() {
  if (!cachedMarkdownStack) {
    cachedMarkdownStack = Promise.all([import('marked'), import('dompurify')]).then(
      ([markedMod, domPurifyMod]) => ({
        marked: markedMod.marked,
        DOMPurify: domPurifyMod.default,
      }),
    );
  }
  return cachedMarkdownStack;
}

export interface SpreadsheetPreview {
  sheetNames: string[];
  activeSheet: string;
  headers: string[];
  rows: string[][];
  totalRows: number;
}

/**
 * Parses a CSV or XLSX/XLS file into a SheetJS workbook and returns preview rows.
 * SheetJS is loaded dynamically on demand so initial page load stays fast.
 */
export async function parseSpreadsheetFile(
  file: File,
  preferredSheet?: string,
): Promise<{ workbook: XLSXTypes.WorkBook; preview: SpreadsheetPreview }> {
  const [XLSX, buffer] = await Promise.all([loadXlsx(), file.arrayBuffer()]);
  const workbook = XLSX.read(buffer, { type: 'array' });
  const sheetNames = workbook.SheetNames;
  if (sheetNames.length === 0) {
    throw new Error('This file does not contain any sheets.');
  }

  const activeSheet =
    preferredSheet && sheetNames.includes(preferredSheet) ? preferredSheet : sheetNames[0];
  const preview = await buildSheetPreview(workbook, activeSheet);
  return { workbook, preview };
}

export async function buildSheetPreview(
  workbook: XLSXTypes.WorkBook,
  sheetName: string,
  maxRows = 25,
): Promise<SpreadsheetPreview> {
  const XLSX = await loadXlsx();
  const sheet = workbook.Sheets[sheetName];
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    raw: false,
  });

  const headers =
    matrix.length > 0
      ? matrix[0].map((cell, idx) => String(cell ?? '').trim() || `Column ${idx + 1}`)
      : [];

  const bodyRows = matrix.slice(1);
  const rows = bodyRows.slice(0, maxRows).map((row) =>
    headers.map((_, colIdx) => String(row[colIdx] ?? '')),
  );

  return {
    sheetNames: workbook.SheetNames,
    activeSheet: sheetName,
    headers,
    rows,
    totalRows: bodyRows.length,
  };
}

export async function exportWorkbookToXlsxBlob(workbook: XLSXTypes.WorkBook): Promise<Blob> {
  const XLSX = await loadXlsx();
  const bytes = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
  return new Blob([bytes], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

export async function exportSheetToCsvBlob(
  workbook: XLSXTypes.WorkBook,
  sheetName: string,
): Promise<Blob> {
  const XLSX = await loadXlsx();
  const sheet = workbook.Sheets[sheetName];
  const csv = XLSX.utils.sheet_to_csv(sheet);
  return new Blob([csv], { type: 'text/csv;charset=utf-8' });
}

/**
 * Converts Markdown into sanitized HTML body + full styled standalone HTML document.
 * Always strips scripts, iframes, objects, and inline event handlers via DOMPurify.
 */
export async function renderSafeMarkdownHtml(markdown: string): Promise<{
  sanitizedBody: string;
  previewSrcDoc: string;
  exportDocument: string;
}> {
  const { marked, DOMPurify } = await loadMarkdownStack();
  const rawHtml = marked.parse(markdown, { async: false, gfm: true, breaks: true }) as string;
  const sanitizedBody = DOMPurify.sanitize(rawHtml, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'style', 'form'],
  });

  const baseCss = `
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      line-height: 1.65;
      color: #18181b;
      background: #ffffff;
      max-width: 760px;
      margin: 0 auto;
      padding: 28px 24px;
    }
    h1, h2, h3, h4 { line-height: 1.25; margin-top: 1.5em; margin-bottom: 0.5em; color: #09090b; }
    h1 { font-size: 1.9em; border-bottom: 1px solid #e4e4e7; padding-bottom: 0.3em; }
    h2 { font-size: 1.4em; }
    p, ul, ol, blockquote, pre { margin: 0 0 1em; }
    code { background: #f4f4f5; padding: 2px 6px; border-radius: 5px; font-size: 0.88em; font-family: ui-monospace, Menlo, monospace; }
    pre { background: #f4f4f5; padding: 14px; border-radius: 10px; overflow-x: auto; }
    pre code { background: transparent; padding: 0; }
    blockquote { border-left: 3px solid #6366f1; margin-left: 0; padding: 4px 14px; color: #52525b; }
    table { border-collapse: collapse; width: 100%; margin-bottom: 1em; }
    th, td { border: 1px solid #e4e4e7; padding: 8px 10px; text-align: left; }
    th { background: #f4f4f5; }
    a { color: #6366f1; }
    img { max-width: 100%; height: auto; border-radius: 8px; }
  `;

  const previewSrcDoc = `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${baseCss}</style></head><body>${sanitizedBody}</body></html>`;
  const exportDocument = `<!doctype html>\n<html lang="en">\n<head>\n  <meta charset="utf-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1" />\n  <title>Exported Document</title>\n  <style>${baseCss}</style>\n</head>\n<body>\n${sanitizedBody}\n</body>\n</html>\n`;

  return { sanitizedBody, previewSrcDoc, exportDocument };
}
