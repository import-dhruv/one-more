import { useCallback, useEffect, useState } from 'react';
import { Check, RefreshCw, X } from 'lucide-react';
import { motion } from 'motion/react';
import {
  fetchLeaderboard,
  saveNickname,
  syncGoogleAccount,
  type LeaderboardResponse,
  type PlayerState,
} from '../lib/api.ts';
import { getFirebaseAuth, logOut, signInWithGoogle } from '../lib/firebase.ts';
import { isFirebaseConfigured } from '../lib/firebase-config.ts';
import type { ThemeDef } from '../shared/game.ts';

interface LeaderboardModalProps {
  theme: ThemeDef;
  player: PlayerState | null;
  displayedClicks: number;
  onClose: () => void;
  onPlayerUpdated: (player: PlayerState) => void;
}

export function LeaderboardModal({
  theme,
  player,
  displayedClicks,
  onClose,
  onPlayerUpdated,
}: LeaderboardModalProps) {
  const [data, setData] = useState<LeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(player?.nickname ?? 'Anonymous');
  const [savingName, setSavingName] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);

  useEffect(() => {
    setNameInput(player?.nickname ?? 'Anonymous');
  }, [player?.nickname]);

  useEffect(() => {
    let cancelled = false;
    void getFirebaseAuth().then((auth) => {
      if (!cancelled && auth?.currentUser) {
        setSignedInEmail(auth.currentUser.email ?? null);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchLeaderboard();
      setData(result);
      if (result.currentPlayer) {
        onPlayerUpdated(result.currentPlayer);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load leaderboard.');
    } finally {
      setLoading(false);
    }
  }, [onPlayerUpdated]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSaveNickname = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    setSavingName(true);
    setAuthNotice(null);
    try {
      const updated = await saveNickname(trimmed);
      onPlayerUpdated(updated);
      setEditingName(false);
      await load();
    } catch (err: unknown) {
      setAuthNotice(err instanceof Error ? err.message : 'Could not update nickname.');
    } finally {
      setSavingName(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setAuthNotice(null);
    try {
      const cred = await signInWithGoogle();
      setSignedInEmail(cred.user.email ?? null);
      const synced = await syncGoogleAccount();
      onPlayerUpdated(synced);
      setAuthNotice('Progress linked to your Google account.');
      await load();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthNotice('Could not complete Google sign-in.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    setAuthNotice(null);
    try {
      await logOut();
      setSignedInEmail(null);
      setAuthNotice('Signed out. Anonymous local play remains active.');
    } finally {
      setAuthBusy(false);
    }
  };

  const activePlayer = data?.currentPlayer ?? player;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      style={{ backgroundColor: theme.isDark ? 'rgba(0, 0, 0, 0.72)' : 'rgba(17, 17, 17, 0.36)' }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Global Leaderboard"
    >
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.985 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="flex max-h-[84vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl"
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
            <h2 className="text-base font-semibold tracking-tight">Leaderboard</h2>
            <p className="mt-0.5 text-xs" style={{ color: theme.muted }}>
              {data ? `${data.totalPlayers.toLocaleString()} active players` : 'Global verified totals'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void load()}
              aria-label="Refresh leaderboard"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg transition-opacity hover:opacity-70"
              style={{ color: theme.muted }}
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close leaderboard"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg transition-opacity hover:opacity-70"
              style={{ color: theme.muted }}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Current player identity & optional Google sync */}
        <div
          className="px-6 py-4"
          style={{ borderBottom: `1px solid ${theme.border}` }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              {editingName ? (
                <form onSubmit={handleSaveNickname} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    maxLength={24}
                    autoFocus
                    aria-label="Nickname"
                    className="w-44 rounded-lg px-3 py-1.5 text-sm outline-none"
                    style={{
                      backgroundColor: theme.bg,
                      color: theme.text,
                      border: `1px solid ${theme.border}`,
                    }}
                  />
                  <button
                    type="submit"
                    disabled={savingName}
                    className="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-opacity hover:opacity-85 disabled:opacity-50"
                    style={{
                      backgroundColor: theme.buttonBg,
                      color: theme.buttonText,
                    }}
                  >
                    {savingName ? 'Saving...' : 'Save'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingName(false);
                      setNameInput(activePlayer?.nickname ?? 'Anonymous');
                    }}
                    className="cursor-pointer px-2 py-1.5 text-xs whitespace-nowrap transition-opacity hover:opacity-70"
                    style={{ color: theme.muted }}
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-2 text-sm">
                  <span className="font-counter font-semibold" style={{ color: theme.accent }}>
                    #{activePlayer ? activePlayer.rank.toLocaleString() : '—'}
                  </span>
                  <span className="truncate font-medium">
                    {activePlayer?.nickname ?? 'Anonymous'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditingName(true)}
                    className="cursor-pointer text-xs underline underline-offset-4 whitespace-nowrap transition-opacity hover:opacity-70"
                    style={{ color: theme.muted }}
                  >
                    Rename
                  </button>
                </div>
              )}
              <div className="mt-1 flex items-center gap-2 text-xs" style={{ color: theme.muted }}>
                <span className="font-counter">{displayedClicks.toLocaleString()} clicks</span>
                <span aria-hidden="true">·</span>
                <span>{activePlayer?.highestMilestone ?? 'None'}</span>
              </div>
            </div>

            {isFirebaseConfigured && (
              <div className="shrink-0">
                {signedInEmail ? (
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => void handleSignOut()}
                    className="cursor-pointer text-xs underline underline-offset-4 whitespace-nowrap transition-opacity hover:opacity-70 disabled:opacity-50"
                    style={{ color: theme.muted }}
                  >
                    Sign out
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={() => void handleGoogleSignIn()}
                    className="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-opacity hover:opacity-80 disabled:opacity-50"
                    style={{
                      border: `1px solid ${theme.border}`,
                      color: theme.text,
                    }}
                  >
                    {authBusy ? 'Syncing...' : 'Sync with Google'}
                  </button>
                )}
              </div>
            )}
          </div>

          {authNotice && (
            <p className="mt-2.5 text-xs" style={{ color: theme.muted }}>
              {authNotice}
            </p>
          )}
        </div>

        {/* Rankings table */}
        <div className="flex-1 overflow-y-auto px-6 py-3">
          {loading && !data ? (
            <div className="py-12 text-center text-sm" style={{ color: theme.muted }}>
              Loading rankings...
            </div>
          ) : error ? (
            <div className="py-12 text-center">
              <p className="text-sm" style={{ color: theme.muted }}>
                {error}
              </p>
              <button
                type="button"
                onClick={() => void load()}
                className="mt-3 cursor-pointer text-xs font-medium underline underline-offset-4"
                style={{ color: theme.text }}
              >
                Try again
              </button>
            </div>
          ) : data && data.entries.length === 0 ? (
            <div className="py-12 text-center text-sm" style={{ color: theme.muted }}>
              No clicks recorded yet. Be the first on the board.
            </div>
          ) : (
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr
                  className="text-xs font-medium"
                  style={{
                    color: theme.muted,
                    borderBottom: `1px solid ${theme.border}`,
                  }}
                >
                  <th className="py-2.5 pr-3 font-medium">Rank</th>
                  <th className="py-2.5 pr-3 font-medium">Player</th>
                  <th className="hidden py-2.5 pr-3 font-medium sm:table-cell">Milestone</th>
                  <th className="py-2.5 text-right font-medium">Clicks</th>
                </tr>
              </thead>
              <tbody>
                {data?.entries.map((entry) => (
                  <tr
                    key={`${entry.rank}-${entry.nickname}`}
                    style={{
                      borderBottom: `1px solid ${theme.border}`,
                      backgroundColor: entry.isCurrentPlayer
                        ? theme.isDark
                          ? 'rgba(255,255,255,0.04)'
                          : 'rgba(17,17,17,0.035)'
                        : 'transparent',
                    }}
                  >
                    <td
                      className="font-counter py-3 pr-3 text-xs font-medium"
                      style={{
                        color: entry.rank <= 3 || entry.isCurrentPlayer ? theme.accent : theme.muted,
                      }}
                    >
                      #{entry.rank}
                    </td>
                    <td className="max-w-[160px] truncate py-3 pr-3 font-medium">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="truncate">{entry.nickname}</span>
                        {entry.isVerified && (
                          <Check
                            className="h-3 w-3 shrink-0"
                            style={{ color: theme.muted }}
                            aria-label="Verified Google account"
                          />
                        )}
                      </span>
                    </td>
                    <td
                      className="hidden py-3 pr-3 text-xs sm:table-cell"
                      style={{ color: theme.muted }}
                    >
                      {entry.highestMilestone}
                    </td>
                    <td className="font-counter py-3 text-right text-sm font-medium">
                      {entry.clicks.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </motion.div>
    </div>
  );
}
