import { motion } from 'motion/react';
import { RotateCcw, Share2, Trophy } from 'lucide-react';
import { formatDuration, LEVELS, TARGET_CLICKS, type ThemeDef } from '../shared/game.ts';

interface VictoryScreenProps {
  theme: ThemeDef;
  startedAt: string;
  completedAt: string;
  completionRank: number | null;
  totalClicks: number;
  busy: boolean;
  onShare: () => void;
  onPlayAgain: () => void;
  onOpenLeaderboard: () => void;
  onDismiss: () => void;
}

export function VictoryScreen({
  theme,
  startedAt,
  completedAt,
  completionRank,
  totalClicks,
  busy,
  onShare,
  onPlayAgain,
  onOpenLeaderboard,
  onDismiss,
}: VictoryScreenProps) {
  const durationLabel = formatDuration(startedAt, completedAt);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-y-auto px-6 py-10 text-center"
      style={{ backgroundColor: theme.bg, color: theme.text }}
      role="dialog"
      aria-modal="true"
      aria-label="All levels complete"
    >
      {/* Subtle geometric Swiss celebration rings */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        {[1, 2, 3].map((ring) => (
          <motion.div
            key={ring}
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1 + ring * 0.45, opacity: [0, 0.22, 0.08] }}
            transition={{
              duration: 1.8 + ring * 0.35,
              delay: ring * 0.18,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="absolute h-72 w-72 rounded-full"
            style={{ border: `1px solid ${theme.accent}` }}
          />
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-xl"
      >
        <p
          className="font-counter text-xs font-medium tracking-widest"
          style={{ color: theme.accent }}
        >
          ALL {LEVELS.length} LEVELS COMPLETE
        </p>

        <h1 className="mt-5 text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
          YOU BEAT ONE MORE.
        </h1>

        <p className="mt-4 text-base sm:text-lg" style={{ color: theme.muted }}>
          Every level. Every second. Every click.
        </p>

        <div
          className="mt-12 grid grid-cols-2 gap-x-8 gap-y-6 py-8 text-left sm:grid-cols-4"
          style={{
            borderTop: `1px solid ${theme.border}`,
            borderBottom: `1px solid ${theme.border}`,
          }}
        >
          <div>
            <div className="text-xs" style={{ color: theme.muted }}>
              Total clicks
            </div>
            <div className="font-counter mt-1 text-base font-semibold">
              {Math.max(totalClicks, TARGET_CLICKS).toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs" style={{ color: theme.muted }}>
              Time taken
            </div>
            <div className="font-counter mt-1 text-base font-semibold">
              {durationLabel}
            </div>
          </div>
          <div>
            <div className="text-xs" style={{ color: theme.muted }}>
              Levels
            </div>
            <div className="mt-1 text-base font-semibold">
              {LEVELS.length} / {LEVELS.length}
            </div>
          </div>
          <div>
            <div className="text-xs" style={{ color: theme.muted }}>
              Global rank
            </div>
            <div
              className="font-counter mt-1 text-base font-semibold"
              style={{ color: theme.accent }}
            >
              #{completionRank ?? 1}
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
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
            onClick={onPlayAgain}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-medium whitespace-nowrap transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50"
            style={{ border: `1px solid ${theme.border}`, color: theme.text }}
          >
            <RotateCcw className="h-4 w-4" />
            {busy ? 'Resetting...' : 'Play again'}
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
            className="cursor-pointer underline underline-offset-4 transition-opacity hover:opacity-70"
            style={{ color: theme.muted }}
          >
            Return to counter
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
