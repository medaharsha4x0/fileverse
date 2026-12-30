import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Heart,
  Loader2,
  Lock,
  Music,
  Volume2,
  X,
} from 'lucide-react';
import { AudioWaveformPlayer } from '../components/media/AudioWaveformPlayer';
import { downloadBlob, FileDropzone, formatFileSize } from '../components/upload';
import { useApp } from '../context/AppContext';
import {
  convertAudioFile,
  extractAudioWaveformPeaks,
  formatSeconds,
  isFFmpegLoaded,
  type AudioBitrate,
  type AudioOutputFormat,
} from '../services/media';

const MAX_AUDIO_SIZE = 250 * 1024 * 1024;

const AUDIO_FORMATS: { id: AudioOutputFormat; label: string; lossless: boolean }[] = [
  { id: 'mp3', label: 'MP3', lossless: false },
  { id: 'wav', label: 'WAV', lossless: true },
  { id: 'ogg', label: 'OGG', lossless: false },
  { id: 'aac', label: 'AAC', lossless: false },
  { id: 'flac', label: 'FLAC', lossless: true },
  { id: 'm4a', label: 'M4A', lossless: false },
];

const BITRATES: AudioBitrate[] = ['96k', '128k', '192k', '256k', '320k'];

export function AudioToolsPage() {
  const location = useLocation();
  const { isFavorite, toggleFavorite } = useApp();
  const fav = isFavorite('audio-converter');

  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [peaks, setPeaks] = useState<number[]>([]);
  const [duration, setDuration] = useState<number>(0);

  const [format, setFormat] = useState<AudioOutputFormat>('mp3');
  const [bitrate, setBitrate] = useState<AudioBitrate>('192k');
  const [volumePct, setVolumePct] = useState(100);
  const [trimEnabled, setTrimEnabled] = useState(false);
  const [trimStart, setTrimStart] = useState(0);
  const [trimEnd, setTrimEnd] = useState(0);

  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('');
  const [engineReady, setEngineReady] = useState(isFFmpegLoaded);
  const [error, setError] = useState<string | null>(null);

  const [result, setResult] = useState<{
    blob: Blob;
    fileName: string;
    url: string;
  } | null>(null);

  const sourceUrlRef = useRef<string | null>(null);
  const resultUrlRef = useRef<string | null>(null);
  sourceUrlRef.current = sourceUrl;
  resultUrlRef.current = result?.url ?? null;

  useEffect(() => {
    return () => {
      if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
    };
  }, []);

  const loadAudio = async (file: File) => {
    if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
    if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
    const url = URL.createObjectURL(file);
    setSourceFile(file);
    setSourceUrl(url);
    setResult(null);
    setError(null);
    setTrimEnabled(false);
    setPeaks(Array.from({ length: 90 }, () => 0.15));
    setDuration(0);

    try {
      const wave = await extractAudioWaveformPeaks(file, 110);
      setPeaks(wave.peaks);
      setDuration(wave.duration);
      setTrimStart(0);
      setTrimEnd(Number(wave.duration.toFixed(1)));
    } catch {
      // Fallback: read duration from native audio element if browser cannot decode format (e.g. exotic codec)
      const audio = document.createElement('audio');
      audio.preload = 'metadata';
      audio.onloadedmetadata = () => {
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          setDuration(audio.duration);
          setTrimStart(0);
          setTrimEnd(Number(audio.duration.toFixed(1)));
        }
      };
      audio.src = url;
    }
  };

  useEffect(() => {
    const routed = (location.state as { files?: File[] } | null)?.files?.[0];
    if (routed && (routed.type.startsWith('audio/') || /\.(mp3|wav|ogg|aac|flac|m4a)$/i.test(routed.name))) {
      void loadAudio(routed);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  const handleConvert = async () => {
    if (!sourceFile) return;
    if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
    setResult(null);
    setError(null);
    setIsProcessing(true);
    setProgress(2);
    setStatusText(isFFmpegLoaded() ? 'Starting conversion...' : 'Loading audio engine...');

    try {
      const out = await convertAudioFile(
        sourceFile,
        {
          format,
          bitrate,
          volume: volumePct / 100,
          trimStart: trimEnabled ? trimStart : undefined,
          trimEnd: trimEnabled && duration > 0 ? trimEnd : undefined,
          duration: duration > 0 ? duration : undefined,
        },
        (pct, msg) => {
          setProgress(pct);
          if (msg) setStatusText(msg);
          if (isFFmpegLoaded()) setEngineReady(true);
        },
      );

      setEngineReady(true);
      setResult({
        blob: out.blob,
        fileName: out.fileName,
        url: URL.createObjectURL(out.blob),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Audio conversion failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  const activeFormatMeta = AUDIO_FORMATS.find((f) => f.id === format);

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-3.5">
          <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400">
            <Music className="h-6 w-6" />
          </span>
          <div>
            <h1 className="font-display text-3xl font-bold tracking-[-0.025em] text-zinc-950 sm:text-4xl dark:text-white">
              Audio Converter
            </h1>
            <p className="mt-1 text-sm text-zinc-600 sm:text-[15px] dark:text-zinc-400">
              Convert between MP3, WAV, OGG, AAC, FLAC, and M4A with waveform preview, trim, volume, and bitrate controls.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
            <Lock className="h-3.5 w-3.5" />
            <span>{engineReady ? 'Audio engine loaded locally' : 'Engine loads only on demand'}</span>
          </p>
          <button
            type="button"
            onClick={() => toggleFavorite('audio-converter')}
            aria-label={fav ? 'Remove Audio Converter from favorites' : 'Save Audio Converter to favorites'}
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

      <div className="mt-8 space-y-6">
        {!sourceFile || !sourceUrl ? (
          <FileDropzone
            accept="audio/*,.mp3,.wav,.ogg,.aac,.flac,.m4a,.opus"
            allowedMimeTypes={['audio/*']}
            allowedExtensions={['mp3', 'wav', 'ogg', 'aac', 'flac', 'm4a', 'opus']}
            maxFileSizeBytes={MAX_AUDIO_SIZE}
            multiple={false}
            title="Drop an audio file to convert or trim"
            subtitle="Supports MP3, WAV, OGG, AAC, FLAC, and M4A. Preview the waveform immediately with zero uploads."
            formatsHint="MP3 · WAV · OGG · AAC · FLAC · M4A · Max 250 MB"
            onFilesValidated={(accepted) => {
              if (accepted[0]) void loadAudio(accepted[0].file);
            }}
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Waveform & Playback */}
            <div className="space-y-4 lg:col-span-7">
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-200/80 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-[#13161F]">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {sourceFile.name}
                  </p>
                  <p className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                    {formatFileSize(sourceFile.size)}
                    {duration > 0 ? ` · ${formatSeconds(duration)}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
                    if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
                    setSourceFile(null);
                    setSourceUrl(null);
                    setResult(null);
                    setError(null);
                  }}
                  aria-label="Remove audio"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <AudioWaveformPlayer
                src={sourceUrl}
                peaks={peaks}
                duration={duration}
                trimStart={trimEnabled ? trimStart : 0}
                trimEnd={trimEnabled && duration > 0 ? trimEnd : undefined}
                label="Original waveform (click to seek)"
              />

              {isProcessing && (
                <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-[#13161F]">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="inline-flex items-center gap-2 font-medium text-zinc-900 dark:text-zinc-100">
                      <Loader2 className="h-4 w-4 animate-spin text-violet-600 dark:text-violet-400" />
                      <span>{statusText}</span>
                    </span>
                    <span className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                      {progress}%
                    </span>
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-zinc-200/80 dark:bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-violet-600 transition-all duration-150 dark:bg-violet-500"
                      style={{ width: `${progress}%` }}
                      role="progressbar"
                      aria-valuenow={progress}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    />
                  </div>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-2xl border border-rose-200/90 bg-rose-50/85 p-4 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p className="break-words leading-relaxed">{error}</p>
                </div>
              )}

              {result && !isProcessing && (
                <div className="space-y-4 rounded-2xl border border-emerald-200/90 bg-emerald-50/70 p-5 dark:border-emerald-500/30 dark:bg-emerald-500/10">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-3">
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                          {result.fileName}
                        </p>
                        <p className="font-mono text-xs tabular-nums text-zinc-600 dark:text-zinc-300">
                          {formatFileSize(result.blob.size)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => downloadBlob(result.blob, result.fileName)}
                      className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white hover:bg-violet-700 whitespace-nowrap"
                    >
                      <Download className="h-4 w-4" />
                      <span>Download</span>
                    </button>
                  </div>
                  <audio src={result.url} controls className="w-full" />
                </div>
              )}
            </div>

            {/* Audio Controls */}
            <div className="lg:col-span-5">
              <div className="space-y-5 rounded-2xl border border-zinc-200/80 bg-white p-6 subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
                <div>
                  <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Output format
                  </p>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {AUDIO_FORMATS.map((fmt) => (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => setFormat(fmt.id)}
                        className={`rounded-xl border py-2.5 text-xs font-semibold transition-colors ${
                          format === fmt.id
                            ? 'border-violet-600 bg-violet-600 text-white'
                            : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800'
                        }`}
                      >
                        {fmt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {activeFormatMeta && !activeFormatMeta.lossless ? (
                  <div>
                    <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                      Bitrate
                    </p>
                    <div className="mt-2 grid grid-cols-5 gap-1.5">
                      {BITRATES.map((br) => (
                        <button
                          key={br}
                          type="button"
                          onClick={() => setBitrate(br)}
                          className={`rounded-lg border py-2 font-mono text-[11px] font-medium tabular-nums transition-colors ${
                            bitrate === br
                              ? 'border-violet-600 bg-violet-500/10 text-violet-700 dark:text-violet-300'
                              : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800'
                          }`}
                        >
                          {br}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {format.toUpperCase()} uses lossless encoding — bitrate selection is not required.
                  </p>
                )}

                <div>
                  <label
                    htmlFor="aud-volume"
                    className="flex items-center justify-between text-xs font-medium text-zinc-700 dark:text-zinc-300"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Volume2 className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                      <span>Volume adjustment</span>
                    </span>
                    <span className="font-mono tabular-nums">{volumePct}%</span>
                  </label>
                  <input
                    id="aud-volume"
                    type="range"
                    min={10}
                    max={250}
                    step={5}
                    value={volumePct}
                    onChange={(e) => setVolumePct(Number(e.target.value))}
                    className="mt-2 w-full accent-violet-600"
                  />
                </div>

                {/* Trim */}
                <div className="space-y-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
                  <label className="flex items-center justify-between text-sm font-medium text-zinc-800 dark:text-zinc-200">
                    <span>Trim audio</span>
                    <input
                      type="checkbox"
                      checked={trimEnabled}
                      onChange={(e) => setTrimEnabled(e.target.checked)}
                      className="h-4 w-4 accent-violet-600"
                    />
                  </label>
                  {trimEnabled && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="aud-start" className="block text-[11px] font-medium text-zinc-500">
                          Start (seconds)
                        </label>
                        <input
                          id="aud-start"
                          type="number"
                          min={0}
                          max={Math.max(0, trimEnd - 0.5)}
                          step={0.5}
                          value={trimStart}
                          onChange={(e) => setTrimStart(Math.max(0, Number(e.target.value) || 0))}
                          className="mt-1 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 font-mono text-sm tabular-nums text-zinc-900 focus:border-violet-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                        />
                      </div>
                      <div>
                        <label htmlFor="aud-end" className="block text-[11px] font-medium text-zinc-500">
                          End (seconds)
                        </label>
                        <input
                          id="aud-end"
                          type="number"
                          min={trimStart + 0.5}
                          max={duration > 0 ? duration : undefined}
                          step={0.5}
                          value={trimEnd}
                          onChange={(e) =>
                            setTrimEnd(Math.max(trimStart + 0.5, Number(e.target.value) || 1))
                          }
                          className="mt-1 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 font-mono text-sm tabular-nums text-zinc-900 focus:border-violet-500 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => void handleConvert()}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-violet-700 disabled:opacity-50"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>{statusText || 'Converting...'}</span>
                    </>
                  ) : (
                    <span>Convert to {format.toUpperCase()}</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
