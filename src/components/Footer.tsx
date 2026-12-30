import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { Logo } from './Logo';

const TOOL_LINKS = [
  { to: '/tools', label: 'All Tools' },
  { to: '/pdf', label: 'PDF Tools' },
  { to: '/image', label: 'Image Converter' },
  { to: '/video', label: 'Video Converter' },
  { to: '/audio', label: 'Audio Converter' },
  { to: '/archive', label: 'Archive Converter' },
  { to: '/ocr', label: 'OCR Tools' },
  { to: '/data', label: 'Data Tools' },
  { to: '/inspector', label: 'File Inspector' },
];

const INFO_LINKS = [
  { to: '/about', label: 'About' },
  { to: '/privacy', label: 'Privacy Policy' },
  { to: '/terms', label: 'Terms' },
  { to: '/faq', label: 'FAQ' },
  { to: '/contact', label: 'Contact' },
];

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-zinc-200/80 bg-white dark:border-zinc-800/80 dark:bg-[#0D1017]">
      <div className="mx-auto max-w-[1280px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link to="/" className="inline-flex">
              <Logo />
            </Link>
            <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">
              Your files remain yours. Convert with confidence.
            </p>
            <p className="mt-3 inline-flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
              <Lock className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
              <span>Processed locally in your browser · No uploads · No account</span>
            </p>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Tools
            </h3>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5">
              {TOOL_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-sm text-zinc-600 transition-colors hover:text-violet-600 dark:text-zinc-400 dark:hover:text-violet-400"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Information
            </h3>
            <ul className="mt-4 space-y-2.5">
              {INFO_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-sm text-zinc-600 transition-colors hover:text-violet-600 dark:text-zinc-400 dark:hover:text-violet-400"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-zinc-200/70 pt-6 text-xs text-zinc-500 sm:flex-row sm:items-center dark:border-zinc-800/70 dark:text-zinc-400">
          <p>© {year} FILEVERSE. Everything You Need for Your Files, in One Place.</p>
          <p>Client-side Web &amp; WebAssembly workspace</p>
        </div>
      </div>
    </footer>
  );
}
