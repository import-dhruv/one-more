import { createApp } from '../src/server/app.ts';

// Vercel Serverless Function: handles every /api/* request with the same
// Express app used locally. Static files are served directly by Vercel.
export default createApp();
