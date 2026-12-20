export interface User {
  id: number;
  name: string;
  email: string;
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface LinkItem {
  id: number;
  userId: number | null;
  shortCode: string;
  shortUrl: string;
  originalUrl: string;
  title: string | null;
  isActive: boolean;
  clicksCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedLinksResponse {
  data: LinkItem[];
  pagination: PaginationMeta;
}

export interface DailyClick {
  date: string;
  clicks: number;
}

export interface TopReferrer {
  referrer: string;
  clicks: number;
}

export interface RecentClick {
  id: number;
  clickedAt: string;
  referrer: string | null;
  referrerHost: string | null;
  userAgent: string | null;
}

export interface LinkAnalytics {
  link: LinkItem;
  days: number;
  totalClicks: number;
  periodClicks: number;
  uniqueVisitors: number;
  dailyClicks: DailyClick[];
  topReferrers: TopReferrer[];
  recentClicks: RecentClick[];
}

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[];
  };
}
