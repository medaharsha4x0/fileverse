import { Link } from 'react-router-dom';
import { ArrowRight, Heart, Trash2 } from 'lucide-react';
import { ToolCard } from '../components/ToolCard';
import { useApp } from '../context/AppContext';
import { TOOLS } from '../data/tools';

export function FavoritesPage() {
  const { favoriteIds, clearFavorites } = useApp();
  const favoriteTools = TOOLS.filter((tool) => favoriteIds.includes(tool.id));

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-[-0.025em] text-zinc-950 sm:text-4xl dark:text-white">
            Favorites
          </h1>
          <p className="mt-2 text-[15px] text-zinc-600 dark:text-zinc-400">
            Quick access to your saved tools. Stored privately in your browser&apos;s localStorage.
          </p>
        </div>

        {favoriteTools.length > 0 && (
          <button
            type="button"
            onClick={clearFavorites}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-4 text-xs font-medium text-zinc-600 transition-colors hover:border-rose-300 hover:text-rose-600 dark:border-zinc-800 dark:bg-[#13161F] dark:text-zinc-300 dark:hover:border-rose-500/40 dark:hover:text-rose-400 whitespace-nowrap self-start shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear all</span>
          </button>
        )}
      </div>

      {favoriteTools.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-zinc-200/80 bg-white px-6 py-20 text-center subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
          <Heart className="mx-auto h-10 w-10 text-zinc-300 dark:text-zinc-600" />
          <h2 className="mt-4 font-display text-xl font-semibold text-zinc-900 dark:text-zinc-100">
            No favorite tools saved yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-500 dark:text-zinc-400">
            Tap the heart icon on any tool card or inside search results to pin it here for one-click access.
          </p>
          <Link
            to="/tools"
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-violet-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-violet-700"
          >
            <span>Explore All Tools</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {favoriteTools.map((tool) => (
            <ToolCard key={tool.id} tool={tool} showCategory />
          ))}
        </div>
      )}
    </div>
  );
}
