import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { motion } from 'motion/react';
import type { ThemeDef } from '../shared/game.ts';

interface ResetModalProps {
  theme: ThemeDef;
  clicks: number;
  busy: boolean;
  onConfirmReset: () => Promise<void>;
  onClose: () => void;
}

export function ResetModal({
  theme,
  clicks,
  busy,
  onConfirmReset,
  onClose,
}: ResetModalProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [confirmText, setConfirmText] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, busy]);

  const canConfirm = confirmText.trim().toUpperCase() === 'RESET';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      style={{ backgroundColor: theme.isDark ? 'rgba(0, 0, 0, 0.72)' : 'rgba(17, 17, 17, 0.36)' }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Reset progress"
    >
      <motion.div
        initial={{ opacity: 0, y: 10, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 6, scale: 0.985 }}
        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-sm rounded-2xl p-6"
        style={{
          backgroundColor: theme.surface,
          color: theme.text,
          border: `1px solid ${theme.border}`,
        }}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-base font-semibold tracking-tight">Reset progress</h2>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close reset dialog"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition-opacity hover:opacity-70"
            style={{ color: theme.muted }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {step === 1 ? (
          <>
            <p className="mt-3 text-sm leading-relaxed" style={{ color: theme.muted }}>
              This will permanently erase your{' '}
              <span className="font-counter font-medium" style={{ color: theme.text }}>
                {clicks.toLocaleString()}
              </span>{' '}
              recorded clicks, reset your level, and restart the timer.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-lg px-4 py-2 text-xs font-medium whitespace-nowrap transition-opacity hover:opacity-70"
                style={{ color: theme.muted }}
              >
                Keep playing
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="cursor-pointer rounded-lg px-4 py-2 text-xs font-medium whitespace-nowrap transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.accentText,
                }}
              >
                Continue
              </button>
            </div>
          </>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (canConfirm && !busy) {
                void onConfirmReset();
              }
            }}
          >
            <p className="mt-3 text-sm leading-relaxed" style={{ color: theme.muted }}>
              Type <span className="font-counter font-semibold" style={{ color: theme.text }}>RESET</span> to confirm. This cannot be undone.
            </p>
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="RESET"
              autoFocus
              aria-label="Type RESET to confirm"
              className="font-counter mt-4 w-full rounded-lg px-3.5 py-2.5 text-sm outline-none"
              style={{
                backgroundColor: theme.bg,
                color: theme.text,
                border: `1px solid ${theme.border}`,
              }}
            />
            <div className="mt-5 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => setStep(1)}
                className="cursor-pointer rounded-lg px-4 py-2 text-xs font-medium whitespace-nowrap transition-opacity hover:opacity-70"
                style={{ color: theme.muted }}
              >
                Back
              </button>
              <button
                type="submit"
                disabled={!canConfirm || busy}
                className="cursor-pointer rounded-lg px-4 py-2 text-xs font-medium whitespace-nowrap transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.accentText,
                }}
              >
                {busy ? 'Resetting...' : 'Reset to 0'}
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </div>
  );
}
