import type { Auth } from 'firebase-admin/auth';

// Firebase Admin is optional. Anonymous play works without it; set
// FIREBASE_PROJECT_ID (or GOOGLE_CLOUD_PROJECT) to enable Google ID-token
// verification on the server.
//
// The SDK is imported dynamically so that deployments without Firebase never
// load firebase-admin (whose jose/jwks-rsa dependency chain is ESM-only and
// breaks when bundled as CommonJS by serverless runtimes).
let cached: Promise<Auth | null> | null = null;

export function getAdminAuth(): Promise<Auth | null> {
  if (!cached) {
    cached = (async () => {
      const projectId =
        process.env['FIREBASE_PROJECT_ID'] ||
        process.env['GOOGLE_CLOUD_PROJECT'] ||
        process.env['GCLOUD_PROJECT'];

      if (!projectId) return null;

      const { initializeApp, getApps, getApp } = await import('firebase-admin/app');
      const { getAuth } = await import('firebase-admin/auth');
      return getAuth(getApps().length ? getApp() : initializeApp({ projectId }));
    })();
  }
  return cached;
}
