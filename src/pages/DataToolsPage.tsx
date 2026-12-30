import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import type * as XLSX from 'xlsx';
import {
  Check,
  Code2,
  Copy,
  Download,
  FileSpreadsheet,
  Heart,
  Lock,
  X,
} from 'lucide-react';
import { downloadBlob, FileDropzone, formatFileSize } from '../components/upload';
import { useApp } from '../context/AppContext';
import {
  buildSheetPreview,
  exportSheetToCsvBlob,
  exportWorkbookToXlsxBlob,
  parseSpreadsheetFile,
  renderSafeMarkdownHtml,
  type SpreadsheetPreview,
} from '../services/data/dataToolsService';

const SAMPLE_MARKDOWN = `# FILEVERSE Release Notes

Welcome to **100% client-side** file conversion. Every tool processes directly in your browser.

## Highlights
- Convert **CSV** and **XLSX** spreadsheets locally
- Preview sanitized **Markdown → HTML** safely
- Extract text with Tesseract OCR

> Your files remain yours. Convert with confidence.

| Tool | Runs Locally |
| --- | --- |
| PDF Tools | Yes |
| Image Editor | Yes |
| Archive ZIP | Yes |
`;

export function DataToolsPage() {
  const location = useLocation();
  const { isFavorite, toggleFavorite } = useApp();
  const fav = isFavorite('csv-xlsx-converter');

  const [tab, setTab] = useState<'spreadsheet' | 'markdown'>(() =>
    location.hash === '#markdown' ? 'markdown' : 'spreadsheet',
  );

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-3.5">
          <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-teal-500/10 text-teal-600 dark:bg-teal-500/15 dark:text-teal-400">
            <FileSpreadsheet className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-display text-3xl font-bold tracking-[-0.025em] text-zinc-950 sm:text-4xl dark:text-white">
              Document &amp; Data Tools
            </h1>
            <p className="mt-1 text-sm text-zinc-600 sm:text-[15px] dark:text-zinc-400">
              Convert CSV ↔ XLSX spreadsheets with live table preview, or transform Markdown into clean, sanitized HTML.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
            <Lock className="h-3.5 w-3.5" />
            <span>Processed locally in browser</span>
          </p>
          <button
            type="button"
            onClick={() => toggleFavorite('csv-xlsx-converter')}
            aria-label={fav ? 'Remove Data Tools from favorites' : 'Save Data Tools to favorites'}
            aria-pressed={fav}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
              fav
                ? 'border-rose-200 bg-rose-50 text-rose-500 dark:border-rose-500/30 dark:bg-rose-500/15'
                : 'border-zinc-200 bg-white text-zinc-400 hover:text-zinc-700 dark:border-zinc-800 dark:bg-[#13161F] dark:hover:text-zinc-200'
            }`}
          >
            <Heart className={`h-4 w-4 ${fav ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      <div className="mt-8 inline-flex rounded-2xl bg-zinc-200/55 p-1.5 dark:bg-zinc-900">
        <button
          type="button"
          onClick={() => setTab('spreadsheet')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
            tab === 'spreadsheet'
              ? 'bg-white text-zinc-950 shadow-sm dark:bg-zinc-800 dark:text-white'
              : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
          }`}
        >
          <FileSpreadsheet className="h-4 w-4" />
          <span>CSV ↔ XLSX</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('markdown')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
            tab === 'markdown'
              ? 'bg-white text-zinc-950 shadow-sm dark:bg-zinc-800 dark:text-white'
              : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
          }`}
        >
          <Code2 className="h-4 w-4" />
          <span>Markdown → HTML</span>
        </button>
      </div>

      <div className="mt-7">
        {tab === 'spreadsheet' ? <SpreadsheetConverterPanel /> : <MarkdownHtmlPanel />}
      </div>
    </div>
  );
}

function SpreadsheetConverterPanel() {
  const [file, setFile] = useState<File | null>(null);
  const [workbook, setWorkbook] = useState<XLSX.WorkBook | null>(null);
  const [preview, setPreview] = useState<SpreadsheetPreview | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadSpreadsheet = async (incoming: File) => {
    setError(null);
    try {
      const parsed = await parseSpreadsheetFile(incoming);
      setFile(incoming);
      setWorkbook(parsed.workbook);
      setPreview(parsed.preview);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to parse spreadsheet file.');
    }
  };

  const switchSheet = async (sheetName: string) => {
    if (!workbook) return;
    setPreview(await buildSheetPreview(workbook, sheetName));
  };

  const exportAsXlsx = async () => {
    if (!workbook || !file) return;
    const base = file.name.replace(/\.[^.]+$/, '') || 'spreadsheet';
    const blob = await exportWorkbookToXlsxBlob(workbook);
    downloadBlob(blob, `${base}.xlsx`);
  };

  const exportAsCsv = async () => {
    if (!workbook || !preview || !file) return;
    const base = file.name.replace(/\.[^.]+$/, '') || 'spreadsheet';
    const blob = await exportSheetToCsvBlob(workbook, preview.activeSheet);
    downloadBlob(blob, `${base}-${preview.activeSheet}.csv`);
  };

  return (
    <div className="space-y-5">
      {!file ? (
        <FileDropzone
          accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          allowedExtensions={['csv', 'xlsx', 'xls']}
          verifyMagicBytes={false}
          generateThumbnails={false}
          multiple={false}
          maxFileSizeBytes={80 * 1024 * 1024}
          title="Drop a CSV or XLSX spreadsheet"
          subtitle="Preview rows locally via SheetJS and export seamlessly between CSV and Excel XLSX formats."
          formatsHint="CSV · XLSX · XLS · Max 80 MB"
          onFilesValidated={(accepted) => {
            if (accepted[0]) void loadSpreadsheet(accepted[0].file);
          }}
        />
      ) : (
        <>
          <div className="flex flex-col gap-3 rounded-2xl border border-zinc-200/80 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800 dark:bg-[#13161F]">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {file.name}
              </p>
              <p className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                {formatFileSize(file.size)}
                {preview ? ` · ${preview.totalRows.toLocaleString()} rows · ${preview.headers.length} columns` : ''}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void exportAsCsv()}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-zinc-200 px-4 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-800"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download CSV</span>
              </button>
              <button
                type="button"
                onClick={() => void exportAsXlsx()}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-violet-600 px-4 text-xs font-semibold text-white hover:bg-violet-700"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download XLSX</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setWorkbook(null);
                  setPreview(null);
                }}
                aria-label="Remove spreadsheet"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {preview && preview.sheetNames.length > 1 && (
            <div className="flex flex-wrap gap-1.5">
              {preview.sheetNames.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => void switchSheet(name)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    preview.activeSheet === name
                      ? 'bg-violet-600 text-white'
                      : 'bg-zinc-200/60 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300'
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>
          )}

          {preview && (
            <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900">
                      {preview.headers.map((header, i) => (
                        <th
                          key={i}
                          className="whitespace-nowrap px-4 py-3 font-semibold text-zinc-800 dark:text-zinc-100"
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                    {preview.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30">
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className="max-w-[240px] truncate whitespace-nowrap px-4 py-2.5 text-zinc-600 dark:text-zinc-300"
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {preview.totalRows > preview.rows.length && (
                <p className="border-t border-zinc-100 px-4 py-2.5 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                  Showing first {preview.rows.length} of {preview.totalRows.toLocaleString()} rows. Exports include the full dataset.
                </p>
              )}
            </div>
          )}
        </>
      )}

      {error && (
        <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}
    </div>
  );
}

function MarkdownHtmlPanel() {
  const [markdown, setMarkdown] = useState(SAMPLE_MARKDOWN);
  const [copied, setCopied] = useState(false);
  const [rendered, setRendered] = useState<{
    sanitizedBody: string;
    previewSrcDoc: string;
    exportDocument: string;
  }>({ sanitizedBody: '', previewSrcDoc: '', exportDocument: '' });

  useEffect(() => {
    let active = true;
    void renderSafeMarkdownHtml(markdown).then((out) => {
      if (active) setRendered(out);
    });
    return () => {
      active = false;
    };
  }, [markdown]);

  const handleCopyHtml = async () => {
    if (!rendered.sanitizedBody) return;
    try {
      await navigator.clipboard.writeText(rendered.sanitizedBody);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleDownloadHtml = () => {
    if (!rendered.exportDocument) return;
    const blob = new Blob([rendered.exportDocument], { type: 'text/html;charset=utf-8' });
    downloadBlob(blob, 'document.html');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Sanitized live preview rendered inside an isolated sandboxed frame (scripts stripped via DOMPurify).
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopyHtml()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-[#13161F] dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span>Copied HTML</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy HTML</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownloadHtml}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-violet-600 px-3.5 text-xs font-semibold text-white hover:bg-violet-700"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export HTML</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
          <div className="border-b border-zinc-200/70 px-4 py-2.5 text-xs font-semibold text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
            Markdown Input
          </div>
          <textarea
            value={markdown}
            onChange={(e) => setMarkdown(e.target.value)}
            aria-label="Markdown source"
            spellCheck={false}
            className="h-[460px] w-full resize-none bg-transparent p-4 font-mono text-[13px] leading-relaxed text-zinc-900 focus:outline-none dark:text-zinc-100"
          />
        </div>

        <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
          <div className="border-b border-zinc-200/70 px-4 py-2.5 text-xs font-semibold text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
            Sanitized HTML Preview
          </div>
          <iframe
            title="Markdown HTML preview"
            sandbox=""
            srcDoc={rendered.previewSrcDoc}
            className="h-[460px] w-full bg-white"
          />
        </div>
      </div>
    </div>
  );
}
