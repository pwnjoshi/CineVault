import { Router, Request, Response } from 'express';
import {
  createSession,
  createSseTicket,
  createStudioApiKey,
  revokeSession,
  PRESET_USERS,
  UserRole,
  UserSession,
  requireAuth
} from '../auth';

const router = Router();

function isDevAuthAllowed(): boolean {
  return process.env.DEV_AUTH_BYPASS === 'true' || process.env.NODE_ENV === 'test';
}

/**
 * GET /api/auth/config
 * Returns public Clerk publishable key and auth settings
 */
router.get('/config', (req: Request, res: Response) => {
  res.json({
    success: true,
    clerkPublishableKey: process.env.CLERK_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || '',
    devAuthEnabled: isDevAuthAllowed()
  });
});

/**
 * GET /api/auth/presets
 * Available only in explicit DEV_AUTH_BYPASS=true / test mode
 */
router.get('/presets', (req: Request, res: Response) => {
  if (!isDevAuthAllowed()) {
    return res.status(403).json({
      success: false,
      error: 'DevAuthDisabled',
      message: 'Preset dev accounts are disabled in production.'
    });
  }
  res.json({
    success: true,
    presets: Object.values(PRESET_USERS)
  });
});

/**
 * POST /api/auth/login
 * Gated behind DEV_AUTH_BYPASS=true or NODE_ENV=test
 */
router.post('/login', (req: Request, res: Response) => {
  if (!isDevAuthAllowed()) {
    return res.status(403).json({
      success: false,
      error: 'DevAuthDisabled',
      message: 'Passwordless login is disabled. Sign in via Clerk SSO.'
    });
  }

  const { email, role, sso_provider } = req.body || {};
  let targetUser = email ? PRESET_USERS[email] : undefined;

  if (!targetUser) {
    const name = typeof email === 'string' && email.includes('@') ? email.split('@')[0].replace('.', ' ') : 'Studio Member';
    const userRole: UserRole =
      role === 'LEGAL_COUNSEL' || role === 'STUDIO_ADMIN' || role === 'ARCHIVAL_RESEARCHER'
        ? role
        : 'LEAD_EDITOR';
    const initials =
      name
        .split(' ')
        .map((n: string) => n[0])
        .join('')
        .toUpperCase()
        .substring(0, 2) || 'ED';

    targetUser = {
      id: `usr_${Date.now()}`,
      email: typeof email === 'string' && email ? email : 'editor@cinevault.studio',
      name: name.charAt(0).toUpperCase() + name.slice(1),
      role: userRole,
      roleTitle:
        userRole === 'LEGAL_COUNSEL'
          ? 'Production Legal Counsel'
          : userRole === 'STUDIO_ADMIN'
            ? 'Studio Administrator'
            : 'Lead Film Editor',
      avatar: initials,
      gcpProject: process.env.GOOGLE_CLOUD_PROJECT_ID || '',
      studioUnit: sso_provider ? 'Workspace SSO (Dev)' : 'Production Unit'
    };
  }

  const session = createSession(targetUser);
  res.status(200).json({
    success: true,
    message: `Authenticated as ${session.name} (${session.roleTitle})`,
    token: session.token,
    user: session
  });
});

/**
 * GET /api/auth/me
 * Retrieves the currently authenticated session
 */
router.get('/me', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user;
  res.json({
    success: true,
    authenticated: true,
    user
  });
});

/**
 * POST /api/auth/sse-ticket
 * Mints a short-lived 60s single-use ticket for EventSource /api/live-sync
 */
router.post('/sse-ticket', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as UserSession;
  const ticket = createSseTicket(user);
  res.json({
    success: true,
    ticket,
    expires_in_seconds: 60
  });
});

/**
 * POST /api/auth/studio-key
 * Mints a Studio Sync Key for headless Premiere UXP or MCP clients
 */
router.post('/studio-key', requireAuth, (req: Request, res: Response) => {
  const user = (req as any).user as UserSession;
  const apiKey = createStudioApiKey(user);
  res.json({
    success: true,
    studio_key: apiKey,
    owner_id: user.id
  });
});

/**
 * POST /api/auth/switch-role
 * Gated behind DEV_AUTH_BYPASS=true or NODE_ENV=test
 */
router.post('/switch-role', requireAuth, (req: Request, res: Response) => {
  if (!isDevAuthAllowed()) {
    return res.status(403).json({
      success: false,
      error: 'DevAuthDisabled',
      message: 'Role switching is disabled in production.'
    });
  }

  const { target_role } = req.body || {};
  let presetKey = 'editor@cinevault.studio';
  if (target_role === 'LEGAL_COUNSEL') presetKey = 'legal@cinevault.studio';
  if (target_role === 'ARCHIVAL_RESEARCHER') presetKey = 'research@cinevault.studio';
  if (target_role === 'STUDIO_ADMIN') presetKey = 'admin@cinevault.studio';

  const newPreset = PRESET_USERS[presetKey] || PRESET_USERS['editor@cinevault.studio'];
  const newSession = createSession(newPreset);

  res.json({
    success: true,
    message: `Switched role to ${newSession.roleTitle}`,
    token: newSession.token,
    user: newSession
  });
});

/**
 * POST /api/auth/logout
 * Logs out and invalidates the session token
 */
router.post('/logout', (req: Request, res: Response) => {
  const authHeader = req.headers.authorization;
  if (authHeader) {
    revokeSession(authHeader);
  }
  res.json({
    success: true,
    message: 'Signed out cleanly'
  });
});

export default router;
