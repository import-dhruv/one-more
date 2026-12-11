export interface PendingBatch {
  batchId: string;
  intervals: number[];
}

export interface LocalGameSnapshot {
  serverClicks: number;
  pendingBatches: PendingBatch[];
  pendingIntervals: number[];
  nickname: string;
  startedAt: string;
  completedAt: string | null;
  completionRank: number | null;
  selectedThemeId: string;
  selectedAnimationId: string;
  soundEnabled: boolean;
}

const LS_KEY = 'one_more_snapshot_v1';
const IDB_NAME = 'one_more_db';
const IDB_STORE = 'snapshots';
const IDB_KEY = 'primary';

export const DEFAULT_SNAPSHOT: LocalGameSnapshot = {
  serverClicks: 0,
  pendingBatches: [],
  pendingIntervals: [],
  nickname: 'Anonymous',
  startedAt: new Date().toISOString(),
  completedAt: null,
  completionRank: null,
  selectedThemeId: 'alabaster',
  selectedAnimationId: 'precision',
  soundEnabled: true,
};

function sanitizeSnapshot(raw: unknown): LocalGameSnapshot {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SNAPSHOT };
  const obj = raw as Record<string, unknown>;

  const pendingBatches: PendingBatch[] = Array.isArray(obj['pendingBatches'])
    ? obj['pendingBatches']
        .filter(
          (b): b is PendingBatch =>
            Boolean(b) &&
            typeof b === 'object' &&
            typeof (b as PendingBatch).batchId === 'string' &&
            Array.isArray((b as PendingBatch).intervals),
        )
        .map((b) => ({
          batchId: b.batchId,
          intervals: b.intervals.filter((n) => typeof n === 'number' && Number.isFinite(n) && n >= 0),
        }))
        .filter((b) => b.intervals.length > 0)
    : [];

  const pendingIntervals = Array.isArray(obj['pendingIntervals'])
    ? obj['pendingIntervals'].filter((n): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0)
    : [];

  return {
    serverClicks:
      typeof obj['serverClicks'] === 'number' && Number.isFinite(obj['serverClicks']) && obj['serverClicks'] >= 0
        ? Math.floor(obj['serverClicks'])
        : 0,
    pendingBatches,
    pendingIntervals,
    nickname: typeof obj['nickname'] === 'string' && obj['nickname'].trim() ? obj['nickname'] : 'Anonymous',
    startedAt: typeof obj['startedAt'] === 'string' ? obj['startedAt'] : new Date().toISOString(),
    completedAt: typeof obj['completedAt'] === 'string' ? obj['completedAt'] : null,
    completionRank: typeof obj['completionRank'] === 'number' ? obj['completionRank'] : null,
    selectedThemeId: typeof obj['selectedThemeId'] === 'string' ? obj['selectedThemeId'] : 'alabaster',
    selectedAnimationId: typeof obj['selectedAnimationId'] === 'string' ? obj['selectedAnimationId'] : 'precision',
    soundEnabled: typeof obj['soundEnabled'] === 'boolean' ? obj['soundEnabled'] : true,
  };
}

export function loadLocalSnapshotSync(): LocalGameSnapshot {
  try {
    const raw = window.localStorage.getItem(LS_KEY);
    if (!raw) return { ...DEFAULT_SNAPSHOT };
    return sanitizeSnapshot(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_SNAPSHOT };
  }
}

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadIndexedDbSnapshot(): Promise<LocalGameSnapshot | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_KEY);
      req.onsuccess = () => {
        if (req.result) {
          resolve(sanitizeSnapshot(req.result));
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function saveLocalSnapshot(snapshot: LocalGameSnapshot): void {
  try {
    window.localStorage.setItem(LS_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota issues
  }

  void openDb().then((db) => {
    if (!db) return;
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(snapshot, IDB_KEY);
    } catch {
      // Ignore IDB write issues
    }
  });
}

export function countPendingClicks(snapshot: Pick<LocalGameSnapshot, 'pendingBatches' | 'pendingIntervals'>): number {
  const batched = snapshot.pendingBatches.reduce((sum, b) => sum + b.intervals.length, 0);
  return batched + snapshot.pendingIntervals.length;
}
