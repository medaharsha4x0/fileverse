import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { FAQAccordion } from '../components/FAQAccordion';
import { HOME_FAQS } from '../data/tools';

function EditorialShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <h1 className="font-display text-3xl font-bold tracking-[-0.025em] text-zinc-950 sm:text-4xl dark:text-white">
        {title}
      </h1>
      <p className="mt-3 text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
        {subtitle}
      </p>
      <div className="mt-10 space-y-8 text-[15px] leading-relaxed text-zinc-700 dark:text-zinc-300">
        {children}
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <EditorialShell
      title="About FILEVERSE"
      subtitle="Everything You Need for Your Files, in One Place — built around privacy, simplicity, and real client-side software."
    >
      <section className="space-y-3 border-t border-zinc-200/80 pt-6 dark:border-zinc-800">
        <h2 className="font-display text-xl font-semibold text-zinc-900 dark:text-zinc-100">
          Why we built it
        </h2>
        <p>
          Most online file converters ask you to upload personal PDFs, contracts, photos, or recordings to remote servers just to change a file extension or check a checksum. FILEVERSE takes the opposite approach: bring open-source Web and WebAssembly tools directly to the browser tab you already have open.
        </p>
      </section>

      <section className="space-y-3 border-t border-zinc-200/80 pt-6 dark:border-zinc-800">
        <h2 className="font-display text-xl font-semibold text-zinc-900 dark:text-zinc-100">
          Our core principles
        </h2>
        <ul className="space-y-3">
          <li>
            <strong className="text-zinc-900 dark:text-zinc-100">Privacy by architecture:</strong>{' '}
            Your files stay in device memory. No upload buckets, no background copies, no retention windows.
          </li>
          <li>
            <strong className="text-zinc-900 dark:text-zinc-100">No login walls:</strong>{' '}
            Open the site, drop your file, and get work done immediately. Preferences and favorites live in localStorage.
          </li>
          <li>
            <strong className="text-zinc-900 dark:text-zinc-100">Honest engineering:</strong>{' '}
            Every tool ships with real client-side processing—never simulated progress bars or fake output downloads.
          </li>
        </ul>
      </section>

      <div className="pt-2">
        <Link
          to="/tools"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-violet-700"
        >
          <span>Browse All Tools</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </EditorialShell>
  );
}

export function PrivacyPage() {
  return (
    <EditorialShell
      title="Privacy Policy"
      subtitle="Your files remain yours. Convert with confidence."
    >
      <div className="flex items-start gap-3 rounded-2xl border border-zinc-200/80 bg-white p-5 subtle-card-shadow dark:border-zinc-800 dark:bg-[#13161F]">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-violet-600 dark:text-violet-400" />
        <p className="text-sm text-zinc-700 dark:text-zinc-300">
          <strong className="text-zinc-900 dark:text-zinc-100">Short version:</strong> FILEVERSE does not upload, inspect remotely, store, or sell any files you select in the browser.
        </p>
      </div>

      <section className="space-y-3 border-t border-zinc-200/80 pt-6 dark:border-zinc-800">
        <h2 className="font-display text-xl font-semibold text-zinc-900 dark:text-zinc-100">
          Local file processing
        </h2>
        <p>
          Files dropped into the Home dropzone or loaded inside File Inspector are read strictly via standard browser APIs (File API, FileReader, Web Crypto API, and native media elements). File bytes never leave your computer or phone.
        </p>
      </section>

      <section className="space-y-3 border-t border-zinc-200/80 pt-6 dark:border-zinc-800">
        <h2 className="font-display text-xl font-semibold text-zinc-900 dark:text-zinc-100">
          Browser localStorage
        </h2>
        <p>
          To keep your workspace comfortable without accounts or tracking cookies, FILEVERSE saves only two preferences in your browser&apos;s localStorage:
        </p>
        <ul className="list-disc space-y-1.5 pl-5 text-sm">
          <li>
            <span className="font-mono text-xs">fileverse-theme</span> — your Light, Dark, or System display preference.
          </li>
          <li>
            <span className="font-mono text-xs">fileverse-favorites</span> — the list of tool IDs you starred as favorites.
          </li>
        </ul>
      </section>

      <section className="space-y-3 border-t border-zinc-200/80 pt-6 dark:border-zinc-800">
        <h2 className="font-display text-xl font-semibold text-zinc-900 dark:text-zinc-100">
          No accounts or personal tracking
        </h2>
        <p>
          We do not require registration, email sign-up, or payment details. Clearing your browser site data removes all saved preferences immediately.
        </p>
      </section>
    </EditorialShell>
  );
}

export function TermsPage() {
  return (
    <EditorialShell
      title="Terms of Use"
      subtitle="Clear, straightforward terms for using a client-side file utility platform."
    >
      <section className="space-y-3 border-t border-zinc-200/80 pt-6 dark:border-zinc-800">
        <h2 className="font-display text-xl font-semibold text-zinc-900 dark:text-zinc-100">
          Acceptable use
        </h2>
        <p>
          You retain full ownership and responsibility for all files you open, inspect, or convert inside FILEVERSE. Only process files you have the right to access and modify.
        </p>
      </section>

      <section className="space-y-3 border-t border-zinc-200/80 pt-6 dark:border-zinc-800">
        <h2 className="font-display text-xl font-semibold text-zinc-900 dark:text-zinc-100">
          Client-side execution &amp; backups
        </h2>
        <p>
          Because operations run locally inside your web browser, performance and memory limits vary by device. Always keep original backups of critical documents and archives.
        </p>
      </section>

      <section className="space-y-3 border-t border-zinc-200/80 pt-6 dark:border-zinc-800">
        <h2 className="font-display text-xl font-semibold text-zinc-900 dark:text-zinc-100">
          Warranty disclaimer
        </h2>
        <p>
          FILEVERSE is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo; basis without warranties of any kind. We continuously test and improve browser engines as new phases ship.
        </p>
      </section>
    </EditorialShell>
  );
}

export function FAQPage() {
  return (
    <EditorialShell
      title="Frequently Asked Questions"
      subtitle="Everything you need to know about privacy, browser processing, and FILEVERSE tool phases."
    >
      <FAQAccordion items={HOME_FAQS} />

      <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-zinc-200/80 bg-white p-6 sm:flex-row sm:items-center dark:border-zinc-800 dark:bg-[#13161F]">
        <div>
          <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
            Have another question?
          </h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Send a note or format request from our contact page.
          </p>
        </div>
        <Link
          to="/contact"
          className="inline-flex h-10 items-center rounded-xl bg-violet-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-violet-700 whitespace-nowrap"
        >
          Contact Us
        </Link>
      </div>
    </EditorialShell>
  );
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError('Please complete your name, email address, and message.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');
    setSubmitted(true);
  };

  return (
    <EditorialShell
      title="Contact"
      subtitle="Share feedback, report a browser issue, or suggest a file format you would like added next."
    >
      <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 subtle-card-shadow sm:p-8 dark:border-zinc-800 dark:bg-[#13161F]">
        {submitted ? (
          <div className="py-6 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600 dark:text-emerald-400" />
            <h2 className="mt-4 font-display text-xl font-semibold text-zinc-900 dark:text-zinc-100">
              Message prepared locally
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-zinc-600 dark:text-zinc-400">
              Because FILEVERSE runs 100% client-side with no backend server, this form validates your input in the browser without sending network data.
            </p>
            <button
              type="button"
              onClick={() => {
                setSubmitted(false);
                setName('');
                setEmail('');
                setMessage('');
              }}
              className="mt-6 inline-flex h-10 items-center rounded-xl border border-zinc-200 px-4 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              Write another message
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div>
              <label
                htmlFor="contact-name"
                className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
              >
                Name
              </label>
              <input
                id="contact-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="mt-1.5 h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-violet-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
              />
            </div>

            <div>
              <label
                htmlFor="contact-email"
                className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
              >
                Email
              </label>
              <input
                id="contact-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 h-11 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 px-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-violet-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
              />
            </div>

            <div>
              <label
                htmlFor="contact-message"
                className="block text-sm font-medium text-zinc-800 dark:text-zinc-200"
              >
                Message
              </label>
              <textarea
                id="contact-message"
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Which file format or browser feature would help you most?"
                className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-violet-500 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:placeholder:text-zinc-500"
              />
            </div>

            {error && (
              <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">
                {error}
              </p>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="inline-flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                <Lock className="h-3.5 w-3.5" />
                <span>Validated locally — no files or tracking sent</span>
              </p>
              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-violet-700 whitespace-nowrap"
              >
                <Mail className="h-4 w-4" />
                <span>Validate &amp; Submit</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </EditorialShell>
  );
}

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center sm:px-6">
      <p className="font-mono text-sm font-medium text-violet-600 dark:text-violet-400">404</p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-[-0.025em] text-zinc-950 dark:text-white">
        Page not found
      </h1>
      <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
        The route you opened does not exist. Head back to the FILEVERSE workspace or browse all tools.
      </p>
      <div className="mt-7 flex items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex min-h-[42px] items-center rounded-xl bg-violet-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-violet-700"
        >
          Go Home
        </Link>
        <Link
          to="/tools"
          className="inline-flex min-h-[42px] items-center rounded-xl border border-zinc-200 px-5 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          All Tools
        </Link>
      </div>
    </div>
  );
}
