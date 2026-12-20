import { and, count, desc, eq, ilike, or } from 'drizzle-orm';
import { db } from '../../config/db.js';
import { links, type Link, type NewLink } from '../../db/schema.js';
import { escapeLikePattern } from '../../lib/escapeLike.js';

export interface ListLinksParams {
  userId: number;
  page: number;
  limit: number;
  q?: string;
  sort: 'created_at' | 'clicks';
}

export interface ListLinksResult {
  items: Link[];
  total: number;
}

export interface UpdateLinkRecord {
  title?: string | null;
  originalUrl?: string;
  isActive?: boolean;
}

export const linksRepository = {
  async findByShortCode(shortCode: string): Promise<Link | undefined> {
    const [link] = await db.select().from(links).where(eq(links.shortCode, shortCode)).limit(1);
    return link;
  },

  async findByIdAndUserId(id: number, userId: number): Promise<Link | undefined> {
    const [link] = await db
      .select()
      .from(links)
      .where(and(eq(links.id, id), eq(links.userId, userId)))
      .limit(1);
    return link;
  },

  async create(data: NewLink): Promise<Link> {
    const [created] = await db.insert(links).values(data).returning();
    if (!created) {
      throw new Error('Failed to create link');
    }
    return created;
  },

  async listByUser(params: ListLinksParams): Promise<ListLinksResult> {
    const { userId, page, limit, q, sort } = params;
    const offset = (page - 1) * limit;

    const conditions = [eq(links.userId, userId)];
    if (q) {
      const pattern = `%${escapeLikePattern(q)}%`;
      const searchCond = or(
        ilike(links.title, pattern),
        ilike(links.originalUrl, pattern),
        ilike(links.shortCode, pattern),
      );
      if (searchCond) {
        conditions.push(searchCond);
      }
    }

    const whereClause = and(...conditions);
    const orderBy =
      sort === 'clicks'
        ? [desc(links.clicksCount), desc(links.createdAt)]
        : [desc(links.createdAt), desc(links.id)];

    const [items, totalRows] = await Promise.all([
      db.select().from(links).where(whereClause).orderBy(...orderBy).limit(limit).offset(offset),
      db.select({ total: count() }).from(links).where(whereClause),
    ]);

    return {
      items,
      total: Number(totalRows[0]?.total ?? 0),
    };
  },

  async updateByIdAndUserId(
    id: number,
    userId: number,
    updates: UpdateLinkRecord,
  ): Promise<Link | undefined> {
    const [updated] = await db
      .update(links)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(and(eq(links.id, id), eq(links.userId, userId)))
      .returning();

    return updated;
  },

  async deleteByIdAndUserId(id: number, userId: number): Promise<boolean> {
    const deleted = await db
      .delete(links)
      .where(and(eq(links.id, id), eq(links.userId, userId)))
      .returning({ id: links.id });

    return deleted.length > 0;
  },
};
