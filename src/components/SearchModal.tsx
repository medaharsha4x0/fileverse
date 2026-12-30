import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Heart, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { CATEGORIES, getCategoryById, TOOLS } from '../data/tools';
import { ToolIcon } from './ToolIcon';

export function SearchModal() {
  const { isSearchOpen, closeSearch, isFavorite, toggleFavorite } = useApp();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const filteredTools = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      return TOOLS;
    }
    return TOOLS.filter((tool) => {
      const cat = getCategoryById(tool.category);
      const haystack = [
        tool.name,
        tool.description,
        cat.name,
        ...tool.keywords,
        ...tool.outputFormats,
        ...tool.acceptedExtensions,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(trimmed);
    });
  }, [query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, isSearchOpen]);

  useEffect(() => {
    if (!isSearchOpen) return;
    const activeTool = filteredTools[activeIndex];
    if (!activeTool) return;
    document.getElementById(`search-option-${activeTool.id}`)?.scrollIntoView({
      block: 'nearest',
    });
  }, [activeIndex, filteredTools, isSearchOpen]);

  useEffect(() => {
    if (!isSearchOpen) {
      setQuery('');
      return;
    }
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
    document.body.style.overflow = 'hidden';
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = '';
    };
  }, [isSearchOpen]);

  const handleSelect = (route: string) => {
    closeSearch();
    navigate(route);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      closeSearch();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) =>
        filteredTools.length === 0 ? 0 : (prev + 1) % filteredTools.length,
      );
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) =>
        filteredTools.length === 0
          ? 0
          : (prev - 1 + filteredTools.length) % filteredTools.length,
      );
      return;
    }
    if (event.key === 'Enter' && filteredTools[activeIndex]) {
      event.preventDefault();
      handleSelect(filteredTools[activeIndex].route);
    }
  };

  return (
    <AnimatePresence>
      {isSearchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[10vh] sm:pt-[14vh]"
          role="dialog"
          aria-modal="true"
          aria-label="Search FILEVERSE tools"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={closeSearch}
            className="absolute inset-0 bg-zinc-950/45 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-2xl overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-2xl dark:border-zinc-800 dark:bg-[#13161F]"
          >
            <div className="flex items-center gap-3 border-b border-zinc-200/80 px-4 py-3.5 dark:border-zinc-800">
              <Search className="h-5 w-5 shrink-0 text-zinc-400" />
              <input
                ref={inputRef}
                type="text"
                role="combobox"
                aria-expanded={true}
                aria-controls="search-results-listbox"
                aria-autocomplete="list"
                aria-activedescendant={
                  filteredTools[activeIndex]
                    ? `search-option-${filteredTools[activeIndex].id}`
                    : undefined
                }
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Search tools, formats, or extensions (e.g. pdf, mp3, webp)..."
                aria-label="Search tools"
                className="w-full bg-transparent text-[15px] text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100 dark:placeholder:text-zinc-500"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={closeSearch}
                aria-label="Close search"
                className="rounded-lg border border-zinc-200 px-2 py-1 font-mono text-[11px] font-medium text-zinc-500 transition-colors hover:text-zinc-900 dark:border-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-100"
              >
                ESC
              </button>
            </div>

            {!query.trim() && (
              <div className="flex flex-wrap items-center gap-1.5 border-b border-zinc-200/60 px-4 py-2.5 dark:border-zinc-800/70">
                {CATEGORIES.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => handleSelect(category.route)}
                    className="rounded-lg bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-700 transition-colors hover:bg-violet-500/10 hover:text-violet-700 dark:bg-zinc-800/80 dark:text-zinc-300 dark:hover:bg-violet-500/20 dark:hover:text-violet-300"
                  >
                    {category.shortName}
                  </button>
                ))}
              </div>
            )}

            <div className="max-h-[54vh] overflow-y-auto p-2">
              {filteredTools.length === 0 ? (
                <div className="px-4 py-12 text-center">
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    No tools matched &ldquo;{query}&rdquo;
                  </p>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    Try searching for PDF, PNG, MP3, ZIP, OCR, or File Inspector.
                  </p>
                </div>
              ) : (
                <ul
                  id="search-results-listbox"
                  role="listbox"
                  aria-label="Matching tools"
                  className="space-y-0.5"
                >
                  {filteredTools.map((tool, index) => {
                    const cat = getCategoryById(tool.category);
                    const active = index === activeIndex;
                    const fav = isFavorite(tool.id);

                    return (
                      <li
                        key={tool.id}
                        id={`search-option-${tool.id}`}
                        role="option"
                        aria-selected={active}
                      >
                        <div
                          onMouseEnter={() => setActiveIndex(index)}
                          className={`group flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors ${
                            active
                              ? 'bg-violet-500/10 dark:bg-violet-500/15'
                              : 'hover:bg-zinc-100/80 dark:hover:bg-zinc-800/50'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleSelect(tool.route)}
                            className="flex min-w-0 flex-1 items-center gap-3 text-left"
                          >
                            <span
                              className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${cat.accentBg} ${cat.accentText}`}
                            >
                              <ToolIcon name={tool.iconName} className="h-4 w-4" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex items-center gap-2">
                                <span className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                                  {tool.name}
                                </span>
                                <span className="text-xs text-zinc-400 dark:text-zinc-500">
                                  · {cat.shortName}
                                </span>
                                {tool.availability === 'live' && (
                                  <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                                    · Ready
                                  </span>
                                )}
                              </span>
                              <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">
                                {tool.description}
                              </span>
                            </span>
                          </button>

                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleFavorite(tool.id);
                              }}
                              aria-label={
                                fav ? `Remove ${tool.name} from favorites` : `Save ${tool.name} to favorites`
                              }
                              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                                fav
                                  ? 'text-rose-500 hover:bg-rose-500/10'
                                  : 'text-zinc-400 hover:bg-zinc-200/70 hover:text-zinc-700 dark:hover:bg-zinc-700 dark:hover:text-zinc-200'
                              }`}
                            >
                              <Heart className={`h-4 w-4 ${fav ? 'fill-current' : ''}`} />
                            </button>
                            <ArrowRight className="h-4 w-4 text-zinc-400 opacity-0 transition-opacity group-hover:opacity-100" />
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-zinc-200/70 px-4 py-2.5 text-[11px] text-zinc-500 dark:border-zinc-800/70 dark:text-zinc-400">
              <span>Use arrow keys to navigate, Enter to open</span>
              <span className="tabular-nums">{filteredTools.length} tools</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
