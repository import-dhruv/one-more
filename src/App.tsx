import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { track } from '@vercel/analytics';
import { AnimatePresence, motion } from 'motion/react';
import { Timer } from 'lucide-react';
import { ClickButton } from './components/ClickButton.tsx';
import { GameOverScreen } from './components/GameOverScreen.tsx';
import { LeaderboardModal } from './components/LeaderboardModal.tsx';
import { MilestonesModal } from './components/MilestonesModal.tsx';
import { ResetModal } from './components/ResetModal.tsx';
import { VictoryScreen } from './components/VictoryScreen.tsx';
import {
  initPlayerSession,
  requestResetProgress,
  submitClickBatch,
  type PlayerState,
} from './lib/api.ts';
import { shareOnX } from './lib/share.ts';
import { playCenturyChime, playClickSound, playMilestoneChime } from './lib/sound.ts';
import {
  countPendingClicks,
  loadIndexedDbSnapshot,
  loadLocalSnapshotSync,
  saveLocalSnapshot,
  type LocalGameSnapshot,
  type PendingBatch,
} from './lib/storage.ts';
import {
  BUTTON_ANIMATIONS,
  getLevelIndexForClicks,
  getLevelProgress,
  LEVELS,
  RARE_MESSAGES,
  TARGET_CLICKS,
  THEMES,
  type ThemeDef,
} from './shared/game.ts';

const FLUSH_DEBOUNCE_MS = 1300;
const MAX_LOCAL_BATCH_SIZE = 60;

function createBatchId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `b_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}

function getCounterFontClass(clicks: number): string {
  const digits = clicks.toLocaleString().length;
  if (digits <= 5) return 'text-6xl sm:text-8xl';
  if (digits <= 7) return 'text-5xl sm:text-7xl';
  if (digits <= 10) return 'text-4xl sm:text-6xl';
  return 'text-3xl sm:text-6xl';
}

export default function App() {
  const [snapshot, setSnapshot] = useState<LocalGameSnapshot>(() => {
    const initial = loadLocalSnapshotSync();
    // Seal any un-flushed intervals left over from an abrupt refresh
    if (initial.pendingIntervals.length > 0) {
      const sealed: PendingBatch = {
        batchId: createBatchId(),
        intervals: initial.pendingIntervals,
      };
      const updated: LocalGameSnapshot = {
        ...initial,
        pendingBatches: [...initial.pendingBatches, sealed],
        pendingIntervals: [],
      };
      saveLocalSnapshot(updated);
      return updated;
    }
    return initial;
  });

  const [player, setPlayer] = useState<PlayerState | null>(null);
  const [whisper, setWhisper] = useState<{ id: number; text: string; accent: boolean } | null>(null);
  const [centuryPulseKey, setCenturyPulseKey] = useState(0);
  const [keyboardPressKey, setKeyboardPressKey] = useState(0);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showMilestones, setShowMilestones] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [showVictory, setShowVictory] = useState(false);
  const [showGameOver, setShowGameOver] = useState(false);
  const [gameStatus, setGameStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [levelStartedAt, setLevelStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const snapshotRef = useRef(snapshot);
  snapshotRef.current = snapshot;

  const sessionReadyRef = useRef(false);
  const flushingRef = useRef(false);
  const flushTimerRef = useRef<number | null>(null);
  const lastClickTimeRef = useRef<number | null>(null);
  const whisperTimerRef = useRef<number | null>(null);
  const nextWhisperIdRef = useRef(1);
  const nextRareClickTargetRef = useRef<number>(27);
  const lastRareIdxRef = useRef<number>(-1);
  const levelStartedAtRef = useRef<number | null>(null);
  const pauseStartedAtRef = useRef<number | null>(null);
  const prevLevelIndexRef = useRef(0);
  const hasMountedLevelRef = useRef(false);

  const displayedClicks = useMemo(() => {
    const pending = countPendingClicks(snapshot);
    return Math.min(TARGET_CLICKS, snapshot.serverClicks + pending);
  }, [snapshot]);

  const levelIndex = useMemo(() => getLevelIndexForClicks(displayedClicks), [displayedClicks]);
  const currentLevel = LEVELS[levelIndex];
  const levelProgress = getLevelProgress(displayedClicks, levelIndex);
  const levelGoal = currentLevel.goal;
  const progressRatio = Math.min(1, levelProgress / levelGoal);
  const timeLimitMs = currentLevel.timeLimitSec * 1000;
  const timeLeftMs =
    levelStartedAt === null ? timeLimitMs : Math.max(0, timeLimitMs - (now - levelStartedAt));
  const timeLeftSec = Math.ceil(timeLeftMs / 1000);
  const anyModalOpen =
    showLeaderboard || showMilestones || showReset || showVictory || showGameOver;

  const activeTheme: ThemeDef = useMemo(() => {
    const chosen = THEMES.find((t) => t.id === snapshot.selectedThemeId);
    if (chosen && displayedClicks >= chosen.requirement) {
      return chosen;
    }
    return THEMES[0];
  }, [snapshot.selectedThemeId, displayedClicks]);

  const activeAnimationId = useMemo(() => {
    const chosen = BUTTON_ANIMATIONS.find((a) => a.id === snapshot.selectedAnimationId);
    if (chosen && displayedClicks >= chosen.requirement) {
      return chosen.id;
    }
    return BUTTON_ANIMATIONS[0].id;
  }, [snapshot.selectedAnimationId, displayedClicks]);

  // Keep document root dark class & background synchronized with active theme
  useEffect(() => {
    const root = document.documentElement;
    if (activeTheme.isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    document.body.style.backgroundColor = activeTheme.bg;
    document.body.style.color = activeTheme.text;
  }, [activeTheme]);

  // Initialize next rare message threshold above current count
  useEffect(() => {
    if (displayedClicks >= nextRareClickTargetRef.current) {
      nextRareClickTargetRef.current = displayedClicks + 45 + Math.floor(Math.random() * 75);
    }
  }, [displayedClicks]);

  const showWhisperMessage = useCallback((text: string, accent = false, durationMs = 4200) => {
    const id = nextWhisperIdRef.current++;
    setWhisper({ id, text, accent });
    if (whisperTimerRef.current) {
      window.clearTimeout(whisperTimerRef.current);
    }
    whisperTimerRef.current = window.setTimeout(() => {
      setWhisper((curr) => (curr?.id === id ? null : curr));
    }, durationMs);
  }, []);

  const updateSnapshot = useCallback(
    (updater: (prev: LocalGameSnapshot) => LocalGameSnapshot) => {
      setSnapshot((prev) => {
        const next = updater(prev);
        snapshotRef.current = next;
        saveLocalSnapshot(next);
        return next;
      });
    },
    [],
  );

  const sealPendingIntervals = useCallback((): PendingBatch[] => {
    const current = snapshotRef.current;
    if (current.pendingIntervals.length === 0) {
      return current.pendingBatches;
    }

    const chunks: PendingBatch[] = [];
    for (let i = 0; i < current.pendingIntervals.length; i += MAX_LOCAL_BATCH_SIZE) {
      const slice = current.pendingIntervals.slice(i, i + MAX_LOCAL_BATCH_SIZE);
      if (slice.length > 0) {
        chunks.push({ batchId: createBatchId(), intervals: slice });
      }
    }

    const combined = [...current.pendingBatches, ...chunks];
    const next: LocalGameSnapshot = {
      ...current,
      pendingBatches: combined,
      pendingIntervals: [],
    };
    snapshotRef.current = next;
    setSnapshot(next);
    saveLocalSnapshot(next);
    return combined;
  }, []);

  const flushBatches = useCallback(
    async (keepalive = false) => {
      if (!sessionReadyRef.current || flushingRef.current) return;
      const batches = sealPendingIntervals();
      if (batches.length === 0) return;

      flushingRef.current = true;
      try {
        // Process FIFO to preserve chronological wall-clock ordering
        let queue = [...batches];
        while (queue.length > 0) {
          const head = queue[0];
          const res = await submitClickBatch(head.batchId, head.intervals, keepalive);
          setSyncError(null);
          setPlayer(res.player);

          updateSnapshot((prev) => ({
            ...prev,
            serverClicks: res.player.clicks,
            nickname: res.player.nickname,
            startedAt: res.player.startedAt,
            completedAt: res.player.completedAt,
            completionRank: res.player.completionRank,
            pendingBatches: prev.pendingBatches.filter((b) => b.batchId !== head.batchId),
          }));

          if (res.player.clicks >= TARGET_CLICKS) {
            setGameStatus('won');
            setShowVictory(true);
          }

          if (res.flagged) {
            showWhisperMessage('Automated input ignored. Only human clicks count.', true, 4800);
          }

          queue = snapshotRef.current.pendingBatches;
          if (keepalive) break;
        }
      } catch {
        setSyncError('Offline. Progress is saved locally and will sync automatically.');
      } finally {
        flushingRef.current = false;
      }
    },
    [sealPendingIntervals, showWhisperMessage, updateSnapshot],
  );

  const scheduleFlush = useCallback(() => {
    if (flushTimerRef.current) {
      window.clearTimeout(flushTimerRef.current);
    }
    flushTimerRef.current = window.setTimeout(() => {
      flushTimerRef.current = null;
      void flushBatches(false);
    }, FLUSH_DEBOUNCE_MS);
  }, [flushBatches]);

  // Pause the level timer while any modal is open.
  useEffect(() => {
    if (anyModalOpen) {
      if (pauseStartedAtRef.current === null) {
        pauseStartedAtRef.current = Date.now();
      }
      return;
    }

    if (pauseStartedAtRef.current !== null) {
      const pausedMs = Date.now() - pauseStartedAtRef.current;
      pauseStartedAtRef.current = null;
      if (levelStartedAtRef.current !== null) {
        levelStartedAtRef.current += pausedMs;
        setLevelStartedAt(levelStartedAtRef.current);
      }
      setNow(Date.now());
    }
  }, [anyModalOpen]);

  // Tick the countdown while a level is running.
  useEffect(() => {
    if (gameStatus !== 'playing' || levelStartedAt === null || anyModalOpen) return;
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(id);
  }, [gameStatus, levelStartedAt, anyModalOpen]);

  // Lose when the level timer reaches zero.
  useEffect(() => {
    if (gameStatus !== 'playing' || levelStartedAt === null || anyModalOpen) return;
    if (displayedClicks >= TARGET_CLICKS) return;
    if (now - levelStartedAt >= timeLimitMs) {
      track('game_lose', { level: currentLevel.id, clicks: displayedClicks });
      setGameStatus('lost');
      setShowGameOver(true);
      levelStartedAtRef.current = null;
      setLevelStartedAt(null);
      void flushBatches(false);
    }
  }, [now, gameStatus, levelStartedAt, timeLimitMs, anyModalOpen, displayedClicks, flushBatches]);

  // Advance to the next level as soon as its target is reached.
  useEffect(() => {
    if (!hasMountedLevelRef.current) {
      hasMountedLevelRef.current = true;
      prevLevelIndexRef.current = levelIndex;
      return;
    }

    if (levelIndex !== prevLevelIndexRef.current) {
      const advanced = levelIndex > prevLevelIndexRef.current;
      const previousLevel = prevLevelIndexRef.current;
      prevLevelIndexRef.current = levelIndex;
      levelStartedAtRef.current = null;
      setLevelStartedAt(null);
      setNow(Date.now());
      if (advanced) {
        track('level_complete', { level: LEVELS[previousLevel].id });
        track('level_start', { level: LEVELS[levelIndex].id });
        setCenturyPulseKey((k) => k + 1);
        if (snapshotRef.current.soundEnabled) playMilestoneChime();
        showWhisperMessage(
          `Level ${LEVELS[levelIndex].id} — ${LEVELS[levelIndex].name}.`,
          true,
          3200,
        );
        void flushBatches(false);
      }
    }
  }, [levelIndex, showWhisperMessage, flushBatches]);

  // Win when the final level is complete.
  useEffect(() => {
    if (displayedClicks >= TARGET_CLICKS && gameStatus === 'playing') {
      track('game_win', { clicks: displayedClicks });
      setGameStatus('won');
      setShowVictory(true);
      levelStartedAtRef.current = null;
      setLevelStartedAt(null);
      if (snapshotRef.current.soundEnabled) playMilestoneChime();
      void flushBatches(false);
    }
  }, [displayedClicks, gameStatus, flushBatches]);

  // Recover IndexedDB backup & initialize persistent server session on mount
  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      const idbSnap = await loadIndexedDbSnapshot();
      if (!cancelled && idbSnap) {
        const localTotal = snapshotRef.current.serverClicks + countPendingClicks(snapshotRef.current);
        const idbTotal = idbSnap.serverClicks + countPendingClicks(idbSnap);
        if (idbTotal > localTotal) {
          const sealedIdb: LocalGameSnapshot =
            idbSnap.pendingIntervals.length > 0
              ? {
                  ...idbSnap,
                  pendingBatches: [
                    ...idbSnap.pendingBatches,
                    { batchId: createBatchId(), intervals: idbSnap.pendingIntervals },
                  ],
                  pendingIntervals: [],
                }
              : idbSnap;
          snapshotRef.current = sealedIdb;
          setSnapshot(sealedIdb);
          saveLocalSnapshot(sealedIdb);
        }
      }

      try {
        const serverPlayer = await initPlayerSession();
        if (cancelled) return;
        sessionReadyRef.current = true;
        setPlayer(serverPlayer);
        setSyncError(null);

        updateSnapshot((prev) => ({
          ...prev,
          serverClicks: serverPlayer.clicks,
          nickname: serverPlayer.nickname,
          startedAt: serverPlayer.startedAt,
          completedAt: serverPlayer.completedAt,
          completionRank: serverPlayer.completionRank,
        }));

        if (serverPlayer.clicks >= TARGET_CLICKS) {
          setGameStatus('won');
          setShowVictory(true);
        }

        if (countPendingClicks(snapshotRef.current) > 0) {
          void flushBatches(false);
        }
      } catch {
        if (!cancelled) {
          setSyncError('Playing offline. Progress is saved locally.');
        }
      }
    };

    void bootstrap();

    const handleVisibilityOrHide = () => {
      if (document.visibilityState === 'hidden') {
        void flushBatches(true);
      }
    };
    const handleOnline = () => {
      if (!sessionReadyRef.current) {
        void bootstrap();
      } else {
        void flushBatches(false);
      }
    };

    window.addEventListener('pagehide', handleVisibilityOrHide);
    document.addEventListener('visibilitychange', handleVisibilityOrHide);
    window.addEventListener('online', handleOnline);

    return () => {
      cancelled = true;
      window.removeEventListener('pagehide', handleVisibilityOrHide);
      document.removeEventListener('visibilitychange', handleVisibilityOrHide);
      window.removeEventListener('online', handleOnline);
      if (flushTimerRef.current) window.clearTimeout(flushTimerRef.current);
      if (whisperTimerRef.current) window.clearTimeout(whisperTimerRef.current);
    };
  }, [flushBatches, updateSnapshot]);

  const evaluateMilestones = useCallback(
    (nextCount: number, soundEnabled: boolean) => {
      // Every 100 clicks: crisp concentric pulse + gentle chime
      if (nextCount > 0 && nextCount % 100 === 0) {
        setCenturyPulseKey((k) => k + 1);
        if (soundEnabled) playCenturyChime();
      }

      // Occasional unexpected psychological message
      if (nextCount >= nextRareClickTargetRef.current) {
        let idx = Math.floor(Math.random() * RARE_MESSAGES.length);
        if (idx === lastRareIdxRef.current) {
          idx = (idx + 1) % RARE_MESSAGES.length;
        }
        lastRareIdxRef.current = idx;
        nextRareClickTargetRef.current = nextCount + 65 + Math.floor(Math.random() * 115);
        showWhisperMessage(RARE_MESSAGES[idx], false, 4000);
      }

      if (soundEnabled) {
        playClickSound();
      }
    },
    [showWhisperMessage],
  );

  const registerClick = useCallback(() => {
    if (gameStatus !== 'playing') return;

    const current = snapshotRef.current;
    const currentTotal = current.serverClicks + countPendingClicks(current);
    if (currentTotal >= TARGET_CLICKS) return;

    if (levelStartedAtRef.current === null) {
      if (currentTotal === 0) track('game_start');
      track('level_start', { level: getLevelIndexForClicks(currentTotal) + 1 });
      const started = Date.now();
      levelStartedAtRef.current = started;
      setLevelStartedAt(started);
      setNow(started);
    } else if (Date.now() - levelStartedAtRef.current >= timeLimitMs) {
      setGameStatus('lost');
      setShowGameOver(true);
      levelStartedAtRef.current = null;
      setLevelStartedAt(null);
      return;
    }

    const nowPerf = performance.now();
    const interval =
      current.pendingIntervals.length === 0 || lastClickTimeRef.current === null
        ? 0
        : Math.max(0, Math.round(nowPerf - lastClickTimeRef.current));
    lastClickTimeRef.current = nowPerf;

    const nextCount = currentTotal + 1;

    updateSnapshot((prev) => ({
      ...prev,
      pendingIntervals: [...prev.pendingIntervals, interval],
    }));

    evaluateMilestones(nextCount, current.soundEnabled);

    if (snapshotRef.current.pendingIntervals.length >= MAX_LOCAL_BATCH_SIZE) {
      if (flushTimerRef.current) {
        window.clearTimeout(flushTimerRef.current);
        flushTimerRef.current = null;
      }
      void flushBatches(false);
    } else {
      scheduleFlush();
    }
  }, [gameStatus, timeLimitMs, evaluateMilestones, flushBatches, scheduleFlush, updateSnapshot]);

  // Global Space / Enter support (ignoring auto-repeat and open modals/inputs)
  useEffect(() => {
    if (anyModalOpen || gameStatus !== 'playing') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('#seo-content')) return;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === ' ' || e.key === 'Enter') {
        // Don't hijack Space/Enter if user specifically focused a footer link button
        if (target?.tagName === 'BUTTON' && target.getAttribute('aria-label') !== 'Add one click') {
          return;
        }
        e.preventDefault();
        setKeyboardPressKey((k) => k + 1);
        registerClick();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [registerClick, anyModalOpen, gameStatus]);

  const handleOpenLeaderboard = () => {
    track('leaderboard_open');
    void flushBatches(false);
    setShowLeaderboard(true);
  };

  const handlePlayerUpdated = useCallback(
    (updated: PlayerState) => {
      setPlayer(updated);
      updateSnapshot((prev) => ({
        ...prev,
        serverClicks: updated.clicks,
        nickname: updated.nickname,
        startedAt: updated.startedAt,
        completedAt: updated.completedAt,
        completionRank: updated.completionRank,
      }));
    },
    [updateSnapshot],
  );

  const handleConfirmReset = async () => {
    setResetBusy(true);
    track('game_reset');
    try {
      if (flushTimerRef.current) {
        window.clearTimeout(flushTimerRef.current);
        flushTimerRef.current = null;
      }
      if (sessionReadyRef.current) {
        const resetPlayer = await requestResetProgress();
        setPlayer(resetPlayer);
      }
      lastClickTimeRef.current = null;
      nextRareClickTargetRef.current = 27;
      levelStartedAtRef.current = null;
      setLevelStartedAt(null);
      setNow(Date.now());
      setGameStatus('playing');
      updateSnapshot((prev) => ({
        ...prev,
        serverClicks: 0,
        pendingBatches: [],
        pendingIntervals: [],
        startedAt: new Date().toISOString(),
        completedAt: null,
        completionRank: null,
        selectedThemeId: 'alabaster',
        selectedAnimationId: 'precision',
      }));
      setShowVictory(false);
      setShowGameOver(false);
      setShowReset(false);
      showWhisperMessage('Back to zero. One more?', false, 3200);
    } catch {
      setSyncError('Could not reset right now. Please try again.');
    } finally {
      setResetBusy(false);
    }
  };

  const progressBarWidth =
    levelProgress === 0 ? '0%' : `${Math.max(0.4, progressRatio * 100)}%`;

  return (
    <div
      className="flex min-h-dvh w-full flex-col justify-between px-6 py-8 transition-colors duration-300 sm:px-10 sm:py-12"
      style={{
        backgroundColor: activeTheme.bg,
        color: activeTheme.text,
      }}
    >
      {/* Top: Title, Level & Timer */}
      <header className="flex flex-col items-center text-center">
        <p className="text-sm font-semibold tracking-[0.22em]">ONE MORE</p>
        <p className="mt-1.5 text-sm" style={{ color: activeTheme.muted }}>
          Level {currentLevel.id} of {LEVELS.length} · {currentLevel.name}
        </p>
        <div
          className="mt-3 flex items-center justify-center gap-1.5 text-xs font-medium"
          style={{ color: timeLeftMs <= 5000 ? activeTheme.accent : activeTheme.muted }}
        >
          <Timer className="h-3.5 w-3.5" />
          <span className="font-counter">{timeLeftSec}s</span>
          <span>{levelStartedAt === null ? 'on first click' : 'left'}</span>
        </div>
      </header>

      {/* Center: Counter, Whisper Slot, Massive +1 Button */}
      <main className="my-auto flex flex-col items-center justify-center py-8">
        <div className="flex flex-col items-center text-center">
          <div
            aria-live="off"
            className={`font-counter leading-none font-semibold tracking-tight transition-all duration-150 ${getCounterFontClass(levelProgress)}`}
          >
            {levelProgress.toLocaleString()}
          </div>
          <div
            className="font-counter mt-3 text-xs tracking-wide"
            style={{ color: activeTheme.muted }}
          >
            / {levelGoal.toLocaleString()}
          </div>
          <div
            className="font-counter mt-2 text-[11px] tracking-wide"
            style={{ color: activeTheme.muted }}
          >
            {displayedClicks.toLocaleString()} total clicks
          </div>
        </div>

        {/* Fixed-height calm whisper line (zero layout shift) */}
        <div className="mt-6 mb-7 flex h-6 items-center justify-center px-4 text-center">
          <AnimatePresence mode="wait">
            {whisper ? (
              <motion.p
                key={whisper.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="text-xs font-medium sm:text-sm"
                style={{ color: whisper.accent ? activeTheme.accent : activeTheme.muted }}
              >
                {whisper.text}
              </motion.p>
            ) : syncError ? (
              <motion.p
                key="sync-error"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-xs"
                style={{ color: activeTheme.muted }}
              >
                {syncError}
              </motion.p>
            ) : null}
          </AnimatePresence>
        </div>

        <ClickButton
          theme={activeTheme}
          animationId={activeAnimationId}
          centuryPulseKey={centuryPulseKey}
          externalPressKey={keyboardPressKey}
          disabled={gameStatus !== 'playing' || displayedClicks >= TARGET_CLICKS}
          onPress={registerClick}
        />
      </main>

      {/* Bottom: Tiny Progress Bar, Subtle Percentage, Minimal Links */}
      <footer className="flex flex-col items-center">
        <div className="w-full max-w-xs">
          <div
            className="h-[3px] w-full overflow-hidden rounded-full"
            style={{
              backgroundColor: activeTheme.isDark
                ? 'rgba(255, 255, 255, 0.1)'
                : 'rgba(17, 17, 17, 0.08)',
            }}
            role="progressbar"
            aria-label={`Progress toward level ${currentLevel.id} target`}
            aria-valuenow={levelProgress}
            aria-valuemin={0}
            aria-valuemax={levelGoal}
          >
            <div
              className="h-full rounded-full transition-[width] duration-200 ease-out"
              style={{
                width: progressBarWidth,
                backgroundColor: activeTheme.accent,
              }}
            />
          </div>
          <div
            className="font-counter mt-2.5 text-center text-xs"
            style={{ color: activeTheme.muted }}
          >
            {Math.round(progressRatio * 100)}% of level {currentLevel.id}
          </div>
        </div>

        <nav
          aria-label="Game links"
          className="mt-7 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-xs"
          style={{ color: activeTheme.muted }}
        >
          <button
            type="button"
            onClick={handleOpenLeaderboard}
            className="cursor-pointer whitespace-nowrap transition-opacity hover:opacity-70"
            style={{ color: activeTheme.text }}
          >
            Leaderboard
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => {
              track('milestones_open');
              setShowMilestones(true);
            }}
            className="cursor-pointer whitespace-nowrap transition-opacity hover:opacity-70"
          >
            Milestones
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() =>
              updateSnapshot((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
            }
            className="cursor-pointer whitespace-nowrap transition-opacity hover:opacity-70"
          >
            Sound {snapshot.soundEnabled ? 'on' : 'off'}
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setShowReset(true)}
            className="cursor-pointer whitespace-nowrap transition-opacity hover:opacity-70"
          >
            Reset
          </button>
        </nav>
      </footer>

      {/* Modals & Victory Screen */}
      <AnimatePresence>
        {showLeaderboard && (
          <LeaderboardModal
            theme={activeTheme}
            player={player}
            displayedClicks={displayedClicks}
            onClose={() => setShowLeaderboard(false)}
            onPlayerUpdated={handlePlayerUpdated}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showMilestones && (
          <MilestonesModal
            theme={activeTheme}
            clicks={displayedClicks}
            selectedThemeId={activeTheme.id}
            selectedAnimationId={activeAnimationId}
            onSelectTheme={(id) => updateSnapshot((prev) => ({ ...prev, selectedThemeId: id }))}
            onSelectAnimation={(id) =>
              updateSnapshot((prev) => ({ ...prev, selectedAnimationId: id }))
            }
            onClose={() => setShowMilestones(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showReset && (
          <ResetModal
            theme={activeTheme}
            clicks={displayedClicks}
            busy={resetBusy}
            onConfirmReset={handleConfirmReset}
            onClose={() => setShowReset(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showVictory && (
          <VictoryScreen
            theme={activeTheme}
            startedAt={snapshot.startedAt}
            completedAt={snapshot.completedAt ?? new Date().toISOString()}
            completionRank={snapshot.completionRank}
            totalClicks={displayedClicks}
            busy={resetBusy}
            onShare={() => {
              track('share', { result: 'win', level: LEVELS.length });
              shareOnX(
                `I beat all ${LEVELS.length} levels of ONE MORE with ${TARGET_CLICKS.toLocaleString()} clicks. Can you?`,
              );
            }}
            onPlayAgain={handleConfirmReset}
            onOpenLeaderboard={() => {
              setShowVictory(false);
              setShowLeaderboard(true);
            }}
            onDismiss={() => setShowVictory(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showGameOver && (
          <GameOverScreen
            theme={activeTheme}
            level={currentLevel}
            totalClicks={displayedClicks}
            levelProgress={levelProgress}
            levelGoal={levelGoal}
            busy={resetBusy}
            onShare={() => {
              track('share', { result: 'lose', level: currentLevel.id });
              shareOnX(
                `I reached Level ${currentLevel.id} of ${LEVELS.length} in ONE MORE with ${displayedClicks.toLocaleString()} ${displayedClicks === 1 ? 'click' : 'clicks'} before time ran out. Can you beat it?`,
              );
            }}
            onTryAgain={handleConfirmReset}
            onOpenLeaderboard={() => {
              setShowGameOver(false);
              setShowLeaderboard(true);
            }}
            onDismiss={() => setShowGameOver(false)}
          />
        )}
      </AnimatePresence>

      <Analytics />
    </div>
  );
}
