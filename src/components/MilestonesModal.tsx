import { useEffect, useState } from 'react';
import { Check, Lock, X } from 'lucide-react';
import { motion } from 'motion/react';
import {
  ACHIEVEMENTS,
  BUTTON_ANIMATIONS,
  THEMES,
  type ThemeDef,
} from '../shared/game.ts';

interface MilestonesModalProps {
  theme: ThemeDef;
  clicks: number;
  selectedThemeId: string;
  selectedAnimationId: string;
  onSelectTheme: (id: string) => void;
  onSelectAnimation: (id: string) => void;
  onClose: () => void;
}

type TabKey = 'achievements' | 'themes' | 'animations';

export function MilestonesModal({
  theme,
  clicks,
  selectedThemeId,
  selectedAnimationId,
  onSelectTheme,
  onSelectAnimation,
  onClose,
}: MilestonesModalProps) {
  const [tab, setTab] = useState<TabKey>('achievements');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const unlockedCount = ACHIEVEMENTS.filter((a) => clicks >= a.requirement).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      style={{ backgroundColor: theme.isDark ? 'rgba(0, 0, 0, 0.72)' : 'rgba(17, 17, 17, 0.36)' }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Milestones and Unlocks"
    >
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.985 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="flex max-h-[84vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl"
        style={{
          backgroundColor: theme.surface,
          color: theme.text,
          border: `1px solid ${theme.border}`,
        }}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-6 py-5"
          style={{ borderBottom: `1px solid ${theme.border}` }}
        >
          <div>
            <h2 className="text-base font-semibold tracking-tight">Milestones</h2>
            <p className="mt-0.5 text-xs" style={{ color: theme.muted }}>
              {unlockedCount} of {ACHIEVEMENTS.length} achievements unlocked
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close milestones"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg transition-opacity hover:opacity-70"
            style={{ color: theme.muted }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Segmented tabs */}
        <div
          className="flex items-center gap-1 px-6 py-3"
          style={{ borderBottom: `1px solid ${theme.border}` }}
        >
          {(
            [
              { key: 'achievements', label: 'Achievements' },
              { key: 'themes', label: 'Themes' },
              { key: 'animations', label: 'Animations' },
            ] as const
          ).map((item) => {
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className="cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors"
                style={{
                  backgroundColor: active
                    ? theme.isDark
                      ? 'rgba(255,255,255,0.09)'
                      : 'rgba(17,17,17,0.07)'
                    : 'transparent',
                  color: active ? theme.text : theme.muted,
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-2">
          {tab === 'achievements' && (
            <ul>
              {ACHIEVEMENTS.map((item) => {
                const unlocked = clicks >= item.requirement;
                return (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-4 py-3.5"
                    style={{
                      borderBottom: `1px solid ${theme.border}`,
                      opacity: unlocked ? 1 : 0.48,
                    }}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <span>{item.name}</span>
                        {unlocked && (
                          <Check className="h-3.5 w-3.5 shrink-0" style={{ color: theme.accent }} />
                        )}
                      </div>
                      <p className="mt-0.5 text-xs" style={{ color: theme.muted }}>
                        {item.tagline}
                      </p>
                    </div>
                    <span className="font-counter shrink-0 text-xs" style={{ color: theme.muted }}>
                      {item.goal.toLocaleString()} clicks
                    </span>
                  </li>
                );
              })}
            </ul>
          )}

          {tab === 'themes' && (
            <div className="py-2">
              <p className="mb-3 text-xs" style={{ color: theme.muted }}>
                A new surface theme unlocks as you progress through the levels.
              </p>
              <ul>
                {THEMES.map((t) => {
                  const unlocked = clicks >= t.requirement;
                  const active = selectedThemeId === t.id;
                  return (
                    <li
                      key={t.id}
                      style={{ borderBottom: `1px solid ${theme.border}` }}
                    >
                      <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => unlocked && onSelectTheme(t.id)}
                        className="flex w-full cursor-pointer items-center justify-between gap-4 py-3.5 text-left transition-opacity disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                            style={{
                              backgroundColor: t.bg,
                              border: `1px solid ${t.border}`,
                            }}
                          >
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: t.accent }}
                            />
                          </span>
                          <div>
                            <div className="text-sm font-medium">{t.name}</div>
                            <div className="font-counter text-xs" style={{ color: theme.muted }}>
                              {t.requirement === 0
                                ? 'Default'
                                : `${t.requirement.toLocaleString()} clicks`}
                            </div>
                          </div>
                        </div>
                        <div className="shrink-0 text-xs font-medium">
                          {!unlocked ? (
                            <Lock className="h-3.5 w-3.5" style={{ color: theme.muted }} />
                          ) : active ? (
                            <span style={{ color: theme.accent }}>Active</span>
                          ) : (
                            <span style={{ color: theme.muted }}>Use</span>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {tab === 'animations' && (
            <div className="py-2">
              <p className="mb-3 text-xs" style={{ color: theme.muted }}>
                A new tactile press animation unlocks as you progress through the levels.
              </p>
              <ul>
                {BUTTON_ANIMATIONS.map((anim) => {
                  const unlocked = clicks >= anim.requirement;
                  const active = selectedAnimationId === anim.id;
                  return (
                    <li
                      key={anim.id}
                      style={{ borderBottom: `1px solid ${theme.border}` }}
                    >
                      <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => unlocked && onSelectAnimation(anim.id)}
                        className="flex w-full cursor-pointer items-center justify-between gap-4 py-3.5 text-left transition-opacity disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <div>
                          <div className="text-sm font-medium">{anim.name}</div>
                          <div className="mt-0.5 text-xs" style={{ color: theme.muted }}>
                            {anim.description} ·{' '}
                            <span className="font-counter">
                              {anim.requirement === 0
                                ? 'Default'
                                : `${anim.requirement.toLocaleString()} clicks`}
                            </span>
                          </div>
                        </div>
                        <div className="shrink-0 text-xs font-medium">
                          {!unlocked ? (
                            <Lock className="h-3.5 w-3.5" style={{ color: theme.muted }} />
                          ) : active ? (
                            <span style={{ color: theme.accent }}>Active</span>
                          ) : (
                            <span style={{ color: theme.muted }}>Use</span>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
