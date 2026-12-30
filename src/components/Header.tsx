import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Heart, Menu, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/tools', label: 'All Tools' },
  { to: '/pdf', label: 'PDF' },
  { to: '/image', label: 'Image' },
  { to: '/video', label: 'Video' },
  { to: '/audio', label: 'Audio' },
  { to: '/inspector', label: 'Utilities' },
];

export function Header() {
  const { openSearch, favoriteCount } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileMenuOpen]);

  return (
    <>
      <header
        className={`sticky top-0 z-40 h-16 w-full glass-surface transition-colors duration-200 ${
          scrolled
            ? 'border-b border-zinc-200/80 bg-white/85 dark:border-zinc-800/80 dark:bg-[#0B0D12]/85'
            : 'border-b border-zinc-200/40 bg-white/70 dark:border-zinc-800/40 dark:bg-[#0B0D12]/70'
        }`}
      >
        <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            aria-label="FILEVERSE Home"
            className="shrink-0 whitespace-nowrap rounded-lg py-1 transition-opacity hover:opacity-85"
          >
            <Logo />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 lg:flex"
          >
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'text-violet-600 dark:text-violet-400'
                      : 'text-zinc-600 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span>{item.label}</span>
                    {isActive && (
                      <motion.span
                        layoutId="header-active-indicator"
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute bottom-0.5 left-3 right-3 h-[2px] rounded-full bg-violet-600 dark:bg-violet-400"
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={openSearch}
              aria-label="Search tools"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-zinc-200/80 bg-zinc-50/80 px-3 text-sm text-zinc-500 transition-colors hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-400 dark:hover:border-zinc-700 dark:hover:text-zinc-100 whitespace-nowrap shrink-0"
            >
              <Search className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">Search tools</span>
              <kbd className="hidden rounded-md bg-zinc-200/70 px-1.5 py-0.5 font-mono text-[11px] font-medium text-zinc-600 md:inline dark:bg-zinc-800 dark:text-zinc-400">
                ⌘K
              </kbd>
            </button>

            <Link
              to="/favorites"
              aria-label={`Favorites (${favoriteCount})`}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100 shrink-0"
            >
              <Heart className="h-[18px] w-[18px]" />
              {favoriteCount > 0 && (
                <span className="sr-only">{favoriteCount} saved</span>
              )}
            </Link>

            <div className="hidden sm:block">
              <ThemeToggle />
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-zinc-700 transition-colors hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800/70 lg:hidden shrink-0"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMobileMenuOpen(false)}
              className="absolute inset-0 bg-zinc-950/40 backdrop-blur-xs"
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Mobile navigation"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="absolute bottom-0 right-0 top-0 flex w-[min(320px,86vw)] flex-col bg-white shadow-2xl dark:bg-[#11141C]"
            >
              <div className="flex h-16 items-center justify-between border-b border-zinc-200/80 px-5 dark:border-zinc-800/80">
                <Logo />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="flex-1 overflow-y-auto px-4 py-5" aria-label="Mobile links">
                <div className="space-y-1">
                  {NAV_LINKS.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        `flex min-h-[44px] items-center rounded-xl px-4 text-[15px] font-medium transition-colors ${
                          isActive
                            ? 'bg-violet-500/10 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300'
                            : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800/70'
                        }`
                      }
                    >
                      {item.label}
                    </NavLink>
                  ))}
                  <NavLink
                    to="/archive"
                    className={({ isActive }) =>
                      `flex min-h-[44px] items-center rounded-xl px-4 text-[15px] font-medium transition-colors ${
                        isActive
                          ? 'bg-violet-500/10 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300'
                          : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800/70'
                      }`
                    }
                  >
                    Archive Converter
                  </NavLink>
                  <NavLink
                    to="/ocr"
                    className={({ isActive }) =>
                      `flex min-h-[44px] items-center rounded-xl px-4 text-[15px] font-medium transition-colors ${
                        isActive
                          ? 'bg-violet-500/10 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300'
                          : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800/70'
                      }`
                    }
                  >
                    OCR Tools
                  </NavLink>
                  <NavLink
                    to="/data"
                    className={({ isActive }) =>
                      `flex min-h-[44px] items-center rounded-xl px-4 text-[15px] font-medium transition-colors ${
                        isActive
                          ? 'bg-violet-500/10 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300'
                          : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800/70'
                      }`
                    }
                  >
                    Data Tools
                  </NavLink>
                  <NavLink
                    to="/favorites"
                    className={({ isActive }) =>
                      `flex min-h-[44px] items-center justify-between rounded-xl px-4 text-[15px] font-medium transition-colors ${
                        isActive
                          ? 'bg-violet-500/10 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300'
                          : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800/70'
                      }`
                    }
                  >
                    <span>Favorites</span>
                    <span className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                      {favoriteCount}
                    </span>
                  </NavLink>
                </div>
              </nav>

              <div className="border-t border-zinc-200/80 p-5 dark:border-zinc-800/80">
                <p className="mb-2.5 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Appearance
                </p>
                <ThemeToggle variant="segmented" />
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
