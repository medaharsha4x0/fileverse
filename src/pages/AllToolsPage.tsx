import { useMemo, useState } from 'react';
import { Heart, Search, X } from 'lucide-react';
import { ToolCard } from '../components/ToolCard';
import { useApp } from '../context/AppContext';
import { CATEGORIES, getCategoryById, TOOLS } from '../data/tools';
import type { ToolCategoryId } from '../types';

type FilterValue = 'all' | 'favorites' | ToolCategoryId;

export function AllToolsPage() {
  const { isFavorite, favoriteCount } = useApp();
  const [selectedFilter, setSelectedFilter] = useState<FilterValue>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TOOLS.filter((tool) => {
      if (selectedFilter === 'favorites' && !isFavorite(tool.id)) return false;
      if (
        selectedFilter !== 'all' &&
        selectedFilter !== 'favorites' &&
        tool.category !== selectedFilter
      ) {
        return false;
      }
      if (!q) return true;
      const cat = getCategoryById(tool.category);
      return [
        tool.name,
        tool.description,
        cat.name,
        ...tool.keywords,
        ...tool.outputFormats,
        ...tool.acceptedExtensions,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [selectedFilter, searchQuery, isFavorite]);

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-[-0.025em] text-zinc-950 sm:text-4xl dark:text-white">
            All Tools
          </h1>
          <p className="mt-2 max-w-2xl text-[15px] text-zinc-600 dark:text-zinc-400">
            Browse every FILEVERSE converter, optimizer, archive tool, OCR engine, and local utility.
          </p>
        </div>
        <p className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
          {filteredTools.length} of {TOOLS.length} tools shown
        </p>
      </div>

      {/* Filter & Search bar */}
      <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-zinc-200/55 p-1.5 dark:bg-zinc-900">
          <button
            type="button"
            onClick={() => setSelectedFilter('all')}
            className={`rounded-xl px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
              selectedFilter === 'all'
                ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-white'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            All ({TOOLS.length})
          </button>

          <button
            type="button"
            onClick={() => setSelectedFilter('favorites')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
              selectedFilter === 'favorites'
                ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-white'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            <Heart className="h-3.5 w-3.5" />
            <span>Favorites ({favoriteCount})</span>
          </button>

          {CATEGORIES.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => setSelectedFilter(category.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                selectedFilter === category.id
                  ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-white'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              {category.shortName}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by tool or format..."
            aria-label="Filter tools"
            className="h-11 w-full rounded-xl border border-zinc-200/90 bg-white pl-10 pr-9 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-violet-500 focus:outline-none dark:border-zinc-800 dark:bg-[#13161F] dark:text-zinc-100 dark:placeholder:text-zinc-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear filter"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {filteredTools.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-zinc-200/80 bg-white px-6 py-16 text-center dark:border-zinc-800 dark:bg-[#13161F]">
          <p className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            No matching tools found
          </p>
          <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
            {selectedFilter === 'favorites'
              ? 'Save tools with the heart icon to access them quickly here.'
              : 'Try a different keyword or reset the category filter.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedFilter('all');
              setSearchQuery('');
            }}
            className="mt-5 inline-flex h-10 items-center rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-violet-700"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredTools.map((tool) => (
            <ToolCard key={tool.id} tool={tool} showCategory />
          ))}
        </div>
      )}
    </div>
  );
}
