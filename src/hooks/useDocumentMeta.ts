import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

interface PageMeta {
  title: string;
  description: string;
}

const DEFAULT_META: PageMeta = {
  title: 'FILEVERSE — Private Browser File Converter & Tools',
  description:
    'Convert, compress, edit, inspect, and extract files 100% locally in your browser with no uploads, no sign-in, and zero tracking.',
};

const ROUTE_META: Record<string, PageMeta> = {
  '/': DEFAULT_META,
  '/tools': {
    title: 'All File Tools — FILEVERSE',
    description:
      'Browse every local browser tool in FILEVERSE across PDF, image, video, audio, archive, OCR, spreadsheet, and developer utilities.',
  },
  '/pdf': {
    title: 'PDF Tools — Merge, Split, Rotate & Convert | FILEVERSE',
    description:
      'Merge, split, rotate, reorder, watermark, number, edit metadata, and convert PDFs to or from images privately in your browser.',
  },
  '/image': {
    title: 'Image Converter & Editor — Compress & Resize | FILEVERSE',
    description:
      'Convert JPG, PNG, WebP, BMP, and SVG images, adjust compression, apply filters, extract GIF frames, and build favicon packs locally.',
  },
  '/video': {
    title: 'Video Converter — MP4, WebM, GIF & MP3 | FILEVERSE',
    description:
      'Transcode MP4, WebM, MOV, MKV, and AVI videos, trim clips, mute audio, resize resolution, or extract GIF and MP3 via FFmpeg.wasm.',
  },
  '/audio': {
    title: 'Audio Converter & Trimmer — Waveform Preview | FILEVERSE',
    description:
      'Convert between MP3, WAV, OGG, AAC, FLAC, and M4A with waveform preview, trimming, volume adjustment, and bitrate controls locally.',
  },
  '/archive': {
    title: 'ZIP Archive Creator & Safe Extractor | FILEVERSE',
    description:
      'Create compressed ZIP archives, inspect archive contents with path-safety validation, and extract selected files directly in memory.',
  },
  '/ocr': {
    title: 'OCR Text Extractor — Images & PDFs | FILEVERSE',
    description:
      'Extract searchable text from PNG, JPG, WebP images and PDF pages in English, Spanish, French, Hindi, and German via Tesseract.js.',
  },
  '/data': {
    title: 'CSV, XLSX & Markdown Data Tools | FILEVERSE',
    description:
      'Convert spreadsheets between CSV and Excel XLSX with live table previews, or render Markdown to sanitized HTML inside your browser.',
  },
  '/inspector': {
    title: 'File Inspector & Utilities — SHA-256 & More | FILEVERSE',
    description:
      'Inspect magic-byte MIME types, compute SHA-256 hashes, encode Base64, format JSON, generate QR codes, and compare text diffs locally.',
  },
  '/utilities': {
    title: 'Developer & File Utilities | FILEVERSE',
    description:
      'All-in-one client-side utility workbench for magic-byte file inspection, SHA-256 hashing, Base64, JSON formatting, QR codes, and diffs.',
  },
  '/favorites': {
    title: 'Saved Favorite Tools — FILEVERSE',
    description:
      'Quick access to the FILEVERSE converters and browser utilities you pinned locally using your browser storage with no account needed.',
  },
  '/about': {
    title: 'About FILEVERSE — Privacy-First Architecture',
    description:
      'Learn why FILEVERSE runs open-source Web and WebAssembly file engines directly on your device instead of uploading files to servers.',
  },
  '/privacy': {
    title: 'Privacy Policy — Zero Server Uploads | FILEVERSE',
    description:
      'Read how FILEVERSE processes every file strictly inside your browser tab using local memory and minimal localStorage preferences.',
  },
  '/terms': {
    title: 'Terms of Use — FILEVERSE',
    description:
      'Straightforward terms covering acceptable use, client-side execution limits, and local backups when working with FILEVERSE tools.',
  },
  '/faq': {
    title: 'Frequently Asked Questions — FILEVERSE',
    description:
      'Answers about local browser processing, supported file formats, privacy guarantees, device size limits, and offline usability.',
  },
  '/contact': {
    title: 'Contact & Feedback — FILEVERSE',
    description:
      'Suggest new file formats, report browser issues, or share feedback about FILEVERSE using our locally validated contact form.',
  },
};

const HASH_META: Record<string, PageMeta> = {
  '/inspector#base64': {
    title: 'Base64 Encoder & Decoder — FILEVERSE',
    description:
      'Encode and decode UTF-8 text or convert local files to Base64 data URLs instantaneously inside your browser with zero uploads.',
  },
  '/inspector#json': {
    title: 'JSON Formatter & Validator — FILEVERSE',
    description:
      'Validate JSON syntax, inspect structure, pretty-print with 2 or 4 spaces, minify, copy, and download clean JSON directly on device.',
  },
  '/inspector#qr': {
    title: 'QR Code Generator (PNG & SVG) — FILEVERSE',
    description:
      'Generate custom QR codes locally with adjustable error correction, quiet zone margin, colors, and instant PNG or SVG downloads.',
  },
  '/inspector#diff': {
    title: 'Text Diff & Comparison Tool — FILEVERSE',
    description:
      'Compare two text snippets line by line in inline or side-by-side diff view with added and removed counters strictly offline.',
  },
  '/data#markdown': {
    title: 'Markdown to HTML Converter & Preview | FILEVERSE',
    description:
      'Edit Markdown side by side with a DOMPurify-sanitized sandboxed HTML preview, then copy or export a standalone HTML document.',
  },
  '/archive#extract': {
    title: 'Safe ZIP Extractor & Inspector — FILEVERSE',
    description:
      'Preview ZIP archive entries with directory-traversal safety checks and extract individual or selected files privately in your browser.',
  },
};

const NOT_FOUND_META: PageMeta = {
  title: 'Page Not Found (404) — FILEVERSE',
  description:
    'The page you requested could not be found. Return to the FILEVERSE workspace to convert, inspect, or edit files locally.',
};

function upsertMeta(attribute: 'name' | 'property', key: string, content: string) {
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attribute, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

export function useDocumentMeta() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const normalizedPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
    const hashKey = hash ? `${normalizedPath}${hash.toLowerCase()}` : '';
    const meta = HASH_META[hashKey] ?? ROUTE_META[normalizedPath] ?? NOT_FOUND_META;

    document.title = meta.title;
    upsertMeta('name', 'description', meta.description);
    upsertMeta('property', 'og:title', meta.title);
    upsertMeta('property', 'og:description', meta.description);
    upsertMeta('name', 'twitter:title', meta.title);
    upsertMeta('name', 'twitter:description', meta.description);
  }, [pathname, hash]);
}
