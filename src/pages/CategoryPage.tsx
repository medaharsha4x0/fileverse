import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Heart, Info, Lock, SearchCode } from 'lucide-react';
import { Dropzone } from '../components/Dropzone';
import { ToolIcon } from '../components/ToolIcon';
import { useApp } from '../context/AppContext';
import { formatBytes, getCategoryById, getToolsByCategory } from '../data/tools';
import type { ToolCategoryId } from '../types';

interface CategoryPageProps {
  categoryId: ToolCategoryId;
}

export function CategoryPage({ categoryId }: CategoryPageProps) {
  const category = getCategoryById(categoryId);
  const tools = getToolsByCategory(categoryId);
  const { isFavorite, toggleFavorite } = useApp();
  const location = useLocation();
  const routedFiles = (location.state as { files?: File[] } | null)?.files ?? [];

  const acceptString =
    category.acceptedExtensions.length > 0
      ? category.acceptedExtensions.map((ext) => `.${ext}`).join(',')
      : undefined;

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-2xl">
          <div className="flex items-center gap-3">
            <span
              className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ${category.accentBg} ${category.accentText}`}
            >
              <ToolIcon name={category.iconName} className="h-6 w-6" />
            </span>
            <h1 className="font-display text-3xl font-bold tracking-[-0.025em] text-zinc-950 sm:text-4xl dark:text-white">
              {category.name}
            </h1>
          </div>
          <p className="mt-4 text-[15px] leading-relaxed text-zinc-600 sm:text-base dark:text-zinc-400">
            {category.description}
          </p>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <Lock className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
            <span>Processed locally in your browser</span>
            <span aria-hidden="true">·</span>
            <span>{category.acceptedFormatsLabel}</span>
          </p>
        </div>

        <Link
          to="/tools"
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-800 dark:bg-[#13161F] dark:text-zinc-200 dark:hover:bg-zinc-800 whitespace-nowrap self-start shrink-0"
        >
          <span>All Tools</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Files passed from Home Dropzone */}
      {routedFiles.length > 0 && (
        <div className="mt-8 rounded-2xl border border-violet-200/80 bg-violet-50/70 p-5 dark:border-violet-500/30 dark:bg-violet-500/10">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                File detected from Home dropzone
              </p>
              <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-300">
                {routedFiles.map((f) => `${f.name} (${formatBytes(f.size)})`).join(' · ')}
              </p>
            </div>
            <Link
              to="/inspector"
              state={{ files: routedFiles }}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-violet-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-violet-700 whitespace-nowrap shrink-0"
            >
              <SearchCode className="h-3.5 w-3.5" />
              <span>Inspect metadata now</span>
            </Link>
          </div>
        </div>
      )}

      {/* Honest Phase 1 transparency note */}
      <div className="mt-8 flex items-start gap-3 rounded-2xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-[#13161F]">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-violet-600 dark:text-violet-400" />
        <div className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          <span className="font-semibold text-zinc-900 dark:text-zinc-100">
            Real browser engines only — zero fake conversions.
          </span>{' '}
          Phase 1 provides the full workspace shell, routing, search, favorites, and the live{' '}
          <Link
            to="/inspector"
            className="font-medium text-violet-600 underline decoration-violet-400/50 underline-offset-2 hover:text-violet-700 dark:text-violet-400"
          >
            File Inspector
          </Link>
          . The open-source JS/WASM conversion engines listed below are scheduled for upcoming phases and will never show simulated progress bars or mock downloads.
        </div>
      </div>

      {/* Category Tools List */}
      <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
        {tools.map((tool) => {
          const fav = isFavorite(tool.id);
          return (
            <section
              key={tool.id}
              id={tool.slug}
              className="scroll-mt-24 rounded-2xl border border-zinc-200/80 bg-white p-6 subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <span
                    className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${category.accentBg} ${category.accentText}`}
                  >
                    <ToolIcon name={tool.iconName} className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                      {tool.name}
                    </h2>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Outputs: {tool.outputFormats.join(' · ')}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => toggleFavorite(tool.id)}
                  aria-label={fav ? `Remove ${tool.name} from favorites` : `Save ${tool.name} to favorites`}
                  aria-pressed={fav}
                  className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                    fav
                      ? 'text-rose-500 hover:bg-rose-500/10'
                      : 'text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200'
                  }`}
                >
                  <Heart className={`h-[18px] w-[18px] ${fav ? 'fill-current' : ''}`} />
                </button>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                {tool.description}
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4 text-xs text-zinc-500 dark:border-zinc-800/80 dark:text-zinc-400">
                <span>{tool.engineHint}</span>
                <span className="font-medium text-zinc-700 dark:text-zinc-300">
                  Engine scheduled for Phase 2+
                </span>
              </div>
            </section>
          );
        })}
      </div>

      {/* Category Dropzone */}
      <div className="mt-10">
        <h2 className="mb-4 font-display text-xl font-semibold text-zinc-900 dark:text-zinc-50">
          Inspect {category.shortName} files locally
        </h2>
        <Dropzone
          compact
          accept={acceptString}
          title={`Drop ${category.shortName} files to inspect metadata`}
          subtitle={`Verify file size, MIME type, SHA-256 checksum, and raw hex header right in your browser.`}
        />
      </div>
    </div>
  );
}
