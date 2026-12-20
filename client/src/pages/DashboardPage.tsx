import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BarChart3, ExternalLink, Link2, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { CopyButton } from '../components/CopyButton';
import { Modal } from '../components/Modal';
import { useDebounce } from '../hooks/useDebounce';
import { useToast } from '../hooks/ToastContext';
import { ApiError, api } from '../lib/api';
import type { LinkItem } from '../lib/types';

function formatShortDate(iso: string): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(iso));
}

export function DashboardPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [sort, setSort] = useState<'created_at' | 'clicks'>('created_at');
  const debouncedSearch = useDebounce(searchInput, 300);

  // Create modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [newUrl, setNewUrl] = useState('');
  const [newAlias, setNewAlias] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);

  // Edit modal state
  const [editingLink, setEditingLink] = useState<LinkItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editUrl, setEditUrl] = useState('');
  const [editActive, setEditActive] = useState(true);
  const [editError, setEditError] = useState<string | null>(null);

  // Delete confirmation modal state
  const [deletingLink, setDeletingLink] = useState<LinkItem | null>(null);

  const linksQuery = useQuery({
    queryKey: ['links', page, debouncedSearch, sort],
    queryFn: () =>
      api.links.list({
        page,
        limit: 10,
        q: debouncedSearch,
        sort,
      }),
  });

  const createMutation = useMutation({
    mutationFn: api.links.create,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['links'] });
      setCreateOpen(false);
      setNewUrl('');
      setNewAlias('');
      setNewTitle('');
      setCreateError(null);
      showToast('Short link created');
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setCreateError(err.details?.[0]?.message ?? err.message);
      } else {
        setCreateError('Failed to create link');
      }
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: number;
      payload: { title?: string | null; originalUrl?: string; isActive?: boolean };
    }) => api.links.update(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['links'] });
      setEditingLink(null);
      setEditError(null);
      showToast('Link updated');
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        setEditError(err.details?.[0]?.message ?? err.message);
      } else {
        setEditError('Failed to update link');
      }
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) =>
      api.links.update(id, { isActive }),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ['links'] });
      showToast(updated.isActive ? 'Link activated' : 'Link deactivated', 'info');
    },
    onError: (err) => {
      showToast(err instanceof ApiError ? err.message : 'Failed to toggle status', 'error');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: api.links.remove,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['links'] });
      setDeletingLink(null);
      showToast('Link deleted');
    },
    onError: (err) => {
      showToast(err instanceof ApiError ? err.message : 'Failed to delete link', 'error');
    },
  });

  const openEditModal = (link: LinkItem) => {
    setEditingLink(link);
    setEditTitle(link.title ?? '');
    setEditUrl(link.originalUrl);
    setEditActive(link.isActive);
    setEditError(null);
  };

  const handleCreateSubmit = (e: FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    createMutation.mutate({
      originalUrl: newUrl.trim(),
      alias: newAlias.trim() || undefined,
      title: newTitle.trim() || undefined,
    });
  };

  const handleEditSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!editingLink) return;
    setEditError(null);
    updateMutation.mutate({
      id: editingLink.id,
      payload: {
        title: editTitle.trim() || null,
        originalUrl: editUrl.trim(),
        isActive: editActive,
      },
    });
  };

  const items = linksQuery.data?.data ?? [];
  const pagination = linksQuery.data?.pagination;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Your Links</h1>
          <p className="mt-1 text-sm text-slate-600">
            Create, organize, and track performance for all your short URLs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setCreateError(null);
            setCreateOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Short Link</span>
        </button>
      </div>

      {/* Search & Sort Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <label htmlFor="dashboard-search" className="sr-only">
            Search links
          </label>
          <input
            id="dashboard-search"
            type="search"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(1);
            }}
            placeholder="Search by title, URL, or alias..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="dashboard-sort" className="text-xs font-medium text-slate-600">
            Sort by
          </label>
          <select
            id="dashboard-sort"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value as 'created_at' | 'clicks');
              setPage(1);
            }}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          >
            <option value="created_at">Newest first</option>
            <option value="clicks">Most clicks</option>
          </select>
        </div>
      </div>

      {/* Content Area */}
      {linksQuery.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-20 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : linksQuery.isError ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
          <p className="text-sm font-medium text-rose-800">
            {linksQuery.error instanceof ApiError
              ? linksQuery.error.message
              : 'Failed to load your links.'}
          </p>
          <button
            type="button"
            onClick={() => void linksQuery.refetch()}
            className="mt-3 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
          >
            Try again
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <Link2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold text-slate-900">
            {debouncedSearch ? 'No matching links found' : 'No short links yet'}
          </h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-600">
            {debouncedSearch
              ? 'Try a different keyword or clear your search filter.'
              : 'Create your first short link to start sharing and tracking clicks.'}
          </p>
          {!debouncedSearch && (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create first link</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Link</th>
                  <th className="px-4 py-3.5">Short URL</th>
                  <th className="px-4 py-3.5">Clicks</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Created</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((link) => (
                  <tr key={link.id} className="hover:bg-slate-50/70">
                    <td className="max-w-xs px-5 py-4">
                      <p className="truncate font-semibold text-slate-900">
                        {link.title || link.shortCode}
                      </p>
                      <p className="truncate text-xs text-slate-500" title={link.originalUrl}>
                        {link.originalUrl}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <a
                          href={link.shortUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-sm font-medium text-indigo-600 hover:underline"
                        >
                          <span>/{link.shortCode}</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                        <CopyButton text={link.shortUrl} compact />
                      </div>
                    </td>
                    <td className="px-4 py-4 font-mono font-semibold tabular-nums text-slate-900">
                      {link.clicksCount}
                    </td>
                    <td className="px-4 py-4">
                      <button
                        type="button"
                        onClick={() =>
                          toggleActiveMutation.mutate({ id: link.id, isActive: !link.isActive })
                        }
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition ${
                          link.isActive
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {link.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-500">
                      {formatShortDate(link.createdAt)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`/dashboard/links/${link.id}`}
                          aria-label={`View analytics for ${link.shortCode}`}
                          className="rounded-lg p-2 text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-700"
                        >
                          <BarChart3 className="h-4 w-4" aria-hidden="true" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => openEditModal(link)}
                          aria-label={`Edit ${link.shortCode}`}
                          className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingLink(link)}
                          aria-label={`Delete ${link.shortCode}`}
                          className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {items.map((link) => (
              <div
                key={link.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">
                      {link.title || link.shortCode}
                    </p>
                    <a
                      href={link.shortUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-0.5 inline-flex items-center gap-1 font-mono text-sm font-medium text-indigo-600"
                    >
                      <span>/{link.shortCode}</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      toggleActiveMutation.mutate({ id: link.id, isActive: !link.isActive })
                    }
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      link.isActive
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {link.isActive ? 'Active' : 'Inactive'}
                  </button>
                </div>

                <p className="mt-1.5 truncate text-xs text-slate-500">{link.originalUrl}</p>

                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <span>
                    <strong className="font-mono tabular-nums text-slate-900">
                      {link.clicksCount}
                    </strong>{' '}
                    clicks &middot; {formatShortDate(link.createdAt)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <CopyButton text={link.shortUrl} compact />
                    <Link
                      to={`/dashboard/links/${link.id}`}
                      aria-label={`Analytics for ${link.shortCode}`}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600"
                    >
                      <BarChart3 className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => openEditModal(link)}
                      aria-label={`Edit ${link.shortCode}`}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingLink(link)}
                      aria-label={`Delete ${link.shortCode}`}
                      className="rounded-lg border border-slate-200 p-1.5 text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 text-sm">
              <p className="text-xs text-slate-500">
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Create Link Modal */}
      <Modal open={createOpen} title="Create Short Link" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div>
            <label htmlFor="create-url" className="mb-1 block text-sm font-medium text-slate-700">
              Destination URL *
            </label>
            <input
              id="create-url"
              type="url"
              required
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              placeholder="https://example.com/page"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="create-title" className="mb-1 block text-sm font-medium text-slate-700">
              Title (optional)
            </label>
            <input
              id="create-title"
              type="text"
              maxLength={120}
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Campaign landing page"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="create-alias" className="mb-1 block text-sm font-medium text-slate-700">
              Custom alias (optional, 3–32 chars)
            </label>
            <input
              id="create-alias"
              type="text"
              pattern="[A-Za-z0-9_-]{3,32}"
              value={newAlias}
              onChange={(e) => setNewAlias(e.target.value)}
              placeholder="promo-2026"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
          </div>

          {createError && (
            <p
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
            >
              {createError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {createMutation.isPending ? 'Creating...' : 'Create Link'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Link Modal */}
      <Modal
        open={Boolean(editingLink)}
        title={`Edit /${editingLink?.shortCode ?? ''}`}
        onClose={() => setEditingLink(null)}
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div>
            <label htmlFor="edit-title" className="mb-1 block text-sm font-medium text-slate-700">
              Title
            </label>
            <input
              id="edit-title"
              type="text"
              maxLength={120}
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="edit-url" className="mb-1 block text-sm font-medium text-slate-700">
              Destination URL *
            </label>
            <input
              id="edit-url"
              type="url"
              required
              value={editUrl}
              onChange={(e) => setEditUrl(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
          </div>
          <label className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={editActive}
              onChange={(e) => setEditActive(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>Link is active (uncheck to respond with 410 Gone)</span>
          </label>

          {editError && (
            <p
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
            >
              {editError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditingLink(null)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={updateMutation.isPending}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deletingLink)}
        title="Delete short link?"
        onClose={() => setDeletingLink(null)}
      >
        <p className="text-sm text-slate-600">
          Are you sure you want to delete{' '}
          <strong className="text-slate-900">/{deletingLink?.shortCode}</strong>? All associated
          click analytics will be permanently removed.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setDeletingLink(null)}
            className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleteMutation.isPending}
            onClick={() => {
              if (deletingLink) deleteMutation.mutate(deletingLink.id);
            }}
            className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
          >
            {deleteMutation.isPending ? 'Deleting...' : 'Delete permanently'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
