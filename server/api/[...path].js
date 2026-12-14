import { app } from '../src/app.js';

// Vercel invokes this handler for every /api/* request.
// Keep src/index.js as the local development entry point (npm run dev/start).
export default function handler(req, res) {
  return app(req, res);
}
