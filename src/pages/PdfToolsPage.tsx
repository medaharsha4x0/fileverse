import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  FileImage,
  Files,
  FileText,
  FileType2,
  Hash,
  Heart,
  ImagePlus,
  LayoutGrid,
  Lock,
  RotateCw,
  Scissors,
  Server,
  Stamp,
  Tag,
} from 'lucide-react';
import {
  MergePdfTool,
  MetadataPdfTool,
  PageNumbersPdfTool,
  SplitPdfTool,
  WatermarkPdfTool,
} from '../components/pdf/BasicPdfTools';
import {
  ImageToPdfTool,
  PdfToImageTool,
  VisualPageTool,
} from '../components/pdf/VisualPdfTools';
import { useApp } from '../context/AppContext';

type PdfToolId =
  | 'merge-pdf'
  | 'split-pdf'
  | 'rotate-pdf'
  | 'organize-pdf'
  | 'watermark-pdf'
  | 'page-numbers'
  | 'pdf-to-image'
  | 'image-to-pdf'
  | 'pdf-metadata'
  | 'pdf-to-word';

interface PdfNavItem {
  id: PdfToolId;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  serverRequired?: boolean;
}

const PDF_TOOL_NAV: PdfNavItem[] = [
  {
    id: 'merge-pdf',
    label: 'Merge PDF',
    description: 'Combine multiple PDFs in any order into one document.',
    icon: Files,
  },
  {
    id: 'split-pdf',
    label: 'Split PDF',
    description: 'Extract page ranges or burst every page into individual PDFs.',
    icon: Scissors,
  },
  {
    id: 'rotate-pdf',
    label: 'Rotate PDF',
    description: 'Rotate individual or all pages 90, 180, or 270 degrees.',
    icon: RotateCw,
  },
  {
    id: 'organize-pdf',
    label: 'Delete & Reorder',
    description: 'Drag thumbnails to reorder pages, rotate, or remove unwanted pages.',
    icon: LayoutGrid,
  },
  {
    id: 'watermark-pdf',
    label: 'Add Watermark',
    description: 'Stamp custom text watermarks with opacity, angle, size, and color.',
    icon: Stamp,
  },
  {
    id: 'page-numbers',
    label: 'Page Numbers',
    description: 'Add customizable page numbers across every page.',
    icon: Hash,
  },
  {
    id: 'pdf-to-image',
    label: 'PDF to Image',
    description: 'Render PDF pages to PNG or JPG using PDF.js canvas + ZIP export.',
    icon: FileImage,
  },
  {
    id: 'image-to-pdf',
    label: 'Image to PDF',
    description: 'Combine JPG, PNG, and WebP images into a sized PDF document.',
    icon: ImagePlus,
  },
  {
    id: 'pdf-metadata',
    label: 'Metadata Editor',
    description: 'View and edit title, author, subject, and keywords locally.',
    icon: Tag,
  },
  {
    id: 'pdf-to-word',
    label: 'PDF to Word',
    description: 'High-fidelity layout-preserving DOCX conversion.',
    icon: FileType2,
    serverRequired: true,
  },
];

function resolveToolFromHash(hash: string): PdfToolId {
  const slug = hash.replace(/^#/, '') as PdfToolId;
  if (PDF_TOOL_NAV.some((item) => item.id === slug)) {
    return slug;
  }
  return 'merge-pdf';
}

export function PdfToolsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { isFavorite, toggleFavorite } = useApp();
  const [activeTool, setActiveTool] = useState<PdfToolId>(() =>
    resolveToolFromHash(location.hash),
  );

  const routedFiles = (location.state as { files?: File[] } | null)?.files;

  useEffect(() => {
    if (location.hash) {
      setActiveTool(resolveToolFromHash(location.hash));
    }
  }, [location.hash]);

  const selectTool = (id: PdfToolId) => {
    setActiveTool(id);
    navigate(`/pdf#${id}`, { replace: true });
  };

  const currentNav = PDF_TOOL_NAV.find((item) => item.id === activeTool) ?? PDF_TOOL_NAV[0];
  const fav = isFavorite(currentNav.id);

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-3.5">
          <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
            <FileText className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-display text-3xl font-bold tracking-[-0.025em] text-zinc-950 sm:text-4xl dark:text-white">
              PDF Tools
            </h1>
            <p className="mt-1 text-sm text-zinc-600 sm:text-[15px] dark:text-zinc-400">
              Nine live browser-based PDF tools powered by pdf-lib and PDF.js — zero uploads.
            </p>
          </div>
        </div>
        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 whitespace-nowrap shrink-0">
          <Lock className="h-3.5 w-3.5" />
          <span>Processed locally in your browser</span>
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Sidebar Tool Switcher */}
        <aside className="lg:col-span-3">
          <nav
            aria-label="PDF tools"
            className="flex gap-1.5 overflow-x-auto rounded-2xl border border-zinc-200/80 bg-white p-2 subtle-card-shadow lg:flex-col lg:overflow-visible dark:border-zinc-800 dark:bg-[#13161F]"
          >
            {PDF_TOOL_NAV.map((item) => {
              const Icon = item.icon;
              const active = item.id === activeTool;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTool(item.id)}
                  className={`flex shrink-0 items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors whitespace-nowrap lg:w-full ${
                    active
                      ? 'bg-violet-600 text-white shadow-sm'
                      : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800/70'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.serverRequired && (
                    <span
                      className={`hidden text-[11px] font-medium lg:inline ${
                        active ? 'text-violet-100' : 'text-zinc-400 dark:text-zinc-500'
                      }`}
                    >
                      v2
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Active Tool Panel */}
        <section className="min-w-0 lg:col-span-9">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-zinc-950 dark:text-white">
                {currentNav.label}
              </h2>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                {currentNav.description}
              </p>
            </div>
            <button
              type="button"
              onClick={() => toggleFavorite(currentNav.id)}
              aria-label={
                fav ? `Remove ${currentNav.label} from favorites` : `Save ${currentNav.label} to favorites`
              }
              aria-pressed={fav}
              className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                fav
                  ? 'border-rose-200 bg-rose-50 text-rose-500 dark:border-rose-500/30 dark:bg-rose-500/15'
                  : 'border-zinc-200 bg-white text-zinc-400 hover:text-zinc-700 dark:border-zinc-800 dark:bg-[#13161F] dark:hover:text-zinc-200'
              }`}
            >
              <Heart className={`h-4 w-4 ${fav ? 'fill-current' : ''}`} />
            </button>
          </div>

          {activeTool === 'merge-pdf' && <MergePdfTool initialFiles={routedFiles} />}
          {activeTool === 'split-pdf' && <SplitPdfTool />}
          {activeTool === 'rotate-pdf' && <VisualPageTool mode="rotate" />}
          {activeTool === 'organize-pdf' && <VisualPageTool mode="organize" />}
          {activeTool === 'watermark-pdf' && <WatermarkPdfTool />}
          {activeTool === 'page-numbers' && <PageNumbersPdfTool />}
          {activeTool === 'pdf-to-image' && <PdfToImageTool />}
          {activeTool === 'image-to-pdf' && <ImageToPdfTool />}
          {activeTool === 'pdf-metadata' && <MetadataPdfTool />}

          {activeTool === 'pdf-to-word' && (
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-8 subtle-card-shadow sm:p-10 dark:border-zinc-800 dark:bg-[#13161F]">
              <div className="flex flex-col items-start gap-4">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
                  <Server className="h-6 w-6" />
                </span>

                <div>
                  <span className="inline-block rounded-lg border border-amber-300/80 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300">
                    Server Engine Required (Coming in v2)
                  </span>
                  <h3 className="mt-4 font-display text-xl font-semibold text-zinc-950 dark:text-white">
                    Why PDF to Word is not faked in the browser
                  </h3>
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    Converting complex multi-column PDFs, embedded tables, and custom typography into an editable, high-fidelity DOCX file requires a dedicated layout-analysis engine that cannot run reliably inside pure client-side JavaScript without corrupting formatting.
                  </p>
                  <p className="mt-3 max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    Instead of shipping a broken or simulated download, FILEVERSE reserves PDF-to-DOCX for an optional opt-in v2 engine. Meanwhile, all nine tools on the left run 100% locally in your browser right now.
                  </p>
                </div>

                <div className="mt-2 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => selectTool('pdf-to-image')}
                    className="inline-flex min-h-[40px] items-center rounded-xl bg-violet-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-violet-700"
                  >
                    Try PDF to Image
                  </button>
                  <button
                    type="button"
                    onClick={() => selectTool('pdf-metadata')}
                    className="inline-flex min-h-[40px] items-center rounded-xl border border-zinc-200 px-4 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    Edit PDF Metadata
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
