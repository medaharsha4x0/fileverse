import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { Layout } from './components/Layout';
import { AppProvider } from './context/AppContext';
import { HomePage } from './pages/HomePage';

// Lazy-load secondary & heavy tool routes so the initial landing page stays fast
const AllToolsPage = lazy(() =>
  import('./pages/AllToolsPage').then((m) => ({ default: m.AllToolsPage })),
);
const ArchiveToolsPage = lazy(() =>
  import('./pages/ArchiveToolsPage').then((m) => ({ default: m.ArchiveToolsPage })),
);
const AudioToolsPage = lazy(() =>
  import('./pages/AudioToolsPage').then((m) => ({ default: m.AudioToolsPage })),
);
const DataToolsPage = lazy(() =>
  import('./pages/DataToolsPage').then((m) => ({ default: m.DataToolsPage })),
);
const FavoritesPage = lazy(() =>
  import('./pages/FavoritesPage').then((m) => ({ default: m.FavoritesPage })),
);
const FileInspectorPage = lazy(() =>
  import('./pages/FileInspectorPage').then((m) => ({ default: m.FileInspectorPage })),
);
const ImageToolsPage = lazy(() =>
  import('./pages/ImageToolsPage').then((m) => ({ default: m.ImageToolsPage })),
);
const OcrToolsPage = lazy(() =>
  import('./pages/OcrToolsPage').then((m) => ({ default: m.OcrToolsPage })),
);
const PdfToolsPage = lazy(() =>
  import('./pages/PdfToolsPage').then((m) => ({ default: m.PdfToolsPage })),
);
const VideoToolsPage = lazy(() =>
  import('./pages/VideoToolsPage').then((m) => ({ default: m.VideoToolsPage })),
);
const AboutPage = lazy(() =>
  import('./pages/StaticPages').then((m) => ({ default: m.AboutPage })),
);
const ContactPage = lazy(() =>
  import('./pages/StaticPages').then((m) => ({ default: m.ContactPage })),
);
const FAQPage = lazy(() =>
  import('./pages/StaticPages').then((m) => ({ default: m.FAQPage })),
);
const NotFoundPage = lazy(() =>
  import('./pages/StaticPages').then((m) => ({ default: m.NotFoundPage })),
);
const PrivacyPage = lazy(() =>
  import('./pages/StaticPages').then((m) => ({ default: m.PrivacyPage })),
);
const TermsPage = lazy(() =>
  import('./pages/StaticPages').then((m) => ({ default: m.TermsPage })),
);

function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[50vh] items-center justify-center px-4 py-20"
    >
      <div className="flex items-center gap-2.5 text-sm font-medium text-zinc-500 dark:text-zinc-400">
        <Loader2 className="h-4 w-4 animate-spin text-violet-600 dark:text-violet-400" />
        <span>Loading tool workspace…</span>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <BrowserRouter>
          <Layout>
            <Suspense fallback={<RouteLoadingFallback />}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/tools" element={<AllToolsPage />} />
                <Route path="/pdf" element={<PdfToolsPage />} />
                <Route path="/image" element={<ImageToolsPage />} />
                <Route path="/video" element={<VideoToolsPage />} />
                <Route path="/audio" element={<AudioToolsPage />} />
                <Route path="/archive" element={<ArchiveToolsPage />} />
                <Route path="/ocr" element={<OcrToolsPage />} />
                <Route path="/data" element={<DataToolsPage />} />
                <Route path="/inspector" element={<FileInspectorPage />} />
                <Route path="/utilities" element={<FileInspectorPage />} />
                <Route path="/favorites" element={<FavoritesPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/privacy" element={<PrivacyPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="/faq" element={<FAQPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </Layout>
        </BrowserRouter>
      </AppProvider>
    </MotionConfig>
  );
}
