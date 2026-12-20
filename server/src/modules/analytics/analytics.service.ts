import { AppError } from '../../lib/errors.js';
import { linksRepository } from '../links/links.repository.js';
import { toLinkDto, type LinkDto } from '../links/links.service.js';
import {
  analyticsRepository,
  type DailyClickRow,
  type ReferrerRow,
} from './analytics.repository.js';

export interface LinkAnalyticsDto {
  link: LinkDto;
  days: number;
  totalClicks: number;
  periodClicks: number;
  uniqueVisitors: number;
  dailyClicks: DailyClickRow[];
  topReferrers: ReferrerRow[];
  recentClicks: Array<{
    id: number;
    clickedAt: string;
    referrer: string | null;
    referrerHost: string | null;
    userAgent: string | null;
  }>;
}

function formatUtcDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function buildZeroFilledDailySeries(
  days: number,
  rawCounts: DailyClickRow[],
  now: Date = new Date(),
): { sinceUtc: Date; series: DailyClickRow[] } {
  const todayUtc = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0),
  );
  const sinceUtc = new Date(todayUtc.getTime() - (days - 1) * 24 * 60 * 60 * 1000);

  const countMap = new Map<string, number>();
  for (const row of rawCounts) {
    countMap.set(row.date, row.clicks);
  }

  const series: DailyClickRow[] = [];
  for (let offset = 0; offset < days; offset++) {
    const dayDate = new Date(sinceUtc.getTime() + offset * 24 * 60 * 60 * 1000);
    const key = formatUtcDate(dayDate);
    series.push({
      date: key,
      clicks: countMap.get(key) ?? 0,
    });
  }

  return { sinceUtc, series };
}

export const analyticsService = {
  async getLinkAnalytics(linkId: number, userId: number, days: number): Promise<LinkAnalyticsDto> {
    const link = await linksRepository.findByIdAndUserId(linkId, userId);
    if (!link) {
      throw new AppError(404, 'NOT_FOUND', 'Link not found');
    }

    const now = new Date();
    const todayUtc = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0),
    );
    const sinceUtc = new Date(todayUtc.getTime() - (days - 1) * 24 * 60 * 60 * 1000);

    const [rawDaily, summary, topReferrers, recentRows] = await Promise.all([
      analyticsRepository.getDailyClicks(link.id, sinceUtc),
      analyticsRepository.getPeriodSummary(link.id, sinceUtc),
      analyticsRepository.getTopReferrers(link.id, sinceUtc, 10),
      analyticsRepository.getRecentClicks(link.id, 20),
    ]);

    const { series } = buildZeroFilledDailySeries(days, rawDaily, now);

    return {
      link: toLinkDto(link),
      days,
      totalClicks: link.clicksCount,
      periodClicks: summary.periodClicks,
      uniqueVisitors: summary.uniqueVisitors,
      dailyClicks: series,
      topReferrers,
      recentClicks: recentRows.map((row) => ({
        id: row.id,
        clickedAt: row.clickedAt.toISOString(),
        referrer: row.referrer,
        referrerHost: row.referrerHost,
        userAgent: row.userAgent,
      })),
    };
  },
};
