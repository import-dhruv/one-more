import { motion } from 'motion/react';
import { formatDuration, TARGET_CLICKS, type ThemeDef } from '../shared/game.ts';

interface VictoryScreenProps {
  theme: ThemeDef;
  startedAt: string;
  completedAt: string;
  completionRank: number | null;
  onOpenLeaderboard: () => void;
  onDismiss: () => void;
}

export function VictoryScreen({
  theme,
  startedAt,
  completedAt,
  completionRank,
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
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-6 text-center"
      style={{
        backgroundColor: theme.bg,
        color: theme.text,
      }}
      role="dialog"
      aria-modal="true"
      aria-label="One Billion Complete"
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
          ACHIEVEMENT UNLOCKED · THE ONE
        </p>

        <h1 className="mt-5 text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
          YOU ACTUALLY DID IT.
        </h1>

        <p className="mt-4 text-base sm:text-lg" style={{ color: theme.muted }}>
          You are one of the very few.
        </p>

        {/* Minimalist metric grid */}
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
              {TARGET_CLICKS.toLocaleString()}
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
              Achievement
            </div>
            <div className="mt-1 text-base font-semibold">THE ONE</div>
          </div>
          <div>
            <div className="text-xs" style={{ color: theme.muted }}>
              Global rank
            </div>
            <div className="font-counter mt-1 text-base font-semibold" style={{ color: theme.accent }}>
              #{completionRank ?? 1}
            </div>
          </div>
        </div>

        <div className="mt-10 flex items-center justify-center gap-6 text-sm">
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="cursor-pointer rounded-full px-6 py-2.5 text-sm font-medium whitespace-nowrap transition-opacity hover:opacity-85"
            style={{
              backgroundColor: theme.buttonBg,
              color: theme.buttonText,
            }}
          >
            View leaderboard
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="cursor-pointer text-sm underline underline-offset-4 whitespace-nowrap transition-opacity hover:opacity-70"
            style={{ color: theme.muted }}
          >
            Return to counter
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
