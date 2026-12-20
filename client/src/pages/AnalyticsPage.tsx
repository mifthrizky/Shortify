import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ExternalLink, Globe, MousePointerClick, Users } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CopyButton } from '../components/CopyButton';
import { ApiError, api } from '../lib/api';

const PERIOD_OPTIONS = [7, 14, 30] as const;

function formatDateTimeUtc(iso: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  }).format(new Date(iso));
}

export function AnalyticsPage() {
  const { id } = useParams();
  const linkId = Number(id);
  const [days, setDays] = useState<number>(7);

  const analyticsQuery = useQuery({
    queryKey: ['analytics', linkId, days],
    queryFn: () => api.links.analytics(linkId, days),
    enabled: Number.isInteger(linkId) && linkId > 0,
  });

  if (!Number.isInteger(linkId) || linkId <= 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-sm text-slate-600">Invalid link ID.</p>
        <Link
          to="/dashboard"
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  if (analyticsQuery.isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-48 animate-pulse rounded-xl bg-slate-200" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-2xl bg-white" />
      </div>
    );
  }

  if (analyticsQuery.isError || !analyticsQuery.data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
        <p className="text-sm font-medium text-rose-800">
          {analyticsQuery.error instanceof ApiError
            ? analyticsQuery.error.message
            : 'Unable to load analytics for this link.'}
        </p>
        <Link
          to="/dashboard"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const data = analyticsQuery.data;
  const maxRefClicks = Math.max(1, ...data.topReferrers.map((r) => r.clicks));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="min-w-0">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Dashboard</span>
          </Link>
          <h1 className="mt-2 truncate text-2xl font-bold tracking-tight text-slate-900">
            {data.link.title || `/${data.link.shortCode}`}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <a
              href={data.link.shortUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-mono text-sm font-semibold text-indigo-600 hover:underline"
            >
              <span>{data.link.shortUrl}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <CopyButton text={data.link.shortUrl} compact />
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                data.link.isActive
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              {data.link.isActive ? 'Active' : 'Inactive'}
            </span>
          </div>
          <p className="mt-1 truncate text-xs text-slate-500">{data.link.originalUrl}</p>
        </div>

        {/* Period Switcher */}
        <div
          role="group"
          aria-label="Analytics period"
          className="inline-flex shrink-0 rounded-xl border border-slate-200 bg-white p-1"
        >
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setDays(opt)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                days === opt
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {opt}d
            </button>
          ))}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wide">Total Clicks</span>
            <MousePointerClick className="h-4 w-4 text-indigo-600" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums tracking-tight text-slate-900">
            {data.totalClicks}
          </p>
          <p className="mt-1 text-xs text-slate-500">All-time recorded clicks</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wide">
              Last {data.days} Days
            </span>
            <Globe className="h-4 w-4 text-indigo-600" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums tracking-tight text-slate-900">
            {data.periodClicks}
          </p>
          <p className="mt-1 text-xs text-slate-500">Clicks within selected UTC window</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wide">
              Est. Unique Visitors
            </span>
            <Users className="h-4 w-4 text-indigo-600" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums tracking-tight text-slate-900">
            {data.uniqueVisitors}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Estimate from anonymized IP hashes ({data.days}d)
          </p>
        </div>
      </div>

      {/* Daily Clicks Chart */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="mb-4 flex items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">Daily Clicks</h2>
          <span className="text-xs text-slate-500">UTC calendar days</span>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.dailyClicks} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11, fill: '#64748b' }}
                tickFormatter={(val: string) => val.slice(5)}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: '#f1f5f9' }}
                contentStyle={{
                  borderRadius: '0.75rem',
                  borderColor: '#e2e8f0',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="clicks" fill="#4f46e5" radius={[6, 6, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Top Referrers & Recent Clicks */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="mb-4 text-base font-semibold text-slate-900">Top Referrers</h2>
          {data.topReferrers.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No referrer data recorded in this period.
            </p>
          ) : (
            <ul className="space-y-3">
              {data.topReferrers.map((ref) => {
                const widthPct = Math.round((ref.clicks / maxRefClicks) * 100);
                return (
                  <li key={ref.referrer} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="truncate font-medium text-slate-800">{ref.referrer}</span>
                      <span className="ml-2 font-semibold text-slate-900">{ref.clicks}</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-indigo-500"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="mb-4 text-base font-semibold text-slate-900">Recent Clicks (Latest 20)</h2>
          {data.recentClicks.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">No clicks recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="pb-2 pr-3 font-semibold">Time (UTC)</th>
                    <th className="pb-2 pr-3 font-semibold">Referrer</th>
                    <th className="pb-2 font-semibold">User Agent</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.recentClicks.map((click) => (
                    <tr key={click.id}>
                      <td className="whitespace-nowrap py-2.5 pr-3 text-slate-600">
                        {formatDateTimeUtc(click.clickedAt)}
                      </td>
                      <td className="max-w-[140px] truncate py-2.5 pr-3 font-medium text-slate-800">
                        {click.referrerHost || 'Direct / Unknown'}
                      </td>
                      <td
                        className="max-w-[180px] truncate py-2.5 text-slate-500"
                        title={click.userAgent ?? undefined}
                      >
                        {click.userAgent || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
