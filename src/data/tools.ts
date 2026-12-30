import type { CategoryInfo, DetectedFileEntry, FAQItem, ToolCategoryId, ToolDefinition } from '../types';

export const CATEGORIES: CategoryInfo[] = [
  {
    id: 'pdf',
    name: 'PDF Tools',
    shortName: 'PDF',
    description: 'Convert, merge, split, compress, and organize PDF documents directly on your device.',
    route: '/pdf',
    iconName: 'FileText',
    accentBg: 'bg-rose-500/10 dark:bg-rose-500/15',
    accentText: 'text-rose-600 dark:text-rose-400',
    acceptedFormatsLabel: 'PDF · DOCX · JPG · PNG',
    acceptedExtensions: ['pdf', 'doc', 'docx'],
    acceptedMimePrefixes: ['application/pdf'],
  },
  {
    id: 'image',
    name: 'Image Converter',
    shortName: 'Image',
    description: 'Transform between JPG, PNG, WebP, and AVIF while resizing or compressing with precision.',
    route: '/image',
    iconName: 'Image',
    accentBg: 'bg-violet-500/10 dark:bg-violet-500/15',
    accentText: 'text-violet-600 dark:text-violet-400',
    acceptedFormatsLabel: 'JPG · PNG · WebP · GIF · SVG · BMP',
    acceptedExtensions: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg', 'bmp', 'avif', 'tiff', 'ico', 'heic'],
    acceptedMimePrefixes: ['image/'],
  },
  {
    id: 'video',
    name: 'Video Converter',
    shortName: 'Video',
    description: 'Transcode clips, trim lengths, extract audio tracks, and optimize video file sizes locally.',
    route: '/video',
    iconName: 'Film',
    accentBg: 'bg-indigo-500/10 dark:bg-indigo-500/15',
    accentText: 'text-indigo-600 dark:text-indigo-400',
    acceptedFormatsLabel: 'MP4 · WebM · MOV · MKV · AVI',
    acceptedExtensions: ['mp4', 'webm', 'mov', 'mkv', 'avi', 'm4v', 'flv', 'wmv'],
    acceptedMimePrefixes: ['video/'],
  },
  {
    id: 'audio',
    name: 'Audio Converter',
    shortName: 'Audio',
    description: 'Convert recordings and music between MP3, WAV, FLAC, M4A, and OGG without uploads.',
    route: '/audio',
    iconName: 'Music',
    accentBg: 'bg-sky-500/10 dark:bg-sky-500/15',
    accentText: 'text-sky-600 dark:text-sky-400',
    acceptedFormatsLabel: 'MP3 · WAV · OGG · FLAC · M4A · AAC',
    acceptedExtensions: ['mp3', 'wav', 'ogg', 'flac', 'm4a', 'aac', 'wma', 'opus'],
    acceptedMimePrefixes: ['audio/'],
  },
  {
    id: 'archive',
    name: 'Archive Converter',
    shortName: 'Archive',
    description: 'Create compressed ZIP archives or inspect and extract bundled files privately.',
    route: '/archive',
    iconName: 'FolderArchive',
    accentBg: 'bg-amber-500/10 dark:bg-amber-500/15',
    accentText: 'text-amber-600 dark:text-amber-400',
    acceptedFormatsLabel: 'ZIP · TAR · GZ · 7Z',
    acceptedExtensions: ['zip', 'tar', 'gz', 'tgz', '7z', 'rar', 'bz2'],
    acceptedMimePrefixes: ['application/zip', 'application/x-tar', 'application/gzip', 'application/x-zip-compressed'],
  },
  {
    id: 'ocr',
    name: 'OCR Tools',
    shortName: 'OCR',
    description: 'Extract searchable, selectable text from scanned documents, receipts, and screenshots.',
    route: '/ocr',
    iconName: 'ScanText',
    accentBg: 'bg-emerald-500/10 dark:bg-emerald-500/15',
    accentText: 'text-emerald-600 dark:text-emerald-400',
    acceptedFormatsLabel: 'PNG · JPG · WebP · PDF',
    acceptedExtensions: ['png', 'jpg', 'jpeg', 'webp', 'bmp', 'tiff', 'pdf'],
    acceptedMimePrefixes: ['image/'],
  },
  {
    id: 'utilities',
    name: 'Utilities',
    shortName: 'Utilities',
    description: 'Inspect files, compute SHA-256 hashes, convert CSV/XLSX & Markdown, format JSON, generate QR codes, and diff text.',
    route: '/inspector',
    iconName: 'SearchCode',
    accentBg: 'bg-zinc-500/10 dark:bg-zinc-500/20',
    accentText: 'text-zinc-700 dark:text-zinc-300',
    acceptedFormatsLabel: 'CSV · XLSX · MD · JSON · Any file',
    acceptedExtensions: [],
    acceptedMimePrefixes: [],
  },
];

export const TOOLS: ToolDefinition[] = [
  // PDF Tools
  {
    id: 'pdf-to-word',
    slug: 'pdf-to-word',
    name: 'PDF to Word',
    shortName: 'PDF to Word',
    description: 'High-fidelity layout-preserving PDF to DOCX conversion. Server Engine Required (Coming in v2).',
    category: 'pdf',
    route: '/pdf#pdf-to-word',
    iconName: 'FileType2',
    acceptedExtensions: ['pdf'],
    acceptedMimePrefixes: ['application/pdf'],
    outputFormats: ['DOCX'],
    keywords: ['pdf', 'word', 'docx', 'document', 'convert', 'editable'],
    popular: true,
    availability: 'upcoming',
    engineHint: 'Server Engine Required (Coming in v2)',
  },
  {
    id: 'merge-pdf',
    slug: 'merge-pdf',
    name: 'Merge PDF',
    shortName: 'Merge PDF',
    description: 'Combine multiple PDF documents into one ordered file directly in memory.',
    category: 'pdf',
    route: '/pdf#merge-pdf',
    iconName: 'Files',
    acceptedExtensions: ['pdf'],
    acceptedMimePrefixes: ['application/pdf'],
    outputFormats: ['PDF'],
    keywords: ['merge', 'combine', 'join', 'pdf', 'multiple'],
    popular: true,
    availability: 'live',
    engineHint: 'pdf-lib (local browser engine)',
  },
  {
    id: 'split-pdf',
    slug: 'split-pdf',
    name: 'Split PDF',
    shortName: 'Split PDF',
    description: 'Extract individual pages or custom page ranges into separate PDF files with ZIP export.',
    category: 'pdf',
    route: '/pdf#split-pdf',
    iconName: 'Scissors',
    acceptedExtensions: ['pdf'],
    acceptedMimePrefixes: ['application/pdf'],
    outputFormats: ['PDF', 'ZIP'],
    keywords: ['split', 'extract', 'pages', 'separate', 'pdf'],
    popular: true,
    availability: 'live',
    engineHint: 'pdf-lib + jszip',
  },
  {
    id: 'rotate-pdf',
    slug: 'rotate-pdf',
    name: 'Rotate PDF',
    shortName: 'Rotate PDF',
    description: 'Rotate individual or all PDF pages 90, 180, or 270 degrees with live thumbnails.',
    category: 'pdf',
    route: '/pdf#rotate-pdf',
    iconName: 'FileText',
    acceptedExtensions: ['pdf'],
    acceptedMimePrefixes: ['application/pdf'],
    outputFormats: ['PDF'],
    keywords: ['rotate', 'turn', 'orientation', '90', '180', '270', 'pdf'],
    availability: 'live',
    engineHint: 'pdf-lib + pdfjs-dist',
  },
  {
    id: 'organize-pdf',
    slug: 'organize-pdf',
    name: 'Delete & Reorder PDF',
    shortName: 'Reorder PDF',
    description: 'Visual thumbnail grid to drag, reorder, rotate, or delete PDF pages before exporting.',
    category: 'pdf',
    route: '/pdf#organize-pdf',
    iconName: 'Files',
    acceptedExtensions: ['pdf'],
    acceptedMimePrefixes: ['application/pdf'],
    outputFormats: ['PDF'],
    keywords: ['reorder', 'delete', 'remove', 'organize', 'pages', 'pdf'],
    availability: 'live',
    engineHint: 'pdf-lib + pdfjs-dist',
  },
  {
    id: 'watermark-pdf',
    slug: 'watermark-pdf',
    name: 'Add PDF Watermark',
    shortName: 'Watermark PDF',
    description: 'Stamp custom text watermarks across every page with opacity, angle, size, and color.',
    category: 'pdf',
    route: '/pdf#watermark-pdf',
    iconName: 'FileText',
    acceptedExtensions: ['pdf'],
    acceptedMimePrefixes: ['application/pdf'],
    outputFormats: ['PDF'],
    keywords: ['watermark', 'stamp', 'confidential', 'text', 'pdf'],
    availability: 'live',
    engineHint: 'pdf-lib',
  },
  {
    id: 'page-numbers',
    slug: 'page-numbers',
    name: 'Add Page Numbers',
    shortName: 'Page Numbers',
    description: 'Insert page numbers with customizable position, starting value, and format.',
    category: 'pdf',
    route: '/pdf#page-numbers',
    iconName: 'FileText',
    acceptedExtensions: ['pdf'],
    acceptedMimePrefixes: ['application/pdf'],
    outputFormats: ['PDF'],
    keywords: ['page', 'numbers', 'footer', 'header', 'pagination', 'pdf'],
    availability: 'live',
    engineHint: 'pdf-lib',
  },
  {
    id: 'pdf-to-image',
    slug: 'pdf-to-image',
    name: 'PDF to Image',
    shortName: 'PDF to JPG/PNG',
    description: 'Render PDF pages into crisp PNG or JPG images with batch ZIP download.',
    category: 'pdf',
    route: '/pdf#pdf-to-image',
    iconName: 'FileImage',
    acceptedExtensions: ['pdf'],
    acceptedMimePrefixes: ['application/pdf'],
    outputFormats: ['PNG', 'JPG', 'ZIP'],
    keywords: ['pdf', 'jpg', 'png', 'render', 'export', 'image'],
    availability: 'live',
    engineHint: 'pdfjs-dist + Canvas + jszip',
  },
  {
    id: 'image-to-pdf',
    slug: 'image-to-pdf',
    name: 'Image to PDF',
    shortName: 'Image to PDF',
    description: 'Combine JPG, PNG, and WebP images into a single PDF with page size and margin options.',
    category: 'pdf',
    route: '/pdf#image-to-pdf',
    iconName: 'FileImage',
    acceptedExtensions: ['jpg', 'jpeg', 'png', 'webp'],
    acceptedMimePrefixes: ['image/jpeg', 'image/png', 'image/webp'],
    outputFormats: ['PDF'],
    keywords: ['image', 'jpg', 'png', 'webp', 'to pdf', 'combine', 'photo'],
    availability: 'live',
    engineHint: 'pdf-lib + Canvas',
  },
  {
    id: 'pdf-metadata',
    slug: 'pdf-metadata',
    name: 'PDF Metadata Editor',
    shortName: 'PDF Metadata',
    description: 'View and edit PDF title, author, subject, and keywords directly in your browser.',
    category: 'pdf',
    route: '/pdf#pdf-metadata',
    iconName: 'SearchCode',
    acceptedExtensions: ['pdf'],
    acceptedMimePrefixes: ['application/pdf'],
    outputFormats: ['PDF'],
    keywords: ['metadata', 'title', 'author', 'subject', 'keywords', 'pdf'],
    availability: 'live',
    engineHint: 'pdf-lib',
  },

  // Image Tools
  {
    id: 'jpg-to-png',
    slug: 'jpg-to-png',
    name: 'JPG to PNG',
    shortName: 'JPG to PNG',
    description: 'Convert between JPG, PNG, WebP, BMP, and SVG directly in your browser.',
    category: 'image',
    route: '/image#editor',
    iconName: 'ArrowLeftRight',
    acceptedExtensions: ['jpg', 'jpeg', 'png', 'webp', 'bmp', 'svg'],
    acceptedMimePrefixes: ['image/'],
    outputFormats: ['PNG', 'JPG', 'WebP', 'BMP'],
    keywords: ['jpg', 'jpeg', 'png', 'bmp', 'svg', 'convert', 'image', 'photo', 'lossless'],
    popular: true,
    availability: 'live',
    engineHint: 'HTML5 Canvas API + BMP encoder',
  },
  {
    id: 'image-compressor',
    slug: 'image-compressor',
    name: 'Image Compressor & Editor',
    shortName: 'Compress Image',
    description: 'Compress, resize, crop, rotate, filter, and watermark images with live before/after comparison.',
    category: 'image',
    route: '/image#editor',
    iconName: 'Gauge',
    acceptedExtensions: ['jpg', 'jpeg', 'png', 'webp', 'bmp', 'svg'],
    acceptedMimePrefixes: ['image/'],
    outputFormats: ['WebP', 'JPG', 'PNG', 'BMP'],
    keywords: ['compress', 'optimize', 'edit', 'crop', 'filter', 'watermark', 'image', 'webp', 'jpg'],
    popular: true,
    availability: 'live',
    engineHint: 'HTML5 Canvas API',
  },
  {
    id: 'batch-image-convert',
    slug: 'batch-image-convert',
    name: 'Batch Image Converter',
    shortName: 'Batch Images',
    description: 'Apply format, quality, and resize settings to multiple images and download as one ZIP.',
    category: 'image',
    route: '/image#batch',
    iconName: 'ImageDown',
    acceptedExtensions: ['png', 'jpg', 'jpeg', 'bmp', 'webp', 'svg'],
    acceptedMimePrefixes: ['image/'],
    outputFormats: ['WebP', 'JPG', 'PNG', 'ZIP'],
    keywords: ['batch', 'bulk', 'webp', 'png', 'jpg', 'zip', 'multiple', 'images'],
    availability: 'live',
    engineHint: 'HTML5 Canvas API + jszip',
  },
  {
    id: 'gif-to-png-frames',
    slug: 'gif-to-png-frames',
    name: 'GIF to PNG Frames',
    shortName: 'GIF Frames',
    description: 'Extract animation frames from GIF images into individual PNG files and download as a ZIP.',
    category: 'image',
    route: '/image#gif',
    iconName: 'Clapperboard',
    acceptedExtensions: ['gif'],
    acceptedMimePrefixes: ['image/gif'],
    outputFormats: ['PNG', 'ZIP'],
    keywords: ['gif', 'frames', 'extract', 'png', 'animation', 'split'],
    availability: 'live',
    engineHint: 'WebCodecs ImageDecoder + Canvas fallback',
  },
  {
    id: 'favicon-generator',
    slug: 'favicon-generator',
    name: 'ICO / Favicon Generator',
    shortName: 'Favicon ICO',
    description: 'Generate multi-size favicon.ico and PNG icons at 16×16, 32×32, 48×48, and 180×180.',
    category: 'image',
    route: '/image#favicon',
    iconName: 'Maximize2',
    acceptedExtensions: ['png', 'jpg', 'jpeg', 'webp', 'svg', 'bmp'],
    acceptedMimePrefixes: ['image/'],
    outputFormats: ['ICO', 'PNG', 'ZIP'],
    keywords: ['ico', 'favicon', 'icon', '16x16', '32x32', '48x48', '180x180', 'apple-touch-icon'],
    availability: 'live',
    engineHint: 'HTML5 Canvas + binary ICO encoder + jszip',
  },

  // Video Tools
  {
    id: 'video-to-mp3',
    slug: 'video-to-mp3',
    name: 'Video to MP3',
    shortName: 'Video to MP3',
    description: 'Extract clean MP3 audio tracks from MP4, MOV, WebM, or MKV videos locally.',
    category: 'video',
    route: '/video#video-to-mp3',
    iconName: 'AudioLines',
    acceptedExtensions: ['mp4', 'webm', 'mov', 'mkv', 'avi'],
    acceptedMimePrefixes: ['video/'],
    outputFormats: ['MP3'],
    keywords: ['video', 'mp3', 'extract', 'audio', 'mp4', 'mov', 'sound'],
    popular: true,
    availability: 'live',
    engineHint: 'FFmpeg.wasm (lazy-loaded)',
  },
  {
    id: 'video-converter',
    slug: 'video-converter',
    name: 'Video Format Converter',
    shortName: 'Convert Video',
    description: 'Transcode between MP4, WebM, and MOV/MKV/AVI with trim, mute, resize, and presets.',
    category: 'video',
    route: '/video',
    iconName: 'Film',
    acceptedExtensions: ['mp4', 'webm', 'mov', 'mkv', 'avi', 'm4v'],
    acceptedMimePrefixes: ['video/'],
    outputFormats: ['MP4', 'WebM'],
    keywords: ['video', 'mp4', 'webm', 'mov', 'mkv', 'avi', 'transcode', 'trim', 'resize'],
    availability: 'live',
    engineHint: 'FFmpeg.wasm (lazy-loaded)',
  },
  {
    id: 'video-to-gif',
    slug: 'video-to-gif',
    name: 'Video to GIF',
    shortName: 'Video to GIF',
    description: 'Turn short video clips into looping palette-optimized animated GIFs.',
    category: 'video',
    route: '/video#video-to-gif',
    iconName: 'Clapperboard',
    acceptedExtensions: ['mp4', 'webm', 'mov'],
    acceptedMimePrefixes: ['video/'],
    outputFormats: ['GIF'],
    keywords: ['gif', 'video', 'animation', 'clip', 'loop'],
    availability: 'live',
    engineHint: 'FFmpeg.wasm (lazy-loaded)',
  },

  // Audio Tools
  {
    id: 'audio-converter',
    slug: 'audio-converter',
    name: 'Audio Converter',
    shortName: 'Convert Audio',
    description: 'Switch between MP3, WAV, OGG, AAC, FLAC, and M4A with waveform preview and bitrate controls.',
    category: 'audio',
    route: '/audio',
    iconName: 'Music',
    acceptedExtensions: ['mp3', 'wav', 'ogg', 'flac', 'm4a', 'aac'],
    acceptedMimePrefixes: ['audio/'],
    outputFormats: ['MP3', 'WAV', 'OGG', 'AAC', 'FLAC', 'M4A'],
    keywords: ['audio', 'mp3', 'wav', 'flac', 'ogg', 'aac', 'm4a', 'convert', 'music'],
    availability: 'live',
    engineHint: 'FFmpeg.wasm + Web Audio API',
  },
  {
    id: 'audio-trimmer',
    slug: 'audio-trimmer',
    name: 'Audio Trimmer',
    shortName: 'Trim Audio',
    description: 'Cut start and end points and adjust volume with interactive canvas waveform preview.',
    category: 'audio',
    route: '/audio',
    iconName: 'SlidersHorizontal',
    acceptedExtensions: ['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac'],
    acceptedMimePrefixes: ['audio/'],
    outputFormats: ['MP3', 'WAV', 'M4A'],
    keywords: ['trim', 'cut', 'volume', 'audio', 'waveform', 'clip'],
    availability: 'live',
    engineHint: 'FFmpeg.wasm + Web Audio API',
  },

  // Archive Tools
  {
    id: 'zip-creator',
    slug: 'zip-creator',
    name: 'ZIP Creator',
    shortName: 'ZIP Creator',
    description: 'Bundle multiple files into a single compressed ZIP archive right in your browser.',
    category: 'archive',
    route: '/archive#zip-creator',
    iconName: 'FolderArchive',
    acceptedExtensions: ['zip', 'tar', 'gz', 'txt', 'pdf', 'jpg', 'png'],
    acceptedMimePrefixes: [],
    outputFormats: ['ZIP'],
    keywords: ['zip', 'archive', 'compress', 'bundle', 'pack', 'folder'],
    popular: true,
    availability: 'live',
    engineHint: 'jszip (local browser engine)',
  },
  {
    id: 'zip-extractor',
    slug: 'zip-extractor',
    name: 'Archive Extractor',
    shortName: 'Unzip Files',
    description: 'Browse archive contents with path-safety validation and extract selected or all files.',
    category: 'archive',
    route: '/archive#extract',
    iconName: 'PackageOpen',
    acceptedExtensions: ['zip'],
    acceptedMimePrefixes: ['application/zip', 'application/x-zip-compressed'],
    outputFormats: ['Original files', 'ZIP'],
    keywords: ['unzip', 'extract', 'zip', 'open', 'archive', 'inspect'],
    availability: 'live',
    engineHint: 'jszip + path traversal protection',
  },

  // OCR Tools
  {
    id: 'ocr-extract',
    slug: 'ocr-extract',
    name: 'OCR Text Extractor',
    shortName: 'OCR',
    description: 'Recognize, search, copy, and export text from images and PDF pages in 5 languages offline.',
    category: 'ocr',
    route: '/ocr',
    iconName: 'ScanText',
    acceptedExtensions: ['png', 'jpg', 'jpeg', 'webp', 'bmp', 'pdf'],
    acceptedMimePrefixes: ['image/', 'application/pdf'],
    outputFormats: ['TXT'],
    keywords: ['ocr', 'text', 'scan', 'extract', 'image', 'pdf', 'tesseract', 'read', 'english', 'spanish', 'french', 'hindi', 'german'],
    popular: true,
    availability: 'live',
    engineHint: 'tesseract.js (WASM) + pdfjs-dist',
  },

  // Data & Utilities (Live)
  {
    id: 'csv-xlsx-converter',
    slug: 'csv-xlsx-converter',
    name: 'CSV ↔ XLSX Converter',
    shortName: 'CSV ↔ XLSX',
    description: 'Convert spreadsheets between CSV and Excel XLSX with live sheet selection and table preview.',
    category: 'utilities',
    route: '/data#spreadsheet',
    iconName: 'FileSpreadsheet',
    acceptedExtensions: ['csv', 'xlsx', 'xls'],
    acceptedMimePrefixes: ['text/csv', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
    outputFormats: ['CSV', 'XLSX'],
    keywords: ['csv', 'xlsx', 'excel', 'spreadsheet', 'convert', 'table', 'sheetjs'],
    availability: 'live',
    engineHint: 'SheetJS (xlsx)',
  },
  {
    id: 'markdown-to-html',
    slug: 'markdown-to-html',
    name: 'Markdown → HTML',
    shortName: 'Markdown HTML',
    description: 'Preview Markdown safely inside a sandboxed frame and copy or download clean HTML.',
    category: 'utilities',
    route: '/data#markdown',
    iconName: 'FileCode2',
    acceptedExtensions: ['md', 'markdown', 'txt'],
    acceptedMimePrefixes: ['text/markdown', 'text/plain'],
    outputFormats: ['HTML'],
    keywords: ['markdown', 'md', 'html', 'preview', 'export', 'marked'],
    availability: 'live',
    engineHint: 'marked + DOMPurify + sandboxed iframe',
  },
  {
    id: 'file-inspector',
    slug: 'file-inspector',
    name: 'File Inspector',
    shortName: 'File Inspector',
    description: 'Inspect MIME magic bytes, SHA-256 checksum, hex headers, dimensions, and text preview locally.',
    category: 'utilities',
    route: '/inspector',
    iconName: 'SearchCode',
    acceptedExtensions: [],
    acceptedMimePrefixes: [],
    outputFormats: ['Metadata', 'SHA-256', 'Hex', 'JSON'],
    keywords: ['inspect', 'metadata', 'hash', 'sha256', 'hex', 'mime', 'size', 'info', 'checksum'],
    availability: 'live',
    engineHint: 'Web Crypto API + FileReader + Media APIs',
  },
  {
    id: 'base64-tool',
    slug: 'base64-tool',
    name: 'Base64 Encoder & Decoder',
    shortName: 'Base64',
    description: 'UTF-8 safe Base64 encoding, decoding, and file-to-data-URL conversion right in memory.',
    category: 'utilities',
    route: '/inspector#base64',
    iconName: 'Binary',
    acceptedExtensions: [],
    acceptedMimePrefixes: [],
    outputFormats: ['Base64', 'TXT'],
    keywords: ['base64', 'encode', 'decode', 'data url', 'utf8', 'binary'],
    availability: 'live',
    engineHint: 'Web TextEncoder / TextDecoder',
  },
  {
    id: 'json-formatter',
    slug: 'json-formatter',
    name: 'JSON Formatter & Validator',
    shortName: 'JSON Tool',
    description: 'Validate JSON syntax, pretty-print with 2 or 4 spaces, minify, and download formatted files.',
    category: 'utilities',
    route: '/inspector#json',
    iconName: 'Braces',
    acceptedExtensions: ['json'],
    acceptedMimePrefixes: ['application/json'],
    outputFormats: ['JSON'],
    keywords: ['json', 'format', 'validate', 'pretty', 'minify', 'lint', 'parser'],
    availability: 'live',
    engineHint: 'Native JSON Parser',
  },
  {
    id: 'qr-generator',
    slug: 'qr-generator',
    name: 'QR Code Generator',
    shortName: 'QR Code',
    description: 'Create custom PNG and SVG QR codes with error correction, margin, and color controls.',
    category: 'utilities',
    route: '/inspector#qr',
    iconName: 'QrCode',
    acceptedExtensions: [],
    acceptedMimePrefixes: [],
    outputFormats: ['PNG', 'SVG'],
    keywords: ['qr', 'qrcode', 'barcode', 'url', 'scan', 'png', 'svg'],
    availability: 'live',
    engineHint: 'qrcode (local canvas & SVG)',
  },
  {
    id: 'text-diff',
    slug: 'text-diff',
    name: 'Text Diff & Compare',
    shortName: 'Text Diff',
    description: 'Compare two blocks of text line by line in inline or side-by-side diff view.',
    category: 'utilities',
    route: '/inspector#diff',
    iconName: 'FileDiff',
    acceptedExtensions: ['txt', 'md', 'json', 'csv'],
    acceptedMimePrefixes: ['text/'],
    outputFormats: ['Diff View'],
    keywords: ['diff', 'compare', 'text', 'changes', 'side-by-side', 'merge'],
    availability: 'live',
    engineHint: 'Client-side LCS line diff',
  },
];

export const POPULAR_TOOLS = TOOLS.filter((tool) => tool.popular);

export const HOME_FAQS: FAQItem[] = [
  {
    id: 'faq-privacy',
    question: 'Are my files ever uploaded to a server?',
    answer:
      'No. FILEVERSE is designed to run 100% locally inside your browser using modern Web APIs and WebAssembly libraries. Your files stay on your device from selection to output, with zero server uploads and zero cloud storage.',
  },
  {
    id: 'faq-account',
    question: 'Do I need to create an account or sign in?',
    answer:
      'Never. There is no login, no email wall, and no tracking profile. Your theme preference and favorite tools are stored strictly inside your own browser using localStorage.',
  },
  {
    id: 'faq-availability',
    question: 'Which tools are active right now?',
    answer:
      'All core browser suites are live: PDF Tools (merge, split, rotate, reorder, watermark, page numbers, metadata, PDF↔Image), Image Converter & Editor (JPG/PNG/WebP/BMP/SVG, resize, crop, filters, GIF frames, favicon packs), Video & Audio Converters (FFmpeg.wasm), OCR Text Extraction (Tesseract.js in 5 languages), Archive ZIP Creator & Safe Extractor, CSV↔XLSX & sanitized Markdown→HTML converters, and File Inspector & Utilities (magic-byte check, SHA-256, Base64, JSON, QR Code, Text Diff). High-fidelity PDF to Word requires a server layout engine and is clearly marked as coming in v2.',
  },
  {
    id: 'faq-limits',
    question: 'Is there a file size limit?',
    answer:
      'Because processing happens on your own hardware rather than a remote server, practical limits depend on your device memory and browser. Very large video files may process more slowly on mobile devices.',
  },
  {
    id: 'faq-offline',
    question: 'Can I inspect files when offline?',
    answer:
      'Yes. Once the app is loaded in your browser, local file detection, hashing, hex inspection, and metadata reading require no internet connection at all.',
  },
  {
    id: 'faq-formats',
    question: 'How does the Home dropzone know which tool to suggest?',
    answer:
      'When you drop or select one or more files, FILEVERSE checks the file extension and MIME type locally via the browser File API and suggests the matching tool category or lets you inspect every byte in File Inspector.',
  },
];

export function getCategoryById(id: ToolCategoryId): CategoryInfo {
  return CATEGORIES.find((cat) => cat.id === id) ?? CATEGORIES[CATEGORIES.length - 1];
}

export function getToolsByCategory(categoryId: ToolCategoryId): ToolDefinition[] {
  return TOOLS.filter((tool) => tool.category === categoryId);
}

export function getFileExtension(filename: string): string {
  const idx = filename.lastIndexOf('.');
  if (idx <= 0 || idx === filename.length - 1) return '';
  return filename.slice(idx + 1).toLowerCase();
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), units.length - 1);
  const value = bytes / Math.pow(k, i);
  return `${value >= 100 || i === 0 ? Math.round(value) : value.toFixed(1)} ${units[i]}`;
}

export function detectFileCategory(file: File): {
  category: ToolCategoryId;
  suggestedToolId: string;
  suggestedRoute: string;
} {
  const ext = getFileExtension(file.name);
  const mime = (file.type || '').toLowerCase();

  if (ext === 'pdf' || mime === 'application/pdf') {
    return { category: 'pdf', suggestedToolId: 'merge-pdf', suggestedRoute: '/pdf' };
  }
  if (
    mime.startsWith('image/') ||
    ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg', 'bmp', 'avif', 'tiff', 'ico', 'heic'].includes(ext)
  ) {
    return { category: 'image', suggestedToolId: 'image-compressor', suggestedRoute: '/image' };
  }
  if (
    mime.startsWith('video/') ||
    ['mp4', 'webm', 'mov', 'mkv', 'avi', 'm4v', 'flv', 'wmv'].includes(ext)
  ) {
    return { category: 'video', suggestedToolId: 'video-to-mp3', suggestedRoute: '/video' };
  }
  if (
    mime.startsWith('audio/') ||
    ['mp3', 'wav', 'ogg', 'flac', 'm4a', 'aac', 'wma', 'opus'].includes(ext)
  ) {
    return { category: 'audio', suggestedToolId: 'audio-converter', suggestedRoute: '/audio' };
  }
  if (
    mime.includes('zip') ||
    mime.includes('tar') ||
    mime.includes('gzip') ||
    ['zip', 'tar', 'gz', 'tgz', '7z', 'rar', 'bz2'].includes(ext)
  ) {
    return { category: 'archive', suggestedToolId: 'zip-extractor', suggestedRoute: '/archive' };
  }
  if (['csv', 'xlsx', 'xls'].includes(ext) || mime === 'text/csv') {
    return { category: 'utilities', suggestedToolId: 'csv-xlsx-converter', suggestedRoute: '/data#spreadsheet' };
  }
  if (['md', 'markdown'].includes(ext)) {
    return { category: 'utilities', suggestedToolId: 'markdown-to-html', suggestedRoute: '/data#markdown' };
  }
  return { category: 'utilities', suggestedToolId: 'file-inspector', suggestedRoute: '/inspector' };
}

export function createDetectedFileEntry(file: File): DetectedFileEntry {
  const extension = getFileExtension(file.name);
  const match = detectFileCategory(file);
  return {
    id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2, 8)}`,
    file,
    name: file.name,
    extension,
    mimeType: file.type || 'application/octet-stream',
    size: file.size,
    category: match.category,
    suggestedToolId: match.suggestedToolId,
    suggestedRoute: match.suggestedRoute,
  };
}
