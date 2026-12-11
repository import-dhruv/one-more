import crypto from 'node:crypto';
import { and, asc, desc, eq, gt, isNotNull, lt, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { clickBatches, players, users } from './schema.ts';
import { getHighestMilestone, TARGET_CLICKS } from '../shared/game.ts';

export interface PublicPlayer {
  id: string;
  nickname: string;
  clicks: number;
  highestMilestone: string;
  startedAt: string;
  completedAt: string | null;
  completionRank: number | null;
  isVerified: boolean;
  rank: number;
}

export interface LeaderboardEntry {
  rank: number;
  nickname: string;
  clicks: number;
  highestMilestone: string;
  completedAt: string | null;
  completionRank: number | null;
  isVerified: boolean;
  isCurrentPlayer: boolean;
}

export interface ClickBatchResult {
  player: PublicPlayer;
  acceptedDelta: number;
  rejectedDelta: number;
  duplicate: boolean;
  flagged: boolean;
}

const MAX_BATCH_SIZE = 150;
const MAX_SUSTAINED_CPS = 22;
const BURST_ALLOWANCE = 25;
const MIN_HUMAN_INTERVAL_MS = 22;

export function hashSecret(secret: string): string {
  return crypto.createHash('sha256').update(secret).digest('hex');
}

export function verifySecretHash(secret: string, expectedHash: string): boolean {
  const actual = Buffer.from(hashSecret(secret), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

export function sanitizeNickname(raw: string): string {
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24);
  return cleaned.length > 0 ? cleaned : 'Anonymous';
}

function toPublicPlayer(
  row: typeof players.$inferSelect,
  rank: number,
): PublicPlayer {
  return {
    id: row.id,
    nickname: row.nickname,
    clicks: Number(row.clicks),
    highestMilestone: row.highestMilestone,
    startedAt: row.startedAt.toISOString(),
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
    completionRank: row.completionRank ?? null,
    isVerified: row.userId !== null,
    rank,
  };
}

export async function getPlayerRank(playerId: string, clicks: number, updatedAt: Date): Promise<number> {
  try {
    const result = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(players)
      .where(
        or(
          gt(players.clicks, clicks),
          and(eq(players.clicks, clicks), lt(players.updatedAt, updatedAt)),
        ),
      );
    return (result[0]?.count ?? 0) + 1;
  } catch (error) {
    console.error('Failed to compute player rank:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function createAnonymousPlayer(): Promise<{
  player: PublicPlayer;
  secret: string;
}> {
  try {
    const id = crypto.randomUUID();
    const secret = crypto.randomBytes(32).toString('hex');
    const secretHash = hashSecret(secret);
    const shortTag = id.slice(0, 4).toUpperCase();
    const nickname = `Player ${shortTag}`;

    const [created] = await db
      .insert(players)
      .values({
        id,
        secretHash,
        nickname,
        clicks: 0,
        highestMilestone: 'None',
      })
      .returning();

    const rank = await getPlayerRank(created.id, Number(created.clicks), created.updatedAt);
    return {
      player: toPublicPlayer(created, rank),
      secret,
    };
  } catch (error) {
    console.error('Failed to create anonymous player:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getVerifiedPlayer(
  playerId: string,
  secret: string,
): Promise<PublicPlayer | null> {
  try {
    const [row] = await db
      .select()
      .from(players)
      .where(eq(players.id, playerId))
      .limit(1);

    if (!row) return null;
    if (!verifySecretHash(secret, row.secretHash)) return null;

    const rank = await getPlayerRank(row.id, Number(row.clicks), row.updatedAt);
    return toPublicPlayer(row, rank);
  } catch (error) {
    console.error('Failed to fetch verified player:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getOrCreateUser(uid: string, email: string, displayName?: string) {
  try {
    const [user] = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: displayName ?? null,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          displayName: displayName ?? null,
        },
      })
      .returning();
    return user;
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getPlayerByFirebaseUid(uid: string): Promise<PublicPlayer | null> {
  try {
    const rows = await db
      .select({ player: players })
      .from(players)
      .innerJoin(users, eq(players.userId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(players.clicks))
      .limit(1);

    const row = rows[0]?.player;
    if (!row) return null;

    const rank = await getPlayerRank(row.id, Number(row.clicks), row.updatedAt);
    return toPublicPlayer(row, rank);
  } catch (error) {
    console.error('Failed to get player for Firebase UID:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function syncFirebaseUserWithPlayer(
  uid: string,
  email: string,
  displayName: string | undefined,
  currentAnon?: { playerId: string; secret: string } | null,
): Promise<{ player: PublicPlayer; secret: string }> {
  try {
    const user = await getOrCreateUser(uid, email, displayName);

    const [existingLinked] = await db
      .select()
      .from(players)
      .where(eq(players.userId, user.id))
      .orderBy(desc(players.clicks))
      .limit(1);

    let anonRow: typeof players.$inferSelect | null = null;
    if (currentAnon) {
      const [candidate] = await db
        .select()
        .from(players)
        .where(eq(players.id, currentAnon.playerId))
        .limit(1);
      if (candidate && verifySecretHash(currentAnon.secret, candidate.secretHash)) {
        anonRow = candidate;
      }
    }

    const newSecret = crypto.randomBytes(32).toString('hex');
    const newSecretHash = hashSecret(newSecret);
    const defaultNick = displayName
      ? sanitizeNickname(displayName.split(' ')[0] ?? displayName)
      : sanitizeNickname(email.split('@')[0] ?? 'Player');

    if (existingLinked) {
      // Keep the higher server-verified count if anonymous session has unlinked server-verified progress
      const shouldPromoteAnon =
        anonRow &&
        anonRow.userId === null &&
        Number(anonRow.clicks) > Number(existingLinked.clicks);

      const finalClicks = shouldPromoteAnon
        ? Math.min(TARGET_CLICKS, Number(anonRow!.clicks))
        : Number(existingLinked.clicks);

      const finalMilestone = getHighestMilestone(finalClicks);

      const [updated] = await db
        .update(players)
        .set({
          clicks: finalClicks,
          highestMilestone: finalMilestone,
          secretHash: newSecretHash,
          updatedAt: new Date(),
        })
        .where(eq(players.id, existingLinked.id))
        .returning();

      const rank = await getPlayerRank(updated.id, Number(updated.clicks), updated.updatedAt);
      return { player: toPublicPlayer(updated, rank), secret: newSecret };
    }

    if (anonRow && anonRow.userId === null) {
      const nextNickname =
        anonRow.nickname.startsWith('Player ') || anonRow.nickname === 'Anonymous'
          ? defaultNick
          : anonRow.nickname;

      const [linked] = await db
        .update(players)
        .set({
          userId: user.id,
          nickname: nextNickname,
          secretHash: newSecretHash,
          updatedAt: new Date(),
        })
        .where(eq(players.id, anonRow.id))
        .returning();

      const rank = await getPlayerRank(linked.id, Number(linked.clicks), linked.updatedAt);
      return { player: toPublicPlayer(linked, rank), secret: newSecret };
    }

    const [created] = await db
      .insert(players)
      .values({
        id: crypto.randomUUID(),
        secretHash: newSecretHash,
        userId: user.id,
        nickname: defaultNick,
        clicks: 0,
        highestMilestone: 'None',
      })
      .returning();

    const rank = await getPlayerRank(created.id, Number(created.clicks), created.updatedAt);
    return { player: toPublicPlayer(created, rank), secret: newSecret };
  } catch (error) {
    console.error('Failed to sync Firebase user with player:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

function analyzeClickCadence(intervals: number[]): { validCount: number; flagged: boolean } {
  if (intervals.length === 0) return { validCount: 0, flagged: false };

  // First click in batch has interval 0; subsequent clicks measure ms since prior click
  const nonInitial = intervals.slice(1).filter((ms) => Number.isFinite(ms) && ms >= 0);

  // Detect robotic autoclicker: >= 16 clicks with hyper-fast & unnaturally uniform cadence
  if (nonInitial.length >= 15) {
    const mean = nonInitial.reduce((acc, v) => acc + v, 0) / nonInitial.length;
    const variance =
      nonInitial.reduce((acc, v) => acc + (v - mean) * (v - mean), 0) / nonInitial.length;
    const stdDev = Math.sqrt(variance);
    if (mean < 55 && stdDev < 1.5) {
      return { validCount: 0, flagged: true };
    }
  }

  let validCount = 1; // First click in batch is valid
  for (const ms of nonInitial) {
    if (ms >= MIN_HUMAN_INTERVAL_MS) {
      validCount += 1;
    }
  }

  return { validCount, flagged: false };
}

export async function submitVerifiedClickBatch(
  playerId: string,
  batchId: string,
  intervals: number[],
): Promise<ClickBatchResult> {
  try {
    const clampedIntervals = intervals.slice(0, MAX_BATCH_SIZE);
    const requestedDelta = clampedIntervals.length;
    const durationMs = Math.min(
      3_600_000,
      Math.max(
        0,
        Math.round(clampedIntervals.slice(1).reduce((sum, v) => sum + Math.max(0, v), 0)),
      ),
    );

    const txResult = await db.transaction(async (tx) => {
      // Idempotency check: prevent replay or network-retry double counting
      const [existingBatch] = await tx
        .select()
        .from(clickBatches)
        .where(eq(clickBatches.batchId, batchId))
        .limit(1);

      const [playerRow] = await tx
        .select()
        .from(players)
        .where(eq(players.id, playerId))
        .limit(1);

      if (!playerRow) {
        return null;
      }

      if (existingBatch) {
        return {
          row: playerRow,
          acceptedDelta: 0,
          rejectedDelta: 0,
          duplicate: true,
          flagged: false,
        };
      }

      const currentClicks = Number(playerRow.clicks);
      if (currentClicks >= TARGET_CLICKS) {
        await tx.insert(clickBatches).values({
          playerId,
          batchId,
          requestedDelta,
          acceptedDelta: 0,
          durationMs,
        });
        return {
          row: playerRow,
          acceptedDelta: 0,
          rejectedDelta: requestedDelta,
          duplicate: false,
          flagged: false,
        };
      }

      const { validCount, flagged } = analyzeClickCadence(clampedIntervals);
      const now = new Date();
      const maxBankWindowMs = 120_000;
      const effectiveStartMs = Math.max(
        playerRow.lastSyncedAt.getTime(),
        now.getTime() - maxBankWindowMs,
      );
      const elapsedMs = Math.max(0, now.getTime() - effectiveStartMs);

      // Server-side wall-clock rate cap prevents forged client timestamps or burst exploits
      const maxAllowedByWallClock = Math.min(
        MAX_BATCH_SIZE,
        Math.floor((elapsedMs / 1000) * MAX_SUSTAINED_CPS) + BURST_ALLOWANCE,
      );

      const remainingToTarget = Math.max(0, TARGET_CLICKS - currentClicks);
      const acceptedDelta = flagged
        ? 0
        : Math.max(0, Math.min(validCount, maxAllowedByWallClock, remainingToTarget));
      const rejectedDelta = Math.max(0, requestedDelta - acceptedDelta);

      const consumedMs = Math.ceil((acceptedDelta / MAX_SUSTAINED_CPS) * 1000);
      const nextLastSyncedAt = new Date(
        Math.min(now.getTime(), effectiveStartMs + consumedMs),
      );

      const nextClicks = currentClicks + acceptedDelta;
      const nextMilestone = getHighestMilestone(nextClicks);

      let completedAt = playerRow.completedAt;
      let completionRank = playerRow.completionRank;

      if (nextClicks >= TARGET_CLICKS && !completedAt) {
        completedAt = now;
        const [completedCount] = await tx
          .select({ count: sql<number>`count(*)::int` })
          .from(players)
          .where(isNotNull(players.completedAt));
        completionRank = (completedCount?.count ?? 0) + 1;
      }

      const [updatedRow] = await tx
        .update(players)
        .set({
          clicks: nextClicks,
          highestMilestone: nextMilestone,
          completedAt,
          completionRank,
          lastSyncedAt: nextLastSyncedAt,
          updatedAt: acceptedDelta > 0 ? now : playerRow.updatedAt,
        })
        .where(eq(players.id, playerId))
        .returning();

      await tx.insert(clickBatches).values({
        playerId,
        batchId,
        requestedDelta,
        acceptedDelta,
        durationMs,
      });

      return {
        row: updatedRow,
        acceptedDelta,
        rejectedDelta,
        duplicate: false,
        flagged,
      };
    });

    if (!txResult) {
      throw new Error('Player session not found.');
    }

    const rank = await getPlayerRank(
      txResult.row.id,
      Number(txResult.row.clicks),
      txResult.row.updatedAt,
    );

    return {
      player: toPublicPlayer(txResult.row, rank),
      acceptedDelta: txResult.acceptedDelta,
      rejectedDelta: txResult.rejectedDelta,
      duplicate: txResult.duplicate,
      flagged: txResult.flagged,
    };
  } catch (error) {
    if (error instanceof Error && error.message === 'Player session not found.') {
      throw error;
    }
    console.error('Failed to submit verified click batch:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updatePlayerNickname(
  playerId: string,
  nickname: string,
): Promise<PublicPlayer> {
  try {
    const clean = sanitizeNickname(nickname);
    const [updated] = await db
      .update(players)
      .set({
        nickname: clean,
        updatedAt: new Date(),
      })
      .where(eq(players.id, playerId))
      .returning();

    if (!updated) {
      throw new Error('Player session not found.');
    }

    const rank = await getPlayerRank(updated.id, Number(updated.clicks), updated.updatedAt);
    return toPublicPlayer(updated, rank);
  } catch (error) {
    if (error instanceof Error && error.message === 'Player session not found.') {
      throw error;
    }
    console.error('Failed to update player nickname:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function resetPlayerProgress(playerId: string): Promise<PublicPlayer> {
  try {
    const now = new Date();
    const updated = await db.transaction(async (tx) => {
      await tx.delete(clickBatches).where(eq(clickBatches.playerId, playerId));
      const [row] = await tx
        .update(players)
        .set({
          clicks: 0,
          highestMilestone: 'None',
          startedAt: now,
          completedAt: null,
          completionRank: null,
          lastSyncedAt: now,
          updatedAt: now,
        })
        .where(eq(players.id, playerId))
        .returning();
      return row;
    });

    if (!updated) {
      throw new Error('Player session not found.');
    }

    const rank = await getPlayerRank(updated.id, Number(updated.clicks), updated.updatedAt);
    return toPublicPlayer(updated, rank);
  } catch (error) {
    if (error instanceof Error && error.message === 'Player session not found.') {
      throw error;
    }
    console.error('Failed to reset player progress:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getGlobalLeaderboard(
  currentPlayerId?: string | null,
  limit = 50,
): Promise<{
  entries: LeaderboardEntry[];
  totalPlayers: number;
  currentPlayer: PublicPlayer | null;
}> {
  try {
    const safeLimit = Math.min(100, Math.max(1, limit));

    const [rows, countResult] = await Promise.all([
      db
        .select()
        .from(players)
        .where(gt(players.clicks, 0))
        .orderBy(desc(players.clicks), asc(players.updatedAt))
        .limit(safeLimit),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(players)
        .where(gt(players.clicks, 0)),
    ]);

    const entries: LeaderboardEntry[] = rows.map((row, idx) => ({
      rank: idx + 1,
      nickname: row.nickname,
      clicks: Number(row.clicks),
      highestMilestone: row.highestMilestone,
      completedAt: row.completedAt ? row.completedAt.toISOString() : null,
      completionRank: row.completionRank ?? null,
      isVerified: row.userId !== null,
      isCurrentPlayer: Boolean(currentPlayerId && row.id === currentPlayerId),
    }));

    let currentPlayer: PublicPlayer | null = null;
    if (currentPlayerId) {
      const [me] = await db
        .select()
        .from(players)
        .where(eq(players.id, currentPlayerId))
        .limit(1);
      if (me) {
        const rank = await getPlayerRank(me.id, Number(me.clicks), me.updatedAt);
        currentPlayer = toPublicPlayer(me, rank);
      }
    }

    return {
      entries,
      totalPlayers: countResult[0]?.count ?? 0,
      currentPlayer,
    };
  } catch (error) {
    console.error('Failed to load leaderboard:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
