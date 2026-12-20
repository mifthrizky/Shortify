import { and, desc, eq, gte, sql } from 'drizzle-orm';
import { db } from '../../config/db.js';
import { clickEvents } from '../../db/schema.js';

export interface DailyClickRow {
  date: string;
  clicks: number;
}

export interface ReferrerRow {
  referrer: string;
  clicks: number;
}

export interface RecentClickRow {
  id: number;
  clickedAt: Date;
  referrer: string | null;
  referrerHost: string | null;
  userAgent: string | null;
}

export interface PeriodSummaryRow {
  periodClicks: number;
  uniqueVisitors: number;
}

export const analyticsRepository = {
  async getDailyClicks(linkId: number, sinceUtc: Date): Promise<DailyClickRow[]> {
    const dayExpr = sql<string>`to_char(${clickEvents.clickedAt} AT TIME ZONE 'UTC', 'YYYY-MM-DD')`;
    const rows = await db
      .select({
        date: dayExpr,
        clicks: sql<number>`count(*)::int`,
      })
      .from(clickEvents)
      .where(and(eq(clickEvents.linkId, linkId), gte(clickEvents.clickedAt, sinceUtc)))
      .groupBy(dayExpr)
      .orderBy(dayExpr);

    return rows.map((row) => ({
      date: row.date,
      clicks: Number(row.clicks),
    }));
  },

  async getPeriodSummary(linkId: number, sinceUtc: Date): Promise<PeriodSummaryRow> {
    const [row] = await db
      .select({
        periodClicks: sql<number>`count(*)::int`,
        uniqueVisitors: sql<number>`count(distinct ${clickEvents.ipHash})::int`,
      })
      .from(clickEvents)
      .where(and(eq(clickEvents.linkId, linkId), gte(clickEvents.clickedAt, sinceUtc)));

    return {
      periodClicks: Number(row?.periodClicks ?? 0),
      uniqueVisitors: Number(row?.uniqueVisitors ?? 0),
    };
  },

  async getTopReferrers(linkId: number, sinceUtc: Date, limit = 10): Promise<ReferrerRow[]> {
    const referrerLabel = sql<string>`coalesce(${clickEvents.referrerHost}, 'Direct / Unknown')`;
    const rows = await db
      .select({
        referrer: referrerLabel,
        clicks: sql<number>`count(*)::int`,
      })
      .from(clickEvents)
      .where(and(eq(clickEvents.linkId, linkId), gte(clickEvents.clickedAt, sinceUtc)))
      .groupBy(referrerLabel)
      .orderBy(desc(sql`count(*)`), referrerLabel)
      .limit(limit);

    return rows.map((row) => ({
      referrer: row.referrer,
      clicks: Number(row.clicks),
    }));
  },

  async getRecentClicks(linkId: number, limit = 20): Promise<RecentClickRow[]> {
    return db
      .select({
        id: clickEvents.id,
        clickedAt: clickEvents.clickedAt,
        referrer: clickEvents.referrer,
        referrerHost: clickEvents.referrerHost,
        userAgent: clickEvents.userAgent,
      })
      .from(clickEvents)
      .where(eq(clickEvents.linkId, linkId))
      .orderBy(desc(clickEvents.clickedAt), desc(clickEvents.id))
      .limit(limit);
  },
};
