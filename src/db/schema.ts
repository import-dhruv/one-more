import { relations } from 'drizzle-orm';
import { bigint, integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const players = pgTable('players', {
  id: text('id').primaryKey(),
  secretHash: text('secret_hash').notNull(),
  userId: integer('user_id').references(() => users.id),
  nickname: text('nickname').notNull().default('Anonymous'),
  clicks: bigint('clicks', { mode: 'number' }).notNull().default(0),
  highestMilestone: text('highest_milestone').notNull().default('None'),
  startedAt: timestamp('started_at').defaultNow().notNull(),
  completedAt: timestamp('completed_at'),
  completionRank: integer('completion_rank'),
  lastSyncedAt: timestamp('last_synced_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const clickBatches = pgTable('click_batches', {
  id: serial('id').primaryKey(),
  playerId: text('player_id')
    .references(() => players.id, { onDelete: 'cascade' })
    .notNull(),
  batchId: text('batch_id').notNull().unique(),
  requestedDelta: integer('requested_delta').notNull(),
  acceptedDelta: integer('accepted_delta').notNull(),
  durationMs: integer('duration_ms').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  players: many(players),
}));

export const playersRelations = relations(players, ({ one, many }) => ({
  user: one(users, {
    fields: [players.userId],
    references: [users.id],
  }),
  batches: many(clickBatches),
}));

export const clickBatchesRelations = relations(clickBatches, ({ one }) => ({
  player: one(players, {
    fields: [clickBatches.playerId],
    references: [players.id],
  }),
}));
