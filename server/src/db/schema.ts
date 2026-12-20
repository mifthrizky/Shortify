import { desc } from 'drizzle-orm';
import {
  bigserial,
  boolean,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

export const links = pgTable(
  'links',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
    shortCode: varchar('short_code', { length: 32 }).notNull().unique(),
    originalUrl: text('original_url').notNull(),
    title: text('title'),
    isActive: boolean('is_active').default(true).notNull(),
    clicksCount: integer('clicks_count').default(0).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('links_user_id_created_at_idx').on(table.userId, desc(table.createdAt))],
);

export const clickEvents = pgTable(
  'click_events',
  {
    id: bigserial('id', { mode: 'number' }).primaryKey(),
    linkId: integer('link_id')
      .notNull()
      .references(() => links.id, { onDelete: 'cascade' }),
    referrer: text('referrer'),
    referrerHost: text('referrer_host'),
    userAgent: text('user_agent'),
    ipHash: text('ip_hash'),
    clickedAt: timestamp('clicked_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index('click_events_link_id_clicked_at_idx').on(table.linkId, desc(table.clickedAt)),
    index('click_events_link_id_referrer_host_idx').on(table.linkId, table.referrerHost),
  ],
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Link = typeof links.$inferSelect;
export type NewLink = typeof links.$inferInsert;
export type ClickEvent = typeof clickEvents.$inferSelect;
export type NewClickEvent = typeof clickEvents.$inferInsert;
