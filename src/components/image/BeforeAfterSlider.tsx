import { useRef, useState } from 'react';
import { MoveHorizontal } from 'lucide-react';

interface BeforeAfterSliderProps {
  beforeUrl: string;
  afterUrl: string;
  beforeLabel?: string;
  afterLabel?: string;
  alt?: string;
}

export function BeforeAfterSlider({
  beforeUrl,
  afterUrl,
  beforeLabel = 'Original',
  afterLabel = 'Edited',
  alt = 'Image comparison preview',
}: BeforeAfterSliderProps) {
  const [position, setPosition] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);

  const updateFromClientX = (clientX: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setPosition(Math.max(0, Math.min(100, pct)));
  };

  return (
    <div className="space-y-2.5">
      <div
        ref={containerRef}
        onPointerMove={(e) => {
          if (e.buttons === 1) updateFromClientX(e.clientX);
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromClientX(e.clientX);
        }}
        className="relative select-none overflow-hidden rounded-2xl border border-zinc-200/80 bg-[linear-gradient(45deg,#e5e7eb_25%,transparent_25%),linear-gradient(-45deg,#e5e7eb_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#e5e7eb_75%),linear-gradient(-45deg,transparent_75%,#e5e7eb_75%)] bg-[length:20px_20px] bg-[position:0_0,0_10px,10px_-10px,-10px_0] dark:border-zinc-800 dark:bg-[linear-gradient(45deg,#1f2937_25%,transparent_25%),linear-gradient(-45deg,#1f2937_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#1f2937_75%),linear-gradient(-45deg,transparent_75%,#1f2937_75%)] touch-none cursor-ew-resize"
      >
        <div className="flex max-h-[460px] min-h-[260px] items-center justify-center">
          {/* Processed ("After") base layer */}
          <img
            src={afterUrl}
            alt={`${alt} — ${afterLabel}`}
            draggable={false}
            className="block max-h-[460px] w-full object-contain"
          />

          {/* Original ("Before") clipped layer */}
          <div
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
            style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
          >
            <img
              src={beforeUrl}
              alt={`${alt} — ${beforeLabel}`}
              draggable={false}
              className="block max-h-[460px] w-full object-contain"
            />
          </div>
        </div>

        {/* Vertical divider & handle */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 w-[2px] bg-white shadow-[0_0_8px_rgba(0,0,0,0.45)]"
          style={{ left: `${position}%` }}
        >
          <span className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/80 bg-zinc-900/80 text-white shadow-lg backdrop-blur-sm">
            <MoveHorizontal className="h-4 w-4" />
          </span>
        </div>

        {/* Corner labels */}
        <span className="pointer-events-none absolute left-3 top-3 rounded-lg bg-zinc-950/70 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
          {beforeLabel}
        </span>
        <span className="pointer-events-none absolute right-3 top-3 rounded-lg bg-violet-600/85 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
          {afterLabel}
        </span>
      </div>

      {/* Accessible keyboard slider */}
      <div className="flex items-center gap-3 px-1">
        <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
          Compare
        </span>
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(position)}
          onChange={(e) => setPosition(Number(e.target.value))}
          aria-label="Before and after comparison position"
          className="w-full accent-violet-600"
        />
        <span className="w-10 text-right font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
          {Math.round(position)}%
        </span>
      </div>
    </div>
  );
}
