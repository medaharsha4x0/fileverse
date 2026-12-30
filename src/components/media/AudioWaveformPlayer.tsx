import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { formatSeconds } from '../../services/media';

interface AudioWaveformPlayerProps {
  src: string;
  peaks: number[];
  duration: number;
  trimStart?: number;
  trimEnd?: number;
  label?: string;
}

export function AudioWaveformPlayer({
  src,
  peaks,
  duration,
  trimStart = 0,
  trimEnd,
  label = 'Audio preview',
}: AudioWaveformPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);

  const effectiveDuration = duration > 0 ? duration : 1;
  const effectiveEnd = trimEnd !== undefined ? trimEnd : effectiveDuration;

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
  }, [src]);

  // Draw crisp responsive waveform canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(100, Math.floor(rect.width));
    const height = Math.max(48, Math.floor(rect.height));

    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const isDark = document.documentElement.classList.contains('dark');
    const trimStartX = (Math.max(0, trimStart) / effectiveDuration) * width;
    const trimEndX = (Math.min(effectiveDuration, effectiveEnd) / effectiveDuration) * width;
    const playheadX = (currentTime / effectiveDuration) * width;

    // Subtle shaded regions outside the trim selection
    if (trimStartX > 1 || trimEndX < width - 1) {
      ctx.fillStyle = isDark ? 'rgba(9, 9, 11, 0.55)' : 'rgba(228, 228, 231, 0.55)';
      ctx.fillRect(0, 0, trimStartX, height);
      ctx.fillRect(trimEndX, 0, width - trimEndX, height);
    }

    const barCount = Math.max(1, peaks.length);
    const step = width / barCount;
    const barWidth = Math.max(2, step * 0.58);
    const centerY = height / 2;

    for (let i = 0; i < barCount; i += 1) {
      const x = i * step + (step - barWidth) / 2;
      const amp = Math.max(0.08, peaks[i] ?? 0.1);
      const barHeight = amp * (height * 0.78);
      const y = centerY - barHeight / 2;

      const inTrim = x + barWidth >= trimStartX && x <= trimEndX;
      const played = x <= playheadX;

      if (played && inTrim) {
        ctx.fillStyle = '#7c3aed';
      } else if (inTrim) {
        ctx.fillStyle = isDark ? '#52525b' : '#cbd5e1';
      } else {
        ctx.fillStyle = isDark ? '#27272a' : '#e4e4e7';
      }

      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(x, y, barWidth, barHeight, 2);
      } else {
        ctx.rect(x, y, barWidth, barHeight);
      }
      ctx.fill();
    }

    // Playhead line
    ctx.fillStyle = '#6366f1';
    ctx.fillRect(Math.max(0, Math.min(width - 2, playheadX)), 0, 2, height);
  }, [peaks, currentTime, effectiveDuration, trimStart, effectiveEnd]);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      if (audio.currentTime < trimStart || audio.currentTime >= effectiveEnd) {
        audio.currentTime = trimStart;
      }
      await audio.play();
      setIsPlaying(true);
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  };

  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    const audio = audioRef.current;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!audio || rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const target = ratio * effectiveDuration;
    audio.currentTime = target;
    setCurrentTime(target);
  };

  return (
    <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onTimeUpdate={(e) => {
          const t = e.currentTarget.currentTime;
          setCurrentTime(t);
          if (trimEnd !== undefined && trimEnd < effectiveDuration - 0.05 && t >= trimEnd) {
            e.currentTarget.pause();
            setIsPlaying(false);
          }
        }}
        onEnded={() => setIsPlaying(false)}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
      />

      <div className="flex items-center gap-3.5">
        <button
          type="button"
          onClick={() => void togglePlay()}
          aria-label={isPlaying ? `Pause ${label}` : `Play ${label}`}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white transition-colors hover:bg-violet-700"
        >
          {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 translate-x-[1px]" />}
        </button>

        <div className="min-w-0 flex-1">
          <canvas
            ref={canvasRef}
            onClick={handleCanvasClick}
            className="h-16 w-full cursor-pointer rounded-lg"
            aria-label="Interactive audio waveform — click to seek"
          />
          <div className="mt-1 flex items-center justify-between font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
            <span>{formatSeconds(currentTime)}</span>
            <span className="truncate px-2 font-sans text-zinc-400">{label}</span>
            <span>{formatSeconds(effectiveDuration)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
