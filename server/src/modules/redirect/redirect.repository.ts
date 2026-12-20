import { eq, sql } from 'drizzle-orm';
import { db } from '../../config/db.js';
import { clickEvents, links, type Link } from '../../db/schema.js';

export interface ClickEventPayload {
  referrer: string | null;
  referrerHost: string | null;
  userAgent: string | null;
  ipHash: string | null;
}

export const redirectRepository = {
  async findByShortCode(shortCode: string): Promise<Link | undefined> {
    const [link] = await db.select().from(links).where(eq(links.shortCode, shortCode)).limit(1);
    return link;
  },

  async recordClickAtomic(linkId: number, payload: ClickEventPayload): Promise<void> {
    await db.transaction(async (tx) => {
      await tx.insert(clickEvents).values({
        linkId,
        referrer: payload.referrer,
        referrerHost: payload.referrerHost,
        userAgent: payload.userAgent,
        ipHash: payload.ipHash,
      });

      await tx
        .update(links)
        .set({
          clicksCount: sql`${links.clicksCount} + 1`,
        })
        .where(eq(links.id, linkId));
    });
  },
};
