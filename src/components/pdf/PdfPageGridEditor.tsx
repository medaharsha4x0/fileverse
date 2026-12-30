import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  GripVertical,
  RotateCcw,
  RotateCw,
  Trash2,
} from 'lucide-react';
import type { PdfPageThumbnail } from '../../services/pdf';

export interface EditablePageItem extends PdfPageThumbnail {
  uid: string;
  rotationDelta: number; // 0, 90, 180, 270
}

interface PdfPageGridEditorProps {
  pages: EditablePageItem[];
  mode: 'rotate' | 'organize';
  onChange: (nextPages: EditablePageItem[]) => void;
}

export function PdfPageGridEditor({ pages, mode, onChange }: PdfPageGridEditorProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);

  const rotatePage = (uid: string, delta: number) => {
    onChange(
      pages.map((p) =>
        p.uid === uid ? { ...p, rotationDelta: ((p.rotationDelta + delta) % 360 + 360) % 360 } : p,
      ),
    );
  };

  const rotateAll = (delta: number) => {
    onChange(
      pages.map((p) => ({
        ...p,
        rotationDelta: ((p.rotationDelta + delta) % 360 + 360) % 360,
      })),
    );
  };

  const resetRotations = () => {
    onChange(pages.map((p) => ({ ...p, rotationDelta: 0 })));
  };

  const deletePage = (uid: string) => {
    onChange(pages.filter((p) => p.uid !== uid));
  };

  const movePage = (from: number, to: number) => {
    if (to < 0 || to >= pages.length || from === to) return;
    const copy = [...pages];
    const [moved] = copy.splice(from, 1);
    copy.splice(to, 0, moved);
    onChange(copy);
  };

  const handleDrop = (targetIndex: number) => {
    if (dragIndex !== null && dragIndex !== targetIndex) {
      movePage(dragIndex, targetIndex);
    }
    setDragIndex(null);
    setOverIndex(null);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200/80 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-[#13161F]">
        <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400 tabular-nums">
          {pages.length} {pages.length === 1 ? 'page' : 'pages'}
          {mode === 'organize' ? ' · Drag cards or use arrows to reorder' : ' · Adjust individual or all pages'}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => rotateAll(-90)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>All -90°</span>
          </button>
          <button
            type="button"
            onClick={() => rotateAll(90)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800 whitespace-nowrap"
          >
            <RotateCw className="h-3.5 w-3.5" />
            <span>All +90°</span>
          </button>
          <button
            type="button"
            onClick={() => rotateAll(180)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800 whitespace-nowrap"
          >
            <span>All 180°</span>
          </button>
          <button
            type="button"
            onClick={resetRotations}
            className="inline-flex h-8 items-center rounded-lg px-2.5 text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 whitespace-nowrap"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Page Grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {pages.map((page, index) => {
          const isOver = overIndex === index && dragIndex !== null && dragIndex !== index;
          return (
            <div
              key={page.uid}
              draggable={mode === 'organize'}
              onDragStart={() => setDragIndex(index)}
              onDragOver={(e) => {
                if (mode !== 'organize') return;
                e.preventDefault();
                setOverIndex(index);
              }}
              onDragLeave={() => {
                if (overIndex === index) setOverIndex(null);
              }}
              onDrop={(e) => {
                if (mode !== 'organize') return;
                e.preventDefault();
                handleDrop(index);
              }}
              onDragEnd={() => {
                setDragIndex(null);
                setOverIndex(null);
              }}
              className={`flex flex-col rounded-2xl border bg-white p-3 transition-all dark:bg-[#13161F] ${
                isOver
                  ? 'border-violet-500 ring-2 ring-violet-500/20'
                  : 'border-zinc-200/80 dark:border-zinc-800'
              } ${dragIndex === index ? 'opacity-50' : 'opacity-100'}`}
            >
              <div className="mb-2 flex items-center justify-between gap-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  {mode === 'organize' && (
                    <GripVertical className="h-3.5 w-3.5 cursor-grab text-zinc-400" />
                  )}
                  <span>#{index + 1}</span>
                  {page.pageNumber !== index + 1 && (
                    <span className="text-zinc-400">(orig {page.pageNumber})</span>
                  )}
                </span>
                {page.rotationDelta !== 0 && (
                  <span className="font-mono font-medium text-violet-600 dark:text-violet-400 tabular-nums">
                    {page.rotationDelta}°
                  </span>
                )}
              </div>

              <div className="flex aspect-[3/4] items-center justify-center overflow-hidden rounded-xl bg-zinc-100 p-2 dark:bg-zinc-900">
                <img
                  src={page.dataUrl}
                  alt={`Page ${page.pageNumber}`}
                  draggable={false}
                  style={{ transform: `rotate(${page.rotationDelta}deg)` }}
                  className="max-h-full max-w-full rounded shadow-xs transition-transform duration-200"
                />
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-1">
                <div className="flex items-center gap-0.5">
                  {mode === 'organize' && (
                    <>
                      <button
                        type="button"
                        disabled={index === 0}
                        onClick={() => movePage(index, index - 1)}
                        aria-label={`Move page ${index + 1} earlier`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-30 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={index === pages.length - 1}
                        onClick={() => movePage(index, index + 1)}
                        aria-label={`Move page ${index + 1} later`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-30 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => rotatePage(page.uid, 90)}
                    aria-label={`Rotate page ${index + 1} 90 degrees`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-violet-600 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-violet-400"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                  </button>
                </div>

                {mode === 'organize' && (
                  <button
                    type="button"
                    onClick={() => deletePage(page.uid)}
                    aria-label={`Delete page ${index + 1}`}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
