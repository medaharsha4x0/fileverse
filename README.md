# FILEVERSE

**Everything You Need for Your Files, in One Place.**

FILEVERSE is a privacy-first, no-login, client-side file converter and utility workspace built with React, TypeScript, Vite, and Tailwind CSS. Every active tool processes your files directly inside your browser using Web APIs and WebAssembly—with zero server uploads and zero account walls.

---

## Tools That Run 100% Locally in the Browser

Heavy libraries (`pdf-lib`, `pdfjs-dist`, `FFmpeg.wasm`, `tesseract.js`, `jszip`, `xlsx`/SheetJS, `marked`, and `DOMPurify`) and secondary pages are loaded dynamically on demand via `import()` and `React.lazy()` so the initial landing page stays fast.

| Suite | Tools Included | Browser Engine / API | Runs Locally |
| --- | --- | --- | --- |
| **PDF Tools** (`/pdf`) | Merge, Split, Rotate, Delete & Reorder Pages, Text Watermark, Page Numbers, PDF → Image (PNG/JPG + ZIP), Image → PDF, Metadata Viewer & Editor | `pdf-lib`, `pdfjs-dist`, HTML5 Canvas, `jszip` | Yes (100%) |
| **Image Converter & Editor** (`/image`) | JPG ↔ PNG ↔ WebP ↔ BMP, SVG → PNG/JPG, GIF → PNG frame extraction, ICO/Favicon generator (16/32/48/180), Compression & quality slider, Resize, Crop, Rotate, Flip, Filters, Text watermark, Before/After slider, Batch ZIP export | HTML5 Canvas API, WebCodecs `ImageDecoder` (fallback to Canvas), `jszip` | Yes (100%) |
| **Video Converter** (`/video`) | MP4 ↔ WebM, MOV/MKV/AVI → MP4, Video → GIF, Video → MP3, Trim, Mute, Resize (360p–1080p/Original), Quality presets | `@ffmpeg/ffmpeg` (single-threaded `@ffmpeg/core` WASM) | Yes (100%) |
| **Audio Converter** (`/audio`) | MP3 ↔ WAV ↔ OGG ↔ AAC ↔ FLAC ↔ M4A, Trim, Volume adjustment, Bitrate controls, Canvas waveform preview & player | `@ffmpeg/ffmpeg` WASM, Web Audio API | Yes (100%) |
| **OCR Tools** (`/ocr`) | Text extraction from PNG/JPG/WEBP images & PDF pages, 5 languages (English, Spanish, French, Hindi, German), searchable output, Copy & TXT export | `tesseract.js` (WASM), `pdfjs-dist` | Yes (100%) |
| **Archive Converter** (`/archive`) | Create ZIP archives, inspect uploaded ZIP entries, directory-traversal (`../`) safety validation, extract individual/selected/all files | `jszip` | Yes (100%) |
| **Document & Data Tools** (`/data`) | CSV ↔ XLSX conversion with sheet switcher & table preview; Markdown → HTML with live preview & standalone export | `xlsx` (SheetJS), `marked`, `DOMPurify` (sandboxed iframe preview) | Yes (100%) |
| **File Inspector & Utilities** (`/inspector`) | Magic-byte MIME verification, hex header dump, media/image metadata, SHA-256 checksum, `.inspect.json` reports + ZIP, Base64 Encode/Decode & file Data URL, JSON Formatter & Validator, QR Code Generator (PNG/SVG), Text Diff (inline & side-by-side) | Web Crypto API, File API, `TextEncoder`/`TextDecoder`, `qrcode`, `jszip` | Yes (100%) |

### Not Yet Local / Notes
- **PDF to Word (DOCX)**: High-fidelity layout-preserving conversion requires a server-side layout engine and is clearly marked as **Server Engine Required (Coming in v2)** inside `/pdf`.
- **Spreadsheet dependency note**: The npm registry build of `xlsx` (`0.18.5`) carries upstream advisories (`GHSA-4r6h-8v6p-xvw6`, `GHSA-5pgg-2g8v-p4x9`). If you deploy for untrusted spreadsheets, consider installing the latest SheetJS `0.20.x` tarball from SheetJS's official distribution.
- **Preferences only**: `localStorage` stores only `fileverse-theme` (Light/Dark/System) and `fileverse-favorites` (pinned tool IDs).
- **Keyboard & Accessibility**: Includes per-route titles/descriptions, a skip-to-content link, `⌘K` / `Ctrl+K` command search with combobox arrow navigation, `Escape` dismissal for modals and mobile menus, high-contrast light/dark focus rings, and ARIA bindings on tabs and accordions.

---

## Local Development

```bash
npm install
npm run dev      # Starts Vite dev server on http://localhost:3000
npm run lint     # Runs TypeScript check (tsc --noEmit)
npm run build    # Produces production static bundle in dist/
npm run preview  # Previews the production build locally
```

---

## Deploy for Free (Static SPA)

Because FILEVERSE runs completely in the browser with no required backend server or environment variables, it deploys directly to any free static host.

### Deploy to Vercel (Free Hobby Plan)

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Verify the build settings (auto-detected for Vite):
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Add a `vercel.json` at the project root so direct refreshes on client routes (like `/pdf` or `/ocr`) serve `index.html`:
   ```json
   {
     "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
   }
   ```
5. Click **Deploy**.

### Deploy to Netlify (Free Starter Plan)

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Go to [app.netlify.com](https://app.netlify.com) and select **Add new site → Import an existing project**.
3. Configure the build settings:
   - **Build Command**: `npm run build`
   - **Publish Directory**: `dist`
4. Add a `netlify.toml` at the project root (or `public/_redirects` containing `/* /index.html 200`) for SPA routing:
   ```toml
   [build]
     command = "npm run build"
     publish = "dist"

   [[redirects]]
     from = "/*"
     to = "/index.html"
     status = 200
   ```
5. Click **Deploy site**.

> **Note on FFmpeg.wasm**: FILEVERSE loads the single-threaded `@ffmpeg/core` build so it works seamlessly out of the box on Vercel, Netlify, and embedded iframes **without** requiring `Cross-Origin-Opener-Policy` / `Cross-Origin-Embedder-Policy` headers.
