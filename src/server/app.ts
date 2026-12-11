import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response, type NextFunction } from 'express';
import {
  createAnonymousPlayer,
  getGlobalLeaderboard,
  getPlayerByFirebaseUid,
  getVerifiedPlayer,
  resetPlayerProgress,
  submitVerifiedClickBatch,
  syncFirebaseUserWithPlayer,
  updatePlayerNickname,
} from '../db/players.ts';
import { optionalAuth, requireAuth, type AuthRequest } from '../middleware/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SESSION_COOKIE = 'om_session';
const ONE_YEAR_SEC = 60 * 60 * 24 * 365;
const FALLBACK_SIGNING_KEY = crypto.randomBytes(32).toString('hex');

function getSigningKey(): string {
  return process.env['SESSION_SECRET'] || FALLBACK_SIGNING_KEY;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        cookies[key] = decodeURIComponent(val);
      } catch {
        cookies[key] = val;
      }
    }
  }
  return cookies;
}

function formatSessionToken(playerId: string, secret: string): string {
  const sig = crypto
    .createHmac('sha256', getSigningKey())
    .update(`${playerId}.${secret}`)
    .digest('hex')
    .slice(0, 16);
  return `${playerId}.${secret}.${sig}`;
}

function parseSessionToken(token: string | undefined): { playerId: string; secret: string } | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length < 2) return null;
  const playerId = parts[0];
  const secret = parts[1];
  if (!playerId || !secret || playerId.length > 64 || secret.length !== 64) {
    return null;
  }
  return { playerId, secret };
}

function isSecureRequest(req: Request): boolean {
  if (req.secure) return true;
  const proto = req.headers['x-forwarded-proto'];
  const forwarded = Array.isArray(proto) ? proto[0] : proto;
  return forwarded === 'https';
}

function setSessionCookie(req: Request, res: Response, playerId: string, secret: string): void {
  const value = formatSessionToken(playerId, secret);
  const attributes = [
    `${SESSION_COOKIE}=${encodeURIComponent(value)}`,
    'Path=/',
    `Max-Age=${ONE_YEAR_SEC}`,
    'HttpOnly',
  ];

  // Partitioned/None cookies require HTTPS. Plain HTTP (local development)
  // must use SameSite=Lax or browsers silently drop the session cookie.
  if (isSecureRequest(req)) {
    attributes.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attributes.push('SameSite=Lax');
  }

  res.setHeader('Set-Cookie', attributes.join('; '));
}

function extractSessionCreds(req: Request): { playerId: string; secret: string } | null {
  const cookies = parseCookies(req.headers.cookie);
  const fromCookie = parseSessionToken(cookies[SESSION_COOKIE]);
  if (fromCookie) return fromCookie;

  const headerToken = req.headers['x-player-session'];
  if (typeof headerToken === 'string') {
    return parseSessionToken(headerToken);
  }
  return null;
}

function verifyMutationCsrf(req: Request, res: Response, next: NextFunction): void {
  const customHeader = req.headers['x-requested-with'];
  if (customHeader === 'ONE-MORE') {
    next();
    return;
  }

  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost === host) {
        next();
        return;
      }
    } catch {
      // Invalid origin falls through to 403
    }
  }

  res.status(403).json({ error: 'Forbidden request origin.' });
}

async function resolveAuthenticatedPlayer(req: AuthRequest) {
  if (req.user) {
    const linked = await getPlayerByFirebaseUid(req.user.uid);
    if (linked) return linked;
  }

  const creds = extractSessionCreds(req);
  if (!creds) return null;
  return getVerifiedPlayer(creds.playerId, creds.secret);
}

export function createApp(): express.Express {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  // Initialize or resume persistent anonymous (or Google-linked) player session
  app.post('/api/player/session', verifyMutationCsrf, optionalAuth, async (req: AuthRequest, res) => {
    try {
      if (req.user) {
        const creds = extractSessionCreds(req);
        const synced = await syncFirebaseUserWithPlayer(
          req.user.uid,
          req.user.email ?? '',
          req.user.name,
          creds,
        );
        setSessionCookie(req, res, synced.player.id, synced.secret);
        res.json({
          player: synced.player,
          ephemeralSession: formatSessionToken(synced.player.id, synced.secret),
        });
        return;
      }

      const creds = extractSessionCreds(req);
      if (creds) {
        const existing = await getVerifiedPlayer(creds.playerId, creds.secret);
        if (existing) {
          setSessionCookie(req, res, creds.playerId, creds.secret);
          res.json({
            player: existing,
            ephemeralSession: formatSessionToken(creds.playerId, creds.secret),
          });
          return;
        }
      }

      const created = await createAnonymousPlayer();
      setSessionCookie(req, res, created.player.id, created.secret);
      res.status(201).json({
        player: created.player,
        ephemeralSession: formatSessionToken(created.player.id, created.secret),
      });
    } catch (error: unknown) {
      console.error('Session initialization failed:', error);
      const message = error instanceof Error ? error.message : 'Failed to initialize session';
      res.status(500).json({ error: message });
    }
  });

  // Explicitly sync Firebase Google user to Cloud SQL player record
  app.post('/api/auth/sync', verifyMutationCsrf, requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email ?? '';
      const displayName = req.user!.name;
      const creds = extractSessionCreds(req);

      const synced = await syncFirebaseUserWithPlayer(uid, email, displayName, creds);
      setSessionCookie(req, res, synced.player.id, synced.secret);
      res.json({
        player: synced.player,
        ephemeralSession: formatSessionToken(synced.player.id, synced.secret),
      });
    } catch (error: unknown) {
      console.error('Auth sync failed:', error);
      const message = error instanceof Error ? error.message : 'Failed to sync account';
      res.status(500).json({ error: message });
    }
  });

  // Submit verified click batch (server validates cadence, wall-clock rate, and idempotency)
  app.post('/api/player/clicks', verifyMutationCsrf, optionalAuth, async (req: AuthRequest, res) => {
    try {
      const player = await resolveAuthenticatedPlayer(req);
      if (!player) {
        res.status(401).json({ error: 'Active player session required.' });
        return;
      }

      const body = req.body as { batchId?: unknown; intervals?: unknown };
      if (typeof body.batchId !== 'string' || body.batchId.trim().length < 8 || body.batchId.length > 80) {
        res.status(400).json({ error: 'Invalid batchId.' });
        return;
      }

      if (!Array.isArray(body.intervals) || body.intervals.length === 0 || body.intervals.length > 150) {
        res.status(400).json({ error: 'Invalid click batch size.' });
        return;
      }

      const intervals: number[] = [];
      for (const value of body.intervals) {
        if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 3_600_000) {
          res.status(400).json({ error: 'Invalid click timing interval.' });
          return;
        }
        intervals.push(value);
      }

      const result = await submitVerifiedClickBatch(player.id, body.batchId.trim(), intervals);
      res.json(result);
    } catch (error: unknown) {
      console.error('Click batch submission failed:', error);
      const message = error instanceof Error ? error.message : 'Failed to save clicks';
      res.status(500).json({ error: message });
    }
  });

  // Update optional player nickname
  app.patch('/api/player/nickname', verifyMutationCsrf, optionalAuth, async (req: AuthRequest, res) => {
    try {
      const player = await resolveAuthenticatedPlayer(req);
      if (!player) {
        res.status(401).json({ error: 'Active player session required.' });
        return;
      }

      const body = req.body as { nickname?: unknown };
      if (typeof body.nickname !== 'string') {
        res.status(400).json({ error: 'Nickname must be text.' });
        return;
      }

      const updated = await updatePlayerNickname(player.id, body.nickname);
      res.json({ player: updated });
    } catch (error: unknown) {
      console.error('Nickname update failed:', error);
      const message = error instanceof Error ? error.message : 'Failed to update nickname';
      res.status(500).json({ error: message });
    }
  });

  // Reset player progress (requires explicit confirmation string)
  app.post('/api/player/reset', verifyMutationCsrf, optionalAuth, async (req: AuthRequest, res) => {
    try {
      const player = await resolveAuthenticatedPlayer(req);
      if (!player) {
        res.status(401).json({ error: 'Active player session required.' });
        return;
      }

      const body = req.body as { confirm?: unknown };
      if (body.confirm !== 'RESET_ONE_MORE') {
        res.status(400).json({ error: 'Explicit reset confirmation required.' });
        return;
      }

      const reset = await resetPlayerProgress(player.id);
      res.json({ player: reset });
    } catch (error: unknown) {
      console.error('Progress reset failed:', error);
      const message = error instanceof Error ? error.message : 'Failed to reset progress';
      res.status(500).json({ error: message });
    }
  });

  // Public global leaderboard
  app.get('/api/leaderboard', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const player = await resolveAuthenticatedPlayer(req);
      const data = await getGlobalLeaderboard(player?.id ?? null, 50);
      res.json(data);
    } catch (error: unknown) {
      console.error('Leaderboard fetch failed:', error);
      const message = error instanceof Error ? error.message : 'Failed to load leaderboard';
      res.status(500).json({ error: message });
    }
  });

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Unknown API routes return JSON, not the HTML 404 page.
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  // On Vercel the static files are served by the platform; the function only
  // handles /api/* traffic. Locally (npm start) Express serves the Vite build.
  if (process.env['NODE_ENV'] === 'production' && !process.env['VERCEL']) {
    const distPath = path.resolve(__dirname, '../../dist');
    // `/journal` is a file, but `/journal/<slug>` is a directory. Serve the
    // hub explicitly so Express does not redirect to `/journal/`.
    app.get('/journal', (_req, res) => {
      res.sendFile(path.join(distPath, 'journal.html'));
    });
    app.use(express.static(distPath, { extensions: ['html'] }));
    app.use((_req, res) => {
      res.status(404).sendFile(path.join(distPath, '404.html'));
    });
  }

  return app;
}
