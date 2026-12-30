import { Link } from 'react-router-dom';
import { ArrowUpRight, Heart } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getCategoryById } from '../data/tools';
import type { ToolDefinition } from '../types';
import { ToolIcon } from './ToolIcon';

interface ToolCardProps {
  tool: ToolDefinition;
  showCategory?: boolean;
}

export function ToolCard({ tool, showCategory = false }: ToolCardProps) {
  const { isFavorite, toggleFavorite } = useApp();
  const fav = isFavorite(tool.id);
  const category = getCategoryById(tool.category);

  return (
    <div className="group relative flex h-full flex-col rounded-2xl border border-zinc-200/80 bg-white p-5 subtle-card-shadow transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-300/90 dark:border-zinc-800/90 dark:bg-[#13161F] dark:hover:border-violet-500/50">
      <div className="flex items-start justify-between gap-3">
        <span
          className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${category.accentBg} ${category.accentText}`}
        >
          <ToolIcon name={tool.iconName} className="h-5 w-5" />
        </span>

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleFavorite(tool.id);
          }}
          aria-label={fav ? `Remove ${tool.name} from favorites` : `Add ${tool.name} to favorites`}
          aria-pressed={fav}
          className={`relative z-10 inline-flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
            fav
              ? 'text-rose-500 hover:bg-rose-500/10'
              : 'text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200'
          }`}
        >
          <Heart className={`h-[17px] w-[17px] ${fav ? 'fill-current' : ''}`} />
        </button>
      </div>

      <Link
        to={tool.route}
        className="mt-4 flex flex-1 flex-col after:absolute after:inset-0 after:rounded-2xl"
      >
        <h3 className="font-display text-[16px] font-semibold tracking-[-0.01em] text-zinc-900 transition-colors group-hover:text-violet-600 dark:text-zinc-50 dark:group-hover:text-violet-400">
          {tool.name}
        </h3>
        <p className="mt-1.5 flex-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          {tool.description}
        </p>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-zinc-100 pt-3.5 text-xs text-zinc-500 dark:border-zinc-800/80 dark:text-zinc-400">
          <span className="truncate">
            {showCategory ? `${category.shortName} · ` : ''}
            {tool.outputFormats.slice(0, 3).join(' · ')}
            {tool.availability === 'live' ? ' · Ready' : ' · Phase 2+'}
          </span>
          <ArrowUpRight className="h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-violet-600 dark:group-hover:text-violet-400" />
        </div>
      </Link>
    </div>
  );
}
