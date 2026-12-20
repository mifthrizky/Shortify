import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { closeDb, db } from '../config/db.js';
import { clickEvents, links, users } from './schema.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const DEMO_REFERRERS = [
  { referrer: 'https://github.com/shortify', referrerHost: 'github.com' },
  { referrer: 'https://www.linkedin.com/', referrerHost: 'linkedin.com' },
  { referrer: 'https://x.com/shortify', referrerHost: 'x.com' },
  { referrer: 'https://mail.example.com/', referrerHost: 'mail.example.com' },
  { referrer: null, referrerHost: null },
] as const;
const DEMO_REFERRER_ORDER = [0, 1, 2, 0, 1, 3, 0, 2, 4] as const;
const DEMO_USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)',
] as const;

const DEMO_LINK_FIXTURES = [
  {
    shortCode: 'product-launch',
    originalUrl: 'https://example.com/product-launch',
    title: 'Product Launch Campaign',
    isActive: true,
    clicksPerDay: [5, 7, 8, 6, 12, 17, 17],
  },
  {
    shortCode: 'creator-kit',
    originalUrl: 'https://example.com/creator-kit',
    title: 'Creator Starter Kit',
    isActive: true,
    clicksPerDay: [1, 2, 3, 3, 5, 7, 7],
  },
  {
    shortCode: 'product-tour',
    originalUrl: 'https://example.com/product-tour',
    title: 'Product Walkthrough',
    isActive: true,
    clicksPerDay: [1, 2, 2, 3, 4, 3, 4],
  },
  {
    shortCode: 'release-notes',
    originalUrl: 'https://example.com/release-notes',
    title: 'April Release Notes',
    isActive: false,
    clicksPerDay: [0, 1, 2, 1, 2, 2, 3],
  },
] as const;

function buildDemoClickEvents(linkId: number, clicksPerDay: readonly number[]) {
  const now = Date.now();
  let sequence = 0;

  return clicksPerDay.flatMap((dailyClicks, dayIndex) =>
    Array.from({ length: dailyClicks }, (_, clickIndex) => {
      const referrerIndex = DEMO_REFERRER_ORDER[sequence % DEMO_REFERRER_ORDER.length] ?? 0;
      const referrer = DEMO_REFERRERS[referrerIndex];
      const userAgent = DEMO_USER_AGENTS[sequence % DEMO_USER_AGENTS.length];
      const daysAgo = clicksPerDay.length - dayIndex - 1;
      const clickedAt = new Date(now - daysAgo * DAY_MS - (dailyClicks - clickIndex) * 60_000);
      const event = {
        linkId,
        referrer: referrer.referrer,
        referrerHost: referrer.referrerHost,
        userAgent,
        ipHash: `demo-visitor-${(sequence % 32) + 1}`,
        clickedAt,
      };
      sequence += 1;
      return event;
    }),
  );
}

async function seed(): Promise<void> {
  const demoEmail = 'demo@shortify.local';
  let [demoUser] = await db.select().from(users).where(eq(users.email, demoEmail));

  if (!demoUser) {
    const passwordHash = await bcrypt.hash('password123', 10);
    [demoUser] = await db
      .insert(users)
      .values({
        name: 'Demo User',
        email: demoEmail,
        passwordHash,
      })
      .returning();
  }

  if (!demoUser) {
    throw new Error('Failed to create demo user');
  }

  const existingLink = await db.select().from(links).where(eq(links.shortCode, 'demo-docs'));
  if (existingLink.length === 0) {
    const [createdLink] = await db
      .insert(links)
      .values({
        userId: demoUser.id,
        shortCode: 'demo-docs',
        originalUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Status/302',
        title: 'MDN HTTP 302 Documentation',
        isActive: true,
        clicksCount: 3,
      })
      .returning();

    if (createdLink) {
      const now = Date.now();
      await db.insert(clickEvents).values([
        {
          linkId: createdLink.id,
          referrer: 'https://github.com/shortify',
          referrerHost: 'github.com',
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
          ipHash: 'demo-hash-1',
          clickedAt: new Date(now - 2 * 24 * 60 * 60 * 1000),
        },
        {
          linkId: createdLink.id,
          referrer: 'https://x.com/shortify',
          referrerHost: 'x.com',
          userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)',
          ipHash: 'demo-hash-2',
          clickedAt: new Date(now - 1 * 24 * 60 * 60 * 1000),
        },
        {
          linkId: createdLink.id,
          referrer: null,
          referrerHost: null,
          userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)',
          ipHash: 'demo-hash-1',
          clickedAt: new Date(now - 2 * 60 * 60 * 1000),
        },
      ]);
    }
  }

  for (const fixture of DEMO_LINK_FIXTURES) {
    const existing = await db.select().from(links).where(eq(links.shortCode, fixture.shortCode));
    if (existing.length > 0) continue;

    const clicksCount = fixture.clicksPerDay.reduce<number>((total, count) => total + count, 0);
    const [createdLink] = await db
      .insert(links)
      .values({
        userId: demoUser.id,
        shortCode: fixture.shortCode,
        originalUrl: fixture.originalUrl,
        title: fixture.title,
        isActive: fixture.isActive,
        clicksCount,
      })
      .returning();

    if (createdLink) {
      await db
        .insert(clickEvents)
        .values(buildDemoClickEvents(createdLink.id, fixture.clicksPerDay));
    }
  }

  console.log('Seed complete. Demo account: demo@shortify.local / password123');
}

seed()
  .then(() => closeDb())
  .then(() => process.exit(0))
  .catch(async (err) => {
    console.error('Seed failed:', err);
    await closeDb();
    process.exit(1);
  });
