import { clerkMiddleware } from '@clerk/express';
import express from 'express';
import cors from 'cors';
import * as path from 'path';
import * as fs from 'fs';
import * as dotenv from 'dotenv';

// Load environment variables from possible locations
const envCandidates = [
  path.join(process.cwd(), '.env.local'),
  path.join(process.cwd(), '.env'),
  path.join(__dirname, '.env.local'),
  path.join(__dirname, '.env'),
  path.join(__dirname, '..', '.env.local'),
  path.join(__dirname, '..', '.env'),
  path.join(__dirname, '..', '..', '.env.local'),
  path.join(__dirname, '..', '..', '.env')
];

for (const envPath of envCandidates) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
  }
}

import searchFootageRouter from './routes/search-footage';
import shortlistRouter from './routes/shortlist';
import monitorRouter from './routes/monitor';
import sampleDataRouter from './routes/sample-data';
import authRouter from './routes/auth';
import scriptRouter from './routes/script-to-timeline';
import imageSearchRouter from './routes/image-search';
import certificateRouter from './routes/certificate';
import audioToTimelineRouter from './routes/audio-to-timeline';
import videoIntelligenceRouter from './routes/video-intelligence';
import lutGeneratorRouter from './routes/lut-generator';
import licensingRouter from './routes/licensing';
import projectsRouter from './routes/projects';
import mcpRouter from './routes/mcp';
import copilotRouter from './routes/copilot';
import mediaProxyRouter from './routes/media-proxy';
import { requireAuth } from './auth';
import { INSTITUTIONAL_VAULTS } from './library-catalog';
import { globalApiLimiter, searchOrchestrationLimiter, mutationLimiter } from './rate-limiter';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Production Security Hardening Headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
});

const clerkPublishableKey = process.env.CLERK_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
if (process.env.CLERK_SECRET_KEY && clerkPublishableKey && clerkPublishableKey.startsWith('pk_')) {
  try {
    app.use('/api', clerkMiddleware({ publishableKey: clerkPublishableKey, secretKey: process.env.CLERK_SECRET_KEY }));
    console.log('[Auth] Clerk Middleware successfully attached to /api');
  } catch (err) {
    console.warn('[Auth] Clerk Middleware initialization skipped:', err);
  }
} else {
  console.log('[Auth] Running in local/API-key authentication mode');
}
const PORT = process.env.PORT || 4000;

// Strict Production CORS Allowlist
const ALLOWED_ORIGINS = [
  'https://cinevault.techsangi.com.np',
  'https://techsangi.com.np',
  'http://localhost:4000',
  'http://127.0.0.1:4000',
  'http://localhost:3000'
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (
      ALLOWED_ORIGINS.includes(origin) ||
      /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin) ||
      /^https:\/\/[a-z0-9-]+\.techsangi\.com\.np$/i.test(origin)
    ) {
      return callback(null, true);
    }
    const corsErr: any = new Error('CORS origin not allowed');
    corsErr.status = 403;
    return callback(corsErr);
  },
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logger
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const safeUrl = req.originalUrl.replace(/([?&](?:token|ticket)=)[^&]+/gi, '$1[REDACTED]');
    console.log(`[HTTP] ${req.method} ${safeUrl} - ${res.statusCode} (${Date.now() - start}ms)`);
  });
  next();
});

import { syncBroadcaster } from './sync-service';

// Apply global rate limiting across all API routes
app.use('/api', globalApiLimiter);

// Server-Sent Events (SSE) Live Sync Pipeline for Premiere Pro & Web Workspaces
app.get('/api/live-sync', requireAuth, (req, res) => {
  syncBroadcaster.handleConnection(req, res);
});

// API Routes with Tiered Rate Limiting, Authentication & Protection
app.use('/api/auth', authRouter);
app.use('/api/search-footage', requireAuth, searchOrchestrationLimiter, searchFootageRouter);
app.use('/api/script-to-timeline', requireAuth, searchOrchestrationLimiter, scriptRouter);
app.use('/api/audio-to-timeline', requireAuth, searchOrchestrationLimiter, audioToTimelineRouter);
app.use('/api/video-intelligence', requireAuth, searchOrchestrationLimiter, videoIntelligenceRouter);
app.use('/api/lut-generator', requireAuth, lutGeneratorRouter);
app.use('/api/licensing', requireAuth, mutationLimiter, licensingRouter);
app.use('/api/image-search', requireAuth, searchOrchestrationLimiter, imageSearchRouter);
app.use('/api/legal-certificate', requireAuth, certificateRouter);
app.use('/api/projects', requireAuth, mutationLimiter, projectsRouter);
app.use('/api/mcp', requireAuth, mcpRouter);
app.use('/api/copilot', requireAuth, searchOrchestrationLimiter, copilotRouter);
app.use('/api/shortlist', requireAuth, mutationLimiter, shortlistRouter);
app.use('/api/monitor', requireAuth, mutationLimiter, monitorRouter);
app.use('/api/media', requireAuth, mediaProxyRouter);
app.use('/api/samples', sampleDataRouter);
app.use('/api', sampleDataRouter); // for /api/status

// Resolve Static Assets Path Helper
function findStaticDir(dirName: string): string {
  const possiblePaths = [
    path.join(__dirname, '..', '..', dirName),
    path.join(__dirname, '..', dirName),
    path.join(process.cwd(), dirName),
    path.join(process.cwd(), '..', dirName),
    path.join(__dirname, dirName)
  ];

  for (const p of possiblePaths) {
    if (fs.existsSync(p) && fs.existsSync(path.join(p, 'index.html'))) {
      return p;
    }
  }

  return path.join(__dirname, '..', dirName);
}

const publicPath = findStaticDir('public');
const premierePanelPath = findStaticDir('premiere-panel');

console.log(`[Static] Public assets resolved to: ${publicPath}`);
console.log(`[Static] Premiere Panel resolved to: ${premierePanelPath}`);

// Favicon Handler
app.get(['/favicon.ico', '/favicon.svg'], (req, res) => {
  const favPath = path.join(publicPath, 'favicon.svg');
  if (fs.existsSync(favPath)) {
    res.setHeader('Content-Type', 'image/svg+xml');
    return res.sendFile(favPath);
  }
  return res.status(204).end();
});

// Serve Premiere Panel static files (no-cache so edits always show immediately)
app.use('/premiere', express.static(premierePanelPath, {
  setHeaders: (res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }
}));

// Serve Public static assets (no-cache)
app.use(express.static(publicPath, {
  setHeaders: (res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }
}));

// Health check endpoints (both /health and /api/health for panel compat)
app.get(['/health', '/api/health'], (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'CineVault Studio',
    version: '2.0.0',
    vaults_count: INSTITUTIONAL_VAULTS.length,
    mcp_tools_count: 12,
    uptime_seconds: Math.round(process.uptime()),
    time: new Date().toISOString()
  });
});

// Catch-all for API 404
app.all('/api/*', (req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// Root & Dashboard redirect or status
app.get(['/', '/dashboard'], (req, res) => {
  res.status(200).json({
    service: 'CineVault Studio API & Agent Engine',
    frontend: 'Next.js App Router',
    status: 'online',
    version: '1.0.0',
    endpoints: {
      health: '/api/health',
      search: '/api/search-footage',
      script: '/api/script-to-timeline',
      shortlist: '/api/shortlist',
      premiere: '/premiere/'
    }
  });
});

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  const status = err?.status || 500;
  if (status >= 500) {
    console.error('[Unhandled Error]:', err);
  }
  res.status(status).json({
    error: status === 403 ? 'Forbidden' : 'Internal Server Error',
    message: err.message || 'An unexpected error occurred'
  });
});

// Start server when running standalone (not under Vercel serverless)
if (process.env.NODE_ENV !== 'test' && !process.env.VERCEL) {
  app.listen(PORT, () => {
    const hasParallelKey = !!(process.env.PARALLEL_API_KEY && process.env.PARALLEL_API_KEY.trim().length > 5);
    const gcpProject = process.env.GOOGLE_CLOUD_PROJECT_ID || 'not-configured';

    console.log(`
=====================================================
[CINEVAULT STUDIO SERVER RUNNING ON PORT ${PORT}]
=====================================================
Web Dashboard:      http://localhost:${PORT}/
API Base:           http://localhost:${PORT}/api
Premiere Panel:     http://localhost:${PORT}/premiere
Parallel API Key:   ${hasParallelKey ? 'CONFIGURED (' + process.env.PARALLEL_API_KEY!.substring(0, 4) + '...)' : 'ACTIVE (Live Sandbox + Fallback Heuristics)'}
GCP Project:        ${gcpProject} (Google Cloud Vertex AI Ready)
=====================================================
`);
  });
}

export default app;