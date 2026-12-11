import { getFirebaseAuth } from './firebase.ts';

export interface PlayerState {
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

export interface LeaderboardResponse {
  entries: LeaderboardEntry[];
  totalPlayers: number;
  currentPlayer: PlayerState | null;
}

export interface ClickBatchResponse {
  player: PlayerState;
  acceptedDelta: number;
  rejectedDelta: number;
  duplicate: boolean;
  flagged: boolean;
}

// Held strictly in JS memory (never written to localStorage/sessionStorage)
let inMemorySessionFallback: string | null = null;

async function buildHeaders(includeJson = true): Promise<Headers> {
  const headers = new Headers();
  headers.set('X-Requested-With', 'ONE-MORE');
  if (includeJson) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemorySessionFallback) {
    headers.set('X-Player-Session', inMemorySessionFallback);
  }
  try {
    const auth = await getFirebaseAuth();
    if (auth) {
      await auth.authStateReady();
      if (auth.currentUser) {
        const idToken = await auth.currentUser.getIdToken();
        headers.set('Authorization', `Bearer ${idToken}`);
      }
    }
  } catch {
    // Proceed anonymously if Firebase Auth token isn't available
  }
  return headers;
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const message = typeof data['error'] === 'string' ? data['error'] : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export async function initPlayerSession(): Promise<PlayerState> {
  const headers = await buildHeaders(true);
  const res = await fetch('/api/player/session', {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify({}),
  });
  const data = await parseJsonOrThrow<{ player: PlayerState; ephemeralSession?: string }>(res);
  if (data.ephemeralSession) {
    inMemorySessionFallback = data.ephemeralSession;
  }
  return data.player;
}

export async function syncGoogleAccount(): Promise<PlayerState> {
  const headers = await buildHeaders(true);
  const res = await fetch('/api/auth/sync', {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify({}),
  });
  const data = await parseJsonOrThrow<{ player: PlayerState; ephemeralSession?: string }>(res);
  if (data.ephemeralSession) {
    inMemorySessionFallback = data.ephemeralSession;
  }
  return data.player;
}

export async function submitClickBatch(
  batchId: string,
  intervals: number[],
  keepalive = false,
): Promise<ClickBatchResponse> {
  const headers = await buildHeaders(true);
  const res = await fetch('/api/player/clicks', {
    method: 'POST',
    headers,
    credentials: 'include',
    keepalive,
    body: JSON.stringify({ batchId, intervals }),
  });
  return parseJsonOrThrow<ClickBatchResponse>(res);
}

export async function saveNickname(nickname: string): Promise<PlayerState> {
  const headers = await buildHeaders(true);
  const res = await fetch('/api/player/nickname', {
    method: 'PATCH',
    headers,
    credentials: 'include',
    body: JSON.stringify({ nickname }),
  });
  const data = await parseJsonOrThrow<{ player: PlayerState }>(res);
  return data.player;
}

export async function requestResetProgress(): Promise<PlayerState> {
  const headers = await buildHeaders(true);
  const res = await fetch('/api/player/reset', {
    method: 'POST',
    headers,
    credentials: 'include',
    body: JSON.stringify({ confirm: 'RESET_ONE_MORE' }),
  });
  const data = await parseJsonOrThrow<{ player: PlayerState }>(res);
  return data.player;
}

export async function fetchLeaderboard(): Promise<LeaderboardResponse> {
  const headers = await buildHeaders(false);
  const res = await fetch('/api/leaderboard', {
    method: 'GET',
    headers,
    credentials: 'include',
  });
  return parseJsonOrThrow<LeaderboardResponse>(res);
}
