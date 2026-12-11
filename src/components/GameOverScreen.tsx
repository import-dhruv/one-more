import { motion } from 'motion/react';
import { RotateCcw, Share2, Trophy, X } from 'lucide-react';
import { LEVELS, type LevelDef, type ThemeDef } from '../shared/game.ts';

interface GameOverScreenProps {
  theme: ThemeDef;
  level: LevelDef;
  totalClicks: number;
  levelProgress: number;
  levelGoal: number;
  busy: boolean;
  onShare: () => void;
  onTryAgain: () => void;
  onOpenLeaderboard: () => void;
  onDismiss: () => void;
}

export function GameOverScreen({
  theme,
  level,
  totalClicks,
  levelProgress,
  levelGoal,
  busy,
  onShare,
  onTryAgain,
  onOpenLeaderboard,
  onDismiss,
}: GameOverScreenProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-y-auto px-6 py-10 text-center"
      style={{ backgroundColor: theme.bg, color: theme.text }}
      role="dialog"
      aria-modal="true"
      aria-label="Time is up"
    >
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-xl"
      >
        <p
          className="font-counter text-xs font-medium tracking-widest"
          style={{ color: theme.accent }}
        >
          TIME&apos;S UP · LEVEL {level.id}
        </p>

        <h1 className="mt-5 text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
          SO CLOSE.
        </h1>

        <p className="mt-4 text-base sm:text-lg" style={{ color: theme.muted }}>
          You ran out of time on <span style={{ color: theme.text }}>{level.name}</span>.
        </p>

        <div
          className="mt-10 grid grid-cols-2 gap-x-8 gap-y-6 py-8 text-left sm:grid-cols-4"
          style={{
            borderTop: `1px solid ${theme.border}`,
            borderBottom: `1px solid ${theme.border}`,
          }}
        >
          <div>
            <div className="text-xs" style={{ color: theme.muted }}>
              Level reached
            </div>
            <div className="font-counter mt-1 text-base font-semibold">
              {level.id} / {LEVELS.length}
            </div>
          </div>
          <div>
            <div className="text-xs" style={{ color: theme.muted }}>
              Total clicks
            </div>
            <div className="font-counter mt-1 text-base font-semibold">
              {totalClicks.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs" style={{ color: theme.muted }}>
              Level progress
            </div>
            <div className="font-counter mt-1 text-base font-semibold">
              {levelProgress.toLocaleString()} / {levelGoal.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs" style={{ color: theme.muted }}>
              Time limit
            </div>
            <div className="font-counter mt-1 text-base font-semibold">
              {level.timeLimitSec}s
            </div>
          </div>
        </div>

        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onShare}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-medium whitespace-nowrap transition-opacity hover:opacity-85"
            style={{ backgroundColor: theme.buttonBg, color: theme.buttonText }}
          >
            <Share2 className="h-4 w-4" />
            Share on X
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onTryAgain}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-medium whitespace-nowrap transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50"
            style={{ border: `1px solid ${theme.border}`, color: theme.text }}
          >
            <RotateCcw className="h-4 w-4" />
            {busy ? 'Resetting...' : 'Try again'}
          </button>
        </div>

        <div className="mt-7 flex items-center justify-center gap-5 text-xs">
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="flex cursor-pointer items-center gap-1.5 underline underline-offset-4 transition-opacity hover:opacity-70"
            style={{ color: theme.muted }}
          >
            <Trophy className="h-3.5 w-3.5" />
            Leaderboard
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="flex cursor-pointer items-center gap-1.5 underline underline-offset-4 transition-opacity hover:opacity-70"
            style={{ color: theme.muted }}
          >
            <X className="h-3.5 w-3.5" />
            Close
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
