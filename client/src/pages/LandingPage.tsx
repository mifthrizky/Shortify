import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { ClickTrendArtwork } from '../components/ClickTrendArtwork';
import { CopyButton } from '../components/CopyButton';
import { LandingFlowArtwork } from '../components/LandingFlowArtwork';
import { useAuth } from '../hooks/AuthContext';
import { useToast } from '../hooks/ToastContext';
import { ApiError, api } from '../lib/api';
import type { LinkItem } from '../lib/types';

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [originalUrl, setOriginalUrl] = useState('');
  const [alias, setAlias] = useState('');
  const [title, setTitle] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [createdLink, setCreatedLink] = useState<LinkItem | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const link = await api.links.create({
        originalUrl: originalUrl.trim(),
        alias: alias.trim() || undefined,
        title: title.trim() || undefined,
      });
      setCreatedLink(link);
      setOriginalUrl('');
      setAlias('');
      setTitle('');
      showToast('Short link created');
    } catch (err) {
      if (err instanceof ApiError) {
        const detailMsg = err.details?.[0]?.message;
        setErrorMessage(detailMsg ?? err.message);
      } else {
        setErrorMessage('Something went wrong. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-20 pb-8 sm:space-y-24">
      <section className="grid items-center gap-10 py-3 sm:py-6 lg:grid-cols-[minmax(0,1fr)_minmax(360px,0.88fr)] lg:gap-16">
        <div className="hero-reveal hero-reveal--copy max-w-xl">
          <div className="inline-flex items-center gap-2.5 rounded-full border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-600 text-white">
              <BrandMark className="hero-mark-draw h-4 w-4" />
            </span>
            <span>Link sharing, minus the guesswork</span>
          </div>

          <h1 className="mt-7 max-w-[11ch] text-[2.75rem] leading-[1.02] font-semibold tracking-[-0.055em] text-slate-950 sm:text-6xl lg:text-[4.4rem]">
            Short links.
            <span className="block text-indigo-600">Clearer insight.</span>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
            Turn long URLs into links that are easy to share — and see what happens after people
            click. Start without an account; sign up when you want to manage links and explore
            analytics.
          </p>

          <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-slate-600 sm:text-sm">
            <span className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" aria-hidden="true" />
              No account needed to start
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" aria-hidden="true" />
              No tracking cookies
            </span>
          </div>
        </div>

        <div className="relative">
          <div className="hero-reveal hero-reveal--form relative z-10 overflow-hidden rounded-[1.75rem] border border-slate-200/90 bg-white shadow-[0_28px_80px_-48px_rgba(15,23,42,0.38)]">
            <LandingFlowArtwork />
            <div className="p-5 sm:p-7">
              <div className="mb-6">
                <p className="text-xs font-semibold text-indigo-700">Make a short link</p>
                <h2 className="mt-1 text-xl font-semibold tracking-tight text-slate-950">
                  Paste your destination
                </h2>
              </div>

              <form onSubmit={(e) => void handleSubmit(e)}>
                <label
                  htmlFor="landing-url"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Long URL
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    id="landing-url"
                    type="url"
                    required
                    autoComplete="url"
                    spellCheck={false}
                    value={originalUrl}
                    onChange={(e) => setOriginalUrl(e.target.value)}
                    placeholder="https://example.com/your-link"
                    className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition duration-200 hover:bg-indigo-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span>{isSubmitting ? 'Shortening…' : 'Shorten link'}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="mt-4">
                  <button
                    type="button"
                    aria-expanded={showAdvanced}
                    aria-controls="landing-advanced-options"
                    onClick={() => setShowAdvanced((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-800"
                  >
                    {showAdvanced ? (
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>Set a custom alias or title</span>
                  </button>

                  {showAdvanced && (
                    <div
                      id="landing-advanced-options"
                      className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2"
                    >
                      <div>
                        <label
                          htmlFor="landing-alias"
                          className="mb-1.5 block text-xs font-medium text-slate-700"
                        >
                          Custom alias
                        </label>
                        <input
                          id="landing-alias"
                          type="text"
                          value={alias}
                          onChange={(e) => setAlias(e.target.value)}
                          placeholder="my-brand-link"
                          pattern="[A-Za-z0-9_-]{3,32}"
                          minLength={3}
                          maxLength={32}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                        />
                        <p className="mt-1 text-[11px] text-slate-500">
                          3–32 letters, numbers, _ or -
                        </p>
                      </div>
                      <div>
                        <label
                          htmlFor="landing-title"
                          className="mb-1.5 block text-xs font-medium text-slate-700"
                        >
                          Link title
                        </label>
                        <input
                          id="landing-title"
                          type="text"
                          maxLength={120}
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          placeholder="Campaign name (optional)"
                          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {errorMessage && (
                  <p
                    role="alert"
                    className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm font-medium text-rose-700"
                  >
                    {errorMessage}
                  </p>
                )}
              </form>

              {createdLink && (
                <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:p-5">
                  <p className="text-xs font-semibold text-emerald-800">
                    Your link is ready to share
                  </p>
                  <div className="mt-2 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="min-w-0">
                      <a
                        href={createdLink.shortUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex max-w-full items-center gap-1.5 break-all font-mono text-sm font-semibold text-slate-950 transition-colors hover:text-indigo-700"
                      >
                        <span>{createdLink.shortUrl}</span>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      </a>
                      <p className="mt-1 truncate text-xs text-slate-600">
                        {createdLink.originalUrl}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <CopyButton text={createdLink.shortUrl} />
                      {isAuthenticated && (
                        <Link
                          to={`/dashboard/links/${createdLink.id}`}
                          className="rounded-lg border border-indigo-200 bg-white px-3 py-2 text-sm font-medium text-indigo-700 transition-colors hover:bg-indigo-50"
                        >
                          Analytics
                        </Link>
                      )}
                    </div>
                  </div>
                  {!isAuthenticated && (
                    <p className="mt-3 border-t border-emerald-200/80 pt-3 text-xs leading-5 text-slate-600">
                      Guest links cannot be edited later.{' '}
                      <Link
                        to="/register"
                        className="font-semibold text-indigo-700 hover:underline"
                      >
                        Create a free account
                      </Link>{' '}
                      to manage links and inspect click analytics.
                    </p>
                  )}
                </div>
              )}

              <p className="mt-5 border-t border-slate-100 pt-4 text-xs leading-5 text-slate-500">
                No tracking cookies. Visitor IPs are never stored in raw form.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section
        aria-label="Key capabilities"
        className="border-t border-slate-200/80 pt-10 sm:pt-12"
      >
        <div className="grid gap-8 lg:grid-cols-[minmax(220px,0.68fr)_minmax(0,1.32fr)] lg:gap-14">
          <div className="max-w-sm lg:pt-2">
            <p className="text-xs font-semibold tracking-wide text-indigo-700">Built for clarity</p>
            <h2 className="mt-3 text-balance text-2xl leading-tight font-semibold tracking-[-0.035em] text-slate-950 sm:text-3xl">
              Make the link lighter. Keep the signal.
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              A tidy URL on the outside; useful trends on the inside. No tracking cookies or raw IP
              storage.
            </p>
            <p className="mt-5 border-l-2 border-indigo-300 pl-3 text-xs leading-5 text-slate-500">
              Fast by design. Private by default.
            </p>
          </div>

          <div className="grid items-start gap-4">
            <article className="grid gap-6 rounded-3xl border border-indigo-100/80 bg-indigo-50/65 p-5 sm:p-6 md:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] md:items-center">
              <div className="max-w-sm">
                <p className="text-xs font-semibold text-indigo-700">After the click</p>
                <h3 className="mt-2 text-lg font-semibold tracking-tight text-slate-950">
                  See what each link is doing.
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Follow daily trends, top referrers, recent clicks, and estimated unique visitors
                  in one place.
                </p>
              </div>
              <ClickTrendArtwork />
            </article>

            <div className="grid items-start gap-4 sm:grid-cols-2">
              <article className="rounded-3xl border border-slate-200/80 bg-white p-5 sm:p-6">
                <div className="mb-5 flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-[10px] font-medium text-slate-500">
                    HTTP 302
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-slate-950">Fast redirects</h3>
                <p className="mt-1.5 text-sm leading-5 text-slate-600">
                  Visitors reach the destination quickly while click tracking runs in the
                  background.
                </p>
              </article>

              <article className="rounded-3xl border border-[#e9e3d8] bg-[#f4f0e7]/75 p-5 sm:p-6">
                <div className="mb-5 flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/80 bg-white/75 font-mono text-xs font-semibold text-indigo-700">
                    #
                  </span>
                  <span className="rounded-lg border border-white/80 bg-white/65 px-2.5 py-1.5 font-mono text-[10px] font-medium text-slate-500">
                    IP / HMAC
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-slate-950">Privacy-first by design</h3>
                <p className="mt-1.5 text-sm leading-5 text-slate-600">
                  No tracking cookies and no raw IP storage.
                </p>
              </article>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
