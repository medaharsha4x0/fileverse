import { Link } from 'react-router-dom';
import { ArrowRight, Download, Lock, ShieldCheck, Sliders, Upload } from 'lucide-react';
import { motion } from 'framer-motion';
import { Dropzone } from '../components/Dropzone';
import { FAQAccordion } from '../components/FAQAccordion';
import { ToolCard } from '../components/ToolCard';
import { ToolIcon } from '../components/ToolIcon';
import { CATEGORIES, HOME_FAQS, POPULAR_TOOLS, TOOLS } from '../data/tools';

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Drop your file',
    description:
      'Drag one or multiple files directly into the browser dropzone or pick them from your device. Zero uploading takes place.',
    icon: Upload,
  },
  {
    step: '02',
    title: 'Process on your device',
    description:
      'FILEVERSE detects file types immediately and routes your file to the matching browser-based WebAssembly or Canvas tool.',
    icon: Sliders,
  },
  {
    step: '03',
    title: 'Save directly back',
    description:
      'Export converted files, archives, or verified checksums straight to disk. Close the tab and nothing remains online.',
    icon: Download,
  },
];

export function HomePage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-zinc-200/70 bg-white dark:border-zinc-800/70 dark:bg-[#0D1017]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_60%_50%_at_50%_-10%,rgba(99,102,241,0.14),transparent_70%)] dark:bg-[radial-gradient(ellipse_60%_50%_at_50%_-10%,rgba(124,58,237,0.22),transparent_70%)]"
        />

        <div className="relative mx-auto max-w-[1280px] px-4 pb-16 pt-16 sm:px-6 sm:pb-20 sm:pt-24 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto max-w-3xl text-center"
          >
            <h1 className="font-display text-[clamp(2.4rem,5vw,4rem)] font-bold leading-[1.06] tracking-[-0.03em] text-zinc-950 dark:text-white">
              Your Files. Your Way.
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-400">
              Convert, compress, edit and manage your files in seconds.
            </p>
            <p className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-zinc-600 dark:text-zinc-400">
              <Lock className="h-4 w-4 text-violet-600 dark:text-violet-400" />
              <span>Processed locally in your browser · No uploads · No account required</span>
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto mt-10 max-w-3xl"
          >
            <Dropzone />
          </motion.div>
        </div>
      </section>

      {/* Popular Tools */}
      <section className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-zinc-950 sm:text-3xl dark:text-white">
              Popular Tools
            </h2>
            <p className="mt-2 max-w-xl text-[15px] text-zinc-600 dark:text-zinc-400">
              Everyday file converters and utilities organized in one calm workspace.
            </p>
          </div>
          <Link
            to="/tools"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-violet-600 transition-colors hover:text-violet-700 dark:text-violet-400 dark:hover:text-violet-300 whitespace-nowrap shrink-0"
          >
            <span>Browse all {TOOLS.length} tools</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {POPULAR_TOOLS.map((tool) => (
            <ToolCard key={tool.id} tool={tool} showCategory />
          ))}
        </div>
      </section>

      {/* Browse by Category */}
      <section className="border-y border-zinc-200/70 bg-white dark:border-zinc-800/70 dark:bg-[#0D1017]">
        <div className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-zinc-950 sm:text-3xl dark:text-white">
              Browse by Category
            </h2>
            <p className="mt-2 text-[15px] text-zinc-600 dark:text-zinc-400">
              Jump straight to document, media, archive, OCR, or inspection tools.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CATEGORIES.map((category) => {
              const count = TOOLS.filter((t) => t.category === category.id).length;
              return (
                <Link
                  key={category.id}
                  to={category.route}
                  className="group flex flex-col justify-between rounded-2xl border border-zinc-200/80 bg-[#F8F9FB] p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-300 dark:border-zinc-800 dark:bg-[#13161F] dark:hover:border-violet-500/50"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${category.accentBg} ${category.accentText}`}
                      >
                        <ToolIcon name={category.iconName} className="h-5 w-5" />
                      </span>
                      <span className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                        {count} {count === 1 ? 'tool' : 'tools'}
                      </span>
                    </div>
                    <h3 className="mt-4 font-display text-lg font-semibold text-zinc-900 transition-colors group-hover:text-violet-600 dark:text-zinc-50 dark:group-hover:text-violet-400">
                      {category.name}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {category.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-zinc-200/60 pt-3.5 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                    <span className="truncate">{category.acceptedFormatsLabel}</span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:text-violet-600 dark:group-hover:text-violet-400" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-[1280px] px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
        <div className="max-w-xl">
          <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-zinc-950 sm:text-3xl dark:text-white">
            How It Works
          </h2>
          <p className="mt-2 text-[15px] text-zinc-600 dark:text-zinc-400">
            Simple three-step workflow designed so your files never leave your computer or phone.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="flex flex-col border-t border-zinc-200/90 pt-6 dark:border-zinc-800"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-medium tabular-nums text-violet-600 dark:text-violet-400">
                    {item.step}
                  </span>
                  <Icon className="h-5 w-5 text-zinc-400 dark:text-zinc-500" />
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Privacy & Security Section */}
      <section className="mx-auto max-w-[1280px] px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8">
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-8 subtle-card-shadow sm:p-10 lg:p-12 dark:border-zinc-800 dark:bg-[#13161F]">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <p className="inline-flex items-center gap-2 text-sm font-semibold text-violet-600 dark:text-violet-400">
                <ShieldCheck className="h-4 w-4" />
                <span>Processed locally in your browser</span>
              </p>
              <h2 className="mt-3 font-display text-2xl font-bold tracking-[-0.02em] text-zinc-950 sm:text-3xl dark:text-white">
                Zero uploads. Zero accounts. Complete ownership.
              </h2>
              <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                Contracts, tax forms, personal photos, and internal recordings should never sit on an unknown server. FILEVERSE relies solely on client-side Web APIs and open-source WebAssembly libraries so sensitive bytes never cross the network.
              </p>
            </div>
            <div className="flex flex-col items-start gap-3 sm:flex-row lg:col-span-4 lg:justify-end">
              <Link
                to="/inspector"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-700 whitespace-nowrap"
              >
                <span>Try File Inspector</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/privacy"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-zinc-200 px-5 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800 whitespace-nowrap"
              >
                Privacy Policy
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="mx-auto max-w-[1280px] px-4 pb-20 sm:px-6 sm:pb-24 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="font-display text-2xl font-bold tracking-[-0.02em] text-zinc-950 sm:text-3xl dark:text-white">
              Frequently Asked Questions
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">
              Clear answers about local processing, privacy, and how FILEVERSE rolls out real browser engines.
            </p>
            <Link
              to="/faq"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-violet-600 transition-colors hover:text-violet-700 dark:text-violet-400 dark:hover:text-violet-300"
            >
              <span>View full FAQ</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="lg:col-span-8">
            <FAQAccordion items={HOME_FAQS} />
          </div>
        </div>
      </section>
    </div>
  );
}
