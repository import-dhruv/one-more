import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';

// Firebase Admin is optional. Anonymous play works without it; set
// FIREBASE_PROJECT_ID (or GOOGLE_CLOUD_PROJECT) to enable Google ID-token
// verification on the server.
const projectId =
  process.env['FIREBASE_PROJECT_ID'] ||
  process.env['GOOGLE_CLOUD_PROJECT'] ||
  process.env['GCLOUD_PROJECT'];

export const adminAuth: Auth | null = projectId
  ? getAuth(getApps().length ? getApp() : initializeApp({ projectId }))
  : null;
