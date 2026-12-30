import { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowLeftRight,
  Check,
  Copy,
  Download,
  FileUp,
  RotateCcw,
  Trash2,
} from 'lucide-react';

function useCopyState() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copy = async (text: string, key = 'default') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((curr) => (curr === key ? null : curr));
      }, 1800);
    } catch {
      // Ignore clipboard failure
    }
  };
  return { copiedKey, copy };
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function utf8ToBase64(value: string): string {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function base64ToUtf8(value: string): string {
  const cleaned = value.trim().replace(/^data:[^;]+;base64,/i, '').replace(/\s+/g, '');
  if (!cleaned) return '';
  const normalized = cleaned.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}

export function Base64ToolPanel() {
  const [mode, setMode] = useState<'encode' | 'decode'>('encode');
  const [input, setInput] = useState('FILEVERSE — 100% local, UTF-8 safe Base64 encoding.');
  const [fileError, setFileError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { copiedKey, copy } = useCopyState();

  const result = useMemo(() => {
    if (!input) return { output: '', error: null as string | null };
    try {
      return {
        output: mode === 'encode' ? utf8ToBase64(input) : base64ToUtf8(input),
        error: null,
      };
    } catch (err) {
      return {
        output: '',
        error:
          mode === 'decode'
            ? 'Invalid Base64 string or non-UTF-8 byte sequence.'
            : err instanceof Error
              ? err.message
              : 'Unable to encode input.',
      };
    }
  }, [input, mode]);

  const handleFileChange = (file: File | undefined) => {
    setFileError(null);
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setFileError('File exceeds 10 MB limit for browser Base64 preview.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setMode('decode');
        setInput(reader.result);
        setFileName(file.name);
      }
    };
    reader.onerror = () => {
      setFileError('Could not read the selected file.');
    };
    reader.readAsDataURL(file);
  };

  const handleSwap = () => {
    if (result.error || !result.output) {
      setMode((prev) => (prev === 'encode' ? 'decode' : 'encode'));
      return;
    }
    setInput(result.output);
    setFileName(null);
    setMode((prev) => (prev === 'encode' ? 'decode' : 'encode'));
  };

  const byteCount = useMemo(() => new TextEncoder().encode(input).length, [input]);
  const outputByteCount = useMemo(() => new TextEncoder().encode(result.output).length, [result.output]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200/80 bg-white p-4 subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
        <div className="inline-flex rounded-xl bg-zinc-100 p-1 dark:bg-zinc-900">
          <button
            type="button"
            onClick={() => setMode('encode')}
            className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-colors ${
              mode === 'encode'
                ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-white'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            Encode to Base64
          </button>
          <button
            type="button"
            onClick={() => setMode('decode')}
            className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-colors ${
              mode === 'decode'
                ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-white'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
            }`}
          >
            Decode Base64
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={(e) => {
              handleFileChange(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-200 px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <FileUp className="h-3.5 w-3.5" />
            <span>File to Data URL</span>
          </button>
          <button
            type="button"
            onClick={handleSwap}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-200 px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            <span>Swap</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setInput('');
              setFileName(null);
              setFileError(null);
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-200 px-3 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {fileError && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          {fileError}
        </p>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="flex flex-col rounded-2xl border border-zinc-200/80 bg-white p-5 subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="base64-input"
              className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100"
            >
              {mode === 'encode' ? 'Plain Text Input' : 'Base64 / Data URL Input'}
            </label>
            <span className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
              {fileName ? `${fileName} · ` : ''}
              {byteCount.toLocaleString()} bytes
            </span>
          </div>
          <textarea
            id="base64-input"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setFileName(null);
            }}
            spellCheck={false}
            placeholder={
              mode === 'encode'
                ? 'Type or paste UTF-8 text to encode...'
                : 'Paste a Base64 string or data URL to decode...'
            }
            className="mt-3 min-h-[260px] w-full flex-1 resize-y rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 font-mono text-xs leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-violet-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-100"
          />
        </div>

        <div className="flex flex-col rounded-2xl border border-zinc-200/80 bg-white p-5 subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {mode === 'encode' ? 'Base64 Output' : 'Decoded UTF-8 Output'}
            </h3>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                {outputByteCount.toLocaleString()} bytes
              </span>
              <button
                type="button"
                disabled={!result.output || Boolean(result.error)}
                onClick={() => void copy(result.output, 'b64')}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                {copiedKey === 'b64' ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
              <button
                type="button"
                disabled={!result.output || Boolean(result.error)}
                onClick={() =>
                  downloadBlob(
                    new Blob([result.output], { type: 'text/plain;charset=utf-8' }),
                    mode === 'encode' ? 'encoded.b64.txt' : 'decoded.txt',
                  )
                }
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 px-2.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <Download className="h-3.5 w-3.5" />
                <span>TXT</span>
              </button>
            </div>
          </div>

          {result.error ? (
            <div className="mt-3 flex min-h-[260px] flex-1 items-center justify-center rounded-xl border border-rose-200 bg-rose-50/70 p-6 text-center text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
              {result.error}
            </div>
          ) : (
            <textarea
              readOnly
              value={result.output}
              spellCheck={false}
              placeholder="Result will appear here instantly..."
              className="mt-3 min-h-[260px] w-full flex-1 resize-y rounded-xl border border-zinc-200 bg-zinc-50/80 p-4 font-mono text-xs leading-relaxed text-zinc-900 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-100"
            />
          )}
        </div>
      </div>
    </div>
  );
}

const SAMPLE_JSON = `{
  "app": "FILEVERSE",
  "privacy": "local-only",
  "features": ["OCR", "ZIP", "CSV-XLSX", "SHA-256", "QR"],
  "version": 6
}`;

export function JsonFormatterPanel() {
  const [input, setInput] = useState(SAMPLE_JSON);
  const [indent, setIndent] = useState<2 | 4>(2);
  const { copiedKey, copy } = useCopyState();

  const parsed = useMemo(() => {
    const trimmed = input.trim();
    if (!trimmed) {
      return {
        valid: null as boolean | null,
        error: null as string | null,
        value: undefined as unknown,
        summary: 'Empty input',
      };
    }
    try {
      const value = JSON.parse(trimmed) as unknown;
      let summary = typeof value === 'string' ? 'String' : typeof value;
      if (Array.isArray(value)) {
        summary = `Array · ${value.length.toLocaleString()} item${value.length === 1 ? '' : 's'}`;
      } else if (value !== null && typeof value === 'object') {
        const keyCount = Object.keys(value as Record<string, unknown>).length;
        summary = `Object · ${keyCount.toLocaleString()} top-level key${keyCount === 1 ? '' : 's'}`;
      } else if (value === null) {
        summary = 'null';
      }
      return { valid: true, error: null, value, summary };
    } catch (err) {
      return {
        valid: false,
        error: err instanceof Error ? err.message : 'Invalid JSON syntax',
        value: undefined,
        summary: 'Invalid JSON',
      };
    }
  }, [input]);

  const byteCount = useMemo(() => new TextEncoder().encode(input).length, [input]);

  const handleFormat = (spaces: 2 | 4) => {
    if (!parsed.valid) return;
    setIndent(spaces);
    setInput(JSON.stringify(parsed.value, null, spaces));
  };

  const handleMinify = () => {
    if (!parsed.valid) return;
    setInput(JSON.stringify(parsed.value));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200/80 bg-white p-4 subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!parsed.valid}
            onClick={() => handleFormat(indent)}
            className="inline-flex h-9 items-center rounded-xl bg-violet-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-violet-700 disabled:opacity-40"
          >
            Format ({indent} spaces)
          </button>
          <button
            type="button"
            disabled={!parsed.valid}
            onClick={() => handleFormat(indent === 2 ? 4 : 2)}
            className="inline-flex h-9 items-center rounded-xl border border-zinc-200 px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            {indent === 2 ? 'Use 4 spaces' : 'Use 2 spaces'}
          </button>
          <button
            type="button"
            disabled={!parsed.valid}
            onClick={handleMinify}
            className="inline-flex h-9 items-center rounded-xl border border-zinc-200 px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            Minify
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!input}
            onClick={() => void copy(input, 'json')}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-200 px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            {copiedKey === 'json' ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
          <button
            type="button"
            disabled={!parsed.valid}
            onClick={() =>
              downloadBlob(
                new Blob([JSON.stringify(parsed.value, null, indent)], {
                  type: 'application/json;charset=utf-8',
                }),
                'formatted.json',
              )
            }
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-200 px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download</span>
          </button>
          <button
            type="button"
            onClick={() => setInput(SAMPLE_JSON)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-zinc-200 px-3 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Sample</span>
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 text-xs">
            <span
              className={`font-semibold ${
                parsed.valid === true
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : parsed.valid === false
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              {parsed.valid === true
                ? 'Valid JSON'
                : parsed.valid === false
                  ? 'Invalid JSON'
                  : 'Waiting for input'}
            </span>
            <span className="text-zinc-300 dark:text-zinc-700">·</span>
            <span className="text-zinc-600 dark:text-zinc-400">{parsed.summary}</span>
          </div>
          <span className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
            {input.length.toLocaleString()} chars · {byteCount.toLocaleString()} bytes
          </span>
        </div>

        <textarea
          aria-label="JSON editor"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          spellCheck={false}
          placeholder="Paste JSON here to validate, format, or minify..."
          className={`mt-3 min-h-[340px] w-full resize-y rounded-xl border bg-zinc-50/80 p-4 font-mono text-xs leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:bg-zinc-900/70 dark:text-zinc-100 ${
            parsed.valid === false
              ? 'border-rose-400 focus:border-rose-500 dark:border-rose-700'
              : 'border-zinc-200 focus:border-violet-500 dark:border-zinc-800'
          }`}
        />

        {parsed.error && (
          <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 font-mono text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
            {parsed.error}
          </p>
        )}
      </div>
    </div>
  );
}

export function QrCodeGeneratorPanel() {
  const [content, setContent] = useState('https://example.com');
  const [size, setSize] = useState(320);
  const [margin, setMargin] = useState(2);
  const [errorLevel, setErrorLevel] = useState<'L' | 'M' | 'Q' | 'H'>('M');
  const [darkColor, setDarkColor] = useState('#0B0D12');
  const [lightColor, setLightColor] = useState('#FFFFFF');
  const [pngUrl, setPngUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!content.trim()) {
      setPngUrl(null);
      setError(null);
      return;
    }

    QRCode.toDataURL(content, {
      width: size,
      margin,
      errorCorrectionLevel: errorLevel,
      color: { dark: darkColor, light: lightColor },
    })
      .then((url) => {
        if (!active) return;
        setPngUrl(url);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setPngUrl(null);
        setError(err instanceof Error ? err.message : 'Unable to generate QR code.');
      });

    return () => {
      active = false;
    };
  }, [content, size, margin, errorLevel, darkColor, lightColor]);

  const handleDownloadPng = async () => {
    if (!content.trim()) return;
    const url = await QRCode.toDataURL(content, {
      width: Math.max(size, 512),
      margin,
      errorCorrectionLevel: errorLevel,
      color: { dark: darkColor, light: lightColor },
    });
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'fileverse-qr.png';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  };

  const handleDownloadSvg = async () => {
    if (!content.trim()) return;
    const svgString = await QRCode.toString(content, {
      type: 'svg',
      width: size,
      margin,
      errorCorrectionLevel: errorLevel,
      color: { dark: darkColor, light: lightColor },
    });
    downloadBlob(new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' }), 'fileverse-qr.svg');
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-5 rounded-2xl border border-zinc-200/80 bg-white p-6 subtle-card-shadow lg:col-span-7 dark:border-zinc-800 dark:bg-[#13161F]">
        <div>
          <label
            htmlFor="qr-text"
            className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100"
          >
            Text or URL
          </label>
          <textarea
            id="qr-text"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={4}
            placeholder="Enter a URL, plain text, email, or Wi-Fi config..."
            className="mt-2 w-full resize-y rounded-xl border border-zinc-200 bg-zinc-50/80 p-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-violet-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-100"
          />
          <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            {content.length.toLocaleString()} characters · Generated locally with the qrcode library
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <div className="flex items-center justify-between text-xs font-medium text-zinc-700 dark:text-zinc-300">
              <span>Preview Size</span>
              <span className="font-mono tabular-nums">{size} px</span>
            </div>
            <input
              type="range"
              min={160}
              max={640}
              step={32}
              value={size}
              onChange={(e) => setSize(Number(e.target.value))}
              className="mt-2 w-full accent-violet-600"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-medium text-zinc-700 dark:text-zinc-300">
              <span>Quiet Zone Margin</span>
              <span className="font-mono tabular-nums">{margin} modules</span>
            </div>
            <input
              type="range"
              min={0}
              max={8}
              step={1}
              value={margin}
              onChange={(e) => setMargin(Number(e.target.value))}
              className="mt-2 w-full accent-violet-600"
            />
          </div>
        </div>

        <div>
          <span className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
            Error Correction Level
          </span>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {(['L', 'M', 'Q', 'H'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setErrorLevel(lvl)}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  errorLevel === lvl
                    ? 'border-violet-600 bg-violet-600 text-white'
                    : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800'
                }`}
              >
                {lvl}
                <span className="ml-1 font-normal opacity-80">
                  {lvl === 'L' ? '7%' : lvl === 'M' ? '15%' : lvl === 'Q' ? '25%' : '30%'}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <label className="flex items-center justify-between rounded-xl border border-zinc-200 px-3.5 py-2.5 text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:text-zinc-300">
            <span>Foreground</span>
            <input
              type="color"
              value={darkColor}
              onChange={(e) => setDarkColor(e.target.value)}
              className="h-7 w-9 cursor-pointer rounded border-0 bg-transparent p-0"
            />
          </label>
          <label className="flex items-center justify-between rounded-xl border border-zinc-200 px-3.5 py-2.5 text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:text-zinc-300">
            <span>Background</span>
            <input
              type="color"
              value={lightColor}
              onChange={(e) => setLightColor(e.target.value)}
              className="h-7 w-9 cursor-pointer rounded border-0 bg-transparent p-0"
            />
          </label>
        </div>
      </div>

      <div className="flex flex-col items-center justify-between rounded-2xl border border-zinc-200/80 bg-white p-6 subtle-card-shadow lg:col-span-5 dark:border-zinc-800 dark:bg-[#13161F]">
        <div className="flex w-full flex-1 items-center justify-center rounded-2xl bg-zinc-50 p-6 dark:bg-zinc-900/70">
          {error ? (
            <p className="text-center text-sm text-rose-600 dark:text-rose-400">{error}</p>
          ) : pngUrl ? (
            <img
              src={pngUrl}
              alt="Generated QR code preview"
              className="max-h-[280px] w-auto rounded-lg shadow-sm"
            />
          ) : (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Enter text or a URL to render a QR code.
            </p>
          )}
        </div>

        <div className="mt-5 grid w-full grid-cols-2 gap-3">
          <button
            type="button"
            disabled={!pngUrl}
            onClick={() => void handleDownloadPng()}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-violet-700 disabled:opacity-40"
          >
            <Download className="h-4 w-4" />
            <span>PNG</span>
          </button>
          <button
            type="button"
            disabled={!pngUrl}
            onClick={() => void handleDownloadSvg()}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-zinc-200 px-4 text-sm font-semibold text-zinc-800 transition-colors hover:bg-zinc-100 disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-800"
          >
            <Download className="h-4 w-4" />
            <span>SVG</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface DiffLine {
  type: 'equal' | 'add' | 'remove';
  leftNum?: number;
  rightNum?: number;
  text: string;
}

function computeLineDiff(leftText: string, rightText: string): { lines: DiffLine[]; simplified: boolean } {
  const a = leftText === '' ? [] : leftText.split(/\r?\n/);
  const b = rightText === '' ? [] : rightText.split(/\r?\n/);
  const m = a.length;
  const n = b.length;

  // Guard against oversized O(m*n) DP tables in the browser
  if (m * n > 250_000) {
    const maxLen = Math.max(m, n);
    const lines: DiffLine[] = [];
    for (let i = 0; i < maxLen; i += 1) {
      if (i < m && i < n && a[i] === b[i]) {
        lines.push({ type: 'equal', leftNum: i + 1, rightNum: i + 1, text: a[i] });
      } else {
        if (i < m) lines.push({ type: 'remove', leftNum: i + 1, text: a[i] });
        if (i < n) lines.push({ type: 'add', rightNum: i + 1, text: b[i] });
      }
    }
    return { lines, simplified: true };
  }

  const dp: Uint32Array[] = Array.from({ length: m + 1 }, () => new Uint32Array(n + 1));
  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      if (a[i] === b[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
      }
    }
  }

  const lines: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      lines.push({ type: 'equal', leftNum: i + 1, rightNum: j + 1, text: a[i] });
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      lines.push({ type: 'remove', leftNum: i + 1, text: a[i] });
      i += 1;
    } else {
      lines.push({ type: 'add', rightNum: j + 1, text: b[j] });
      j += 1;
    }
  }
  while (i < m) {
    lines.push({ type: 'remove', leftNum: i + 1, text: a[i] });
    i += 1;
  }
  while (j < n) {
    lines.push({ type: 'add', rightNum: j + 1, text: b[j] });
    j += 1;
  }
  return { lines, simplified: false };
}

const DEFAULT_LEFT = `FILEVERSE v1
Processing: browser-only
Tools: PDF, Image, Video, Audio
Storage: localStorage preferences`;

const DEFAULT_RIGHT = `FILEVERSE v2
Processing: 100% browser-only
Tools: PDF, Image, Video, Audio, OCR, Archive, Data
Storage: localStorage preferences
Security: Magic-byte & ZIP path validation`;

export function TextDiffPanel() {
  const [leftText, setLeftText] = useState(DEFAULT_LEFT);
  const [rightText, setRightText] = useState(DEFAULT_RIGHT);
  const [viewMode, setViewMode] = useState<'inline' | 'split'>('inline');

  const diff = useMemo(() => computeLineDiff(leftText, rightText), [leftText, rightText]);

  const stats = useMemo(() => {
    let added = 0;
    let removed = 0;
    let unchanged = 0;
    for (const line of diff.lines) {
      if (line.type === 'add') added += 1;
      else if (line.type === 'remove') removed += 1;
      else unchanged += 1;
    }
    return { added, removed, unchanged };
  }, [diff.lines]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
          <label
            htmlFor="diff-left"
            className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100"
          >
            Original Text
          </label>
          <textarea
            id="diff-left"
            value={leftText}
            onChange={(e) => setLeftText(e.target.value)}
            spellCheck={false}
            rows={7}
            className="mt-2.5 w-full resize-y rounded-xl border border-zinc-200 bg-zinc-50/80 p-3.5 font-mono text-xs leading-relaxed text-zinc-900 focus:border-violet-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-100"
          />
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
          <label
            htmlFor="diff-right"
            className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100"
          >
            Modified Text
          </label>
          <textarea
            id="diff-right"
            value={rightText}
            onChange={(e) => setRightText(e.target.value)}
            spellCheck={false}
            rows={7}
            className="mt-2.5 w-full resize-y rounded-xl border border-zinc-200 bg-zinc-50/80 p-3.5 font-mono text-xs leading-relaxed text-zinc-900 focus:border-violet-500 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-100"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/70 px-5 py-3.5 dark:border-zinc-800">
          <div className="flex flex-wrap items-center gap-3 text-xs font-medium tabular-nums">
            <span className="text-emerald-600 dark:text-emerald-400">+{stats.added} added</span>
            <span className="text-zinc-300 dark:text-zinc-700">·</span>
            <span className="text-rose-600 dark:text-rose-400">-{stats.removed} removed</span>
            <span className="text-zinc-300 dark:text-zinc-700">·</span>
            <span className="text-zinc-500 dark:text-zinc-400">{stats.unchanged} unchanged</span>
            {diff.simplified && (
              <>
                <span className="text-zinc-300 dark:text-zinc-700">·</span>
                <span className="text-amber-600 dark:text-amber-400">
                  Large input: line-index comparison
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg bg-zinc-100 p-0.5 dark:bg-zinc-900">
              <button
                type="button"
                onClick={() => setViewMode('inline')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  viewMode === 'inline'
                    ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-white'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                Inline
              </button>
              <button
                type="button"
                onClick={() => setViewMode('split')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  viewMode === 'split'
                    ? 'bg-white text-zinc-950 shadow-xs dark:bg-zinc-800 dark:text-white'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                Side-by-side
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setLeftText(rightText);
                setRightText(leftText);
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 px-2.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              <span>Swap</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setLeftText('');
                setRightText('');
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 px-2.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        {diff.lines.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-zinc-500 dark:text-zinc-400">
            Both inputs are empty.
          </div>
        ) : viewMode === 'inline' ? (
          <div className="max-h-[440px] overflow-auto font-mono text-xs leading-6">
            {diff.lines.map((line, index) => (
              <div
                key={index}
                className={`flex min-w-max ${
                  line.type === 'add'
                    ? 'bg-emerald-500/10 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-200'
                    : line.type === 'remove'
                      ? 'bg-rose-500/10 text-rose-900 dark:bg-rose-500/15 dark:text-rose-200'
                      : 'text-zinc-700 dark:text-zinc-300'
                }`}
              >
                <span className="w-10 shrink-0 select-none border-r border-zinc-200/70 px-2 text-right tabular-nums text-zinc-400 dark:border-zinc-800">
                  {line.leftNum ?? ''}
                </span>
                <span className="w-10 shrink-0 select-none border-r border-zinc-200/70 px-2 text-right tabular-nums text-zinc-400 dark:border-zinc-800">
                  {line.rightNum ?? ''}
                </span>
                <span className="w-6 shrink-0 select-none text-center font-semibold opacity-70">
                  {line.type === 'add' ? '+' : line.type === 'remove' ? '−' : ' '}
                </span>
                <span className="whitespace-pre pr-6">{line.text || ' '}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid max-h-[440px] grid-cols-1 divide-y overflow-auto font-mono text-xs leading-6 md:grid-cols-2 md:divide-x md:divide-y-0 dark:divide-zinc-800">
            <div>
              {diff.lines
                .filter((line) => line.type !== 'add')
                .map((line, idx) => (
                  <div
                    key={idx}
                    className={`flex ${
                      line.type === 'remove'
                        ? 'bg-rose-500/10 text-rose-900 dark:bg-rose-500/15 dark:text-rose-200'
                        : 'text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    <span className="w-10 shrink-0 select-none border-r border-zinc-200/70 px-2 text-right tabular-nums text-zinc-400 dark:border-zinc-800">
                      {line.leftNum ?? ''}
                    </span>
                    <span className="whitespace-pre px-3">{line.text || ' '}</span>
                  </div>
                ))}
            </div>
            <div>
              {diff.lines
                .filter((line) => line.type !== 'remove')
                .map((line, idx) => (
                  <div
                    key={idx}
                    className={`flex ${
                      line.type === 'add'
                        ? 'bg-emerald-500/10 text-emerald-900 dark:bg-emerald-500/15 dark:text-emerald-200'
                        : 'text-zinc-700 dark:text-zinc-300'
                    }`}
                  >
                    <span className="w-10 shrink-0 select-none border-r border-zinc-200/70 px-2 text-right tabular-nums text-zinc-400 dark:border-zinc-800">
                      {line.rightNum ?? ''}
                    </span>
                    <span className="whitespace-pre px-3">{line.text || ' '}</span>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
