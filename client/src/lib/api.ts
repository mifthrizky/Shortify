import type {
  ApiErrorBody,
  AuthResponse,
  LinkAnalytics,
  LinkItem,
  PaginatedLinksResponse,
  User,
} from './types';

const TOKEN_STORAGE_KEY = 'shortify_token';

export const AUTH_EXPIRED_EVENT = 'shortify:auth-expired';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: Array<{ field?: string; message: string }>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Array<{ field?: string; message: string }>,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string): void {
  try {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // ignore storage errors in restricted environments
  }
}

export function clearStoredToken(): void {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  auth?: boolean;
}

async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true } = options;
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const token = auth ? getStoredToken() : null;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const contentType = res.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');
  const payload = isJson ? await res.json() : null;

  if (!res.ok) {
    if (res.status === 401 && token && !path.startsWith('/api/auth/login')) {
      clearStoredToken();
      window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
    }

    const errBody = payload as ApiErrorBody | null;
    throw new ApiError(
      res.status,
      errBody?.error?.code ?? 'REQUEST_FAILED',
      errBody?.error?.message ?? `Request failed with status ${res.status}`,
      errBody?.error?.details,
    );
  }

  return payload as T;
}

export const api = {
  auth: {
    async register(input: { name: string; email: string; password: string }): Promise<AuthResponse> {
      const res = await apiRequest<{ data: AuthResponse }>('/api/auth/register', {
        method: 'POST',
        body: input,
        auth: false,
      });
      return res.data;
    },

    async login(input: { email: string; password: string }): Promise<AuthResponse> {
      const res = await apiRequest<{ data: AuthResponse }>('/api/auth/login', {
        method: 'POST',
        body: input,
        auth: false,
      });
      return res.data;
    },

    async me(): Promise<User> {
      const res = await apiRequest<{ data: { user: User } }>('/api/auth/me');
      return res.data.user;
    },
  },

  links: {
    async create(input: {
      originalUrl: string;
      alias?: string;
      title?: string;
    }): Promise<LinkItem> {
      const res = await apiRequest<{ data: LinkItem }>('/api/links', {
        method: 'POST',
        body: input,
      });
      return res.data;
    },

    async list(params: {
      page?: number;
      limit?: number;
      q?: string;
      sort?: 'created_at' | 'clicks';
    }): Promise<PaginatedLinksResponse> {
      const qs = new URLSearchParams();
      if (params.page) qs.set('page', String(params.page));
      if (params.limit) qs.set('limit', String(params.limit));
      if (params.q && params.q.trim()) qs.set('q', params.q.trim());
      if (params.sort) qs.set('sort', params.sort);
      const query = qs.toString();
      return apiRequest<PaginatedLinksResponse>(`/api/links${query ? `?${query}` : ''}`);
    },

    async update(
      id: number,
      input: { title?: string | null; originalUrl?: string; isActive?: boolean },
    ): Promise<LinkItem> {
      const res = await apiRequest<{ data: LinkItem }>(`/api/links/${id}`, {
        method: 'PATCH',
        body: input,
      });
      return res.data;
    },

    async remove(id: number): Promise<void> {
      await apiRequest<void>(`/api/links/${id}`, {
        method: 'DELETE',
      });
    },

    async analytics(id: number, days: number): Promise<LinkAnalytics> {
      const res = await apiRequest<{ data: LinkAnalytics }>(
        `/api/links/${id}/analytics?days=${days}`,
      );
      return res.data;
    },
  },
};
