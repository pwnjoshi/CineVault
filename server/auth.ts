import { Request, Response, NextFunction } from 'express';
import { getAuth, verifyToken } from '@clerk/express';
import * as crypto from 'crypto';

/**
 * CineVault Studio Role-Based Access Control (RBAC) & Authentication Service
 */

export type UserRole = 'LEAD_EDITOR' | 'ARCHIVAL_RESEARCHER' | 'LEGAL_COUNSEL' | 'STUDIO_ADMIN';

export interface UserSession {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  roleTitle: string;
  avatar: string;
  gcpProject: string;
  studioUnit: string;
  token: string;
  createdAt: number;
}

export const PRESET_USERS: Record<string, Omit<UserSession, 'token' | 'createdAt'>> = {
  'editor@cinevault.studio': {
    id: 'usr_editor_01',
    email: 'editor@cinevault.studio',
    name: 'Lead Film Editor',
    role: 'LEAD_EDITOR',
    roleTitle: 'Lead Film Editor',
    avatar: 'LE',
    gcpProject: process.env.GOOGLE_CLOUD_PROJECT_ID || '',
    studioUnit: 'Production Unit'
  },
  'legal@cinevault.studio': {
    id: 'usr_legal_02',
    email: 'legal@cinevault.studio',
    name: 'Sarah Vance, Esq.',
    role: 'LEGAL_COUNSEL',
    roleTitle: 'Production Legal Counsel & E&O Underwriter',
    avatar: 'SV',
    gcpProject: process.env.GOOGLE_CLOUD_PROJECT_ID || '',
    studioUnit: 'Studio Clearance Dept'
  },
  'research@cinevault.studio': {
    id: 'usr_research_03',
    email: 'research@cinevault.studio',
    name: 'Marcus Kane',
    role: 'ARCHIVAL_RESEARCHER',
    roleTitle: 'Senior Archival Researcher',
    avatar: 'MK',
    gcpProject: process.env.GOOGLE_CLOUD_PROJECT_ID || '',
    studioUnit: 'Historical Asset Vault'
  },
  'admin@cinevault.studio': {
    id: 'usr_admin_04',
    email: 'admin@cinevault.studio',
    name: 'Studio Administrator',
    role: 'STUDIO_ADMIN',
    roleTitle: 'Studio Technical Administrator',
    avatar: 'SA',
    gcpProject: process.env.GOOGLE_CLOUD_PROJECT_ID || '',
    studioUnit: 'Executive Studio Board'
  }
};

const activeSessions = new Map<string, UserSession>();
const studioApiKeys = new Map<string, Omit<UserSession, 'token' | 'createdAt'>>();
const sseTickets = new Map<string, { user: UserSession; expiresAt: number }>();

const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const SSE_TICKET_TTL_MS = 60 * 1000;

export function createSession(userBase: Omit<UserSession, 'token' | 'createdAt'>): UserSession {
  const token = 'rf_sess_' + crypto.randomBytes(24).toString('hex');
  const session: UserSession = {
    ...userBase,
    token,
    createdAt: Date.now()
  };
  activeSessions.set(token, session);
  return session;
}

export function getSessionByToken(token: string): UserSession | null {
  if (!token) return null;
  const cleanToken = token.replace(/^Bearer\s+/i, '').trim();
  const session = activeSessions.get(cleanToken);
  if (!session) return null;
  if (Date.now() - session.createdAt > SESSION_TTL_MS) {
    activeSessions.delete(cleanToken);
    return null;
  }
  return session;
}

export function revokeSession(token: string): boolean {
  if (!token) return false;
  const cleanToken = token.replace(/^Bearer\s+/i, '').trim();
  return activeSessions.delete(cleanToken);
}

export function createStudioApiKey(user: UserSession): string {
  const key = 'cv_key_' + crypto.randomBytes(24).toString('hex');
  studioApiKeys.set(key, {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    roleTitle: user.roleTitle,
    avatar: user.avatar,
    gcpProject: user.gcpProject,
    studioUnit: user.studioUnit
  });
  return key;
}

export function createSseTicket(user: UserSession): string {
  const ticket = 'sse_' + crypto.randomBytes(20).toString('hex');
  sseTickets.set(ticket, { user, expiresAt: Date.now() + SSE_TICKET_TTL_MS });
  return ticket;
}

export function consumeSseTicket(ticket: string): UserSession | null {
  if (!ticket) return null;
  const entry = sseTickets.get(ticket);
  sseTickets.delete(ticket);
  if (!entry || Date.now() > entry.expiresAt) return null;
  return entry.user;
}

const ROLE_HIERARCHY: Record<UserRole, number> = {
  'ARCHIVAL_RESEARCHER': 1,
  'LEAD_EDITOR': 2,
  'LEGAL_COUNSEL': 3,
  'STUDIO_ADMIN': 4
};

export function hasPermission(userRole: UserRole, requiredRole: UserRole): boolean {
  return (ROLE_HIERARCHY[userRole] || 0) >= (ROLE_HIERARCHY[requiredRole] || 0);
}

function buildClerkUserSession(userId: string, claims?: Record<string, any>): UserSession {
  const rawRole = (claims?.metadata as any)?.role || (claims?.publicMetadata as any)?.role || 'LEAD_EDITOR';
  const validRole: UserRole =
    rawRole === 'LEGAL_COUNSEL' || rawRole === 'STUDIO_ADMIN' || rawRole === 'ARCHIVAL_RESEARCHER'
      ? rawRole
      : 'LEAD_EDITOR';
  return {
    id: userId,
    email: typeof claims?.email === 'string' ? claims.email : 'member@cinevault.studio',
    name: typeof claims?.name === 'string' ? claims.name : 'Studio Member',
    role: validRole,
    roleTitle:
      validRole === 'LEGAL_COUNSEL'
        ? 'Production Legal Counsel'
        : validRole === 'STUDIO_ADMIN'
          ? 'Studio Administrator'
          : 'Lead Film Editor',
    avatar: 'CV',
    gcpProject: process.env.GOOGLE_CLOUD_PROJECT_ID || '',
    studioUnit: 'Production Unit',
    token: '',
    createdAt: Date.now()
  };
}

/**
 * Express Middleware: Require Authentication
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  // 1. Check Clerk Middleware context
  try {
    const clerkAuth = getAuth(req);
    if (clerkAuth && clerkAuth.userId) {
      (req as any).user = buildClerkUserSession(clerkAuth.userId, clerkAuth.sessionClaims as any);
      return next();
    }
  } catch {
    // clerkMiddleware not attached or no cookie session; fall through to bearer/key check
  }

  // 2. Check one-time SSE ticket (for EventSource connections without custom headers)
  const sseTicket = typeof req.query.ticket === 'string' ? req.query.ticket : '';
  if (sseTicket) {
    const ticketUser = consumeSseTicket(sseTicket);
    if (ticketUser) {
      (req as any).user = ticketUser;
      return next();
    }
  }

  // 3. Check Authorization Bearer header or X-Studio-Key header
  const authHeader = req.headers.authorization || (req.headers['x-studio-key'] as string);
  if (!authHeader) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized',
      message: 'Authentication required. Please sign in with Clerk or provide a valid Studio API key.'
    });
  }

  const cleanToken = authHeader.replace(/^Bearer\s+/i, '').trim();

  // 4. Check issued Studio API Key
  const apiKeyOwner = studioApiKeys.get(cleanToken);
  if (apiKeyOwner) {
    (req as any).user = { ...apiKeyOwner, token: cleanToken, createdAt: Date.now() };
    return next();
  }

  // 5. Check env-configured static Studio Sync Key (for UXP / headless automation)
  const envSyncKey = process.env.STUDIO_SYNC_KEY;
  if (envSyncKey && envSyncKey.length >= 16 && cleanToken === envSyncKey) {
    (req as any).user = {
      ...PRESET_USERS['editor@cinevault.studio'],
      id: 'usr_studio_sync',
      token: cleanToken,
      createdAt: Date.now()
    };
    return next();
  }

  // 6. Check dev/test activeSessions (rf_sess_*)
  const session = getSessionByToken(cleanToken);
  if (session) {
    (req as any).user = session;
    return next();
  }

  // 7. Verify Clerk Bearer JWT cryptographically
  if (process.env.CLERK_SECRET_KEY) {
    try {
      const verified = await verifyToken(cleanToken, { secretKey: process.env.CLERK_SECRET_KEY });
      if (verified && verified.sub) {
        (req as any).user = buildClerkUserSession(verified.sub, verified as Record<string, any>);
        return next();
      }
    } catch {
      // Invalid JWT
    }
  }

  return res.status(401).json({
    success: false,
    error: 'InvalidSession',
    message: 'Session has expired or token is invalid. Please sign in again.'
  });
}

/**
 * Express Middleware: Require one of the allowed roles (or minimum hierarchy)
 */
export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user: UserSession | undefined = (req as any).user;
    if (!user) {
      return res.status(401).json({ success: false, error: 'Unauthorized' });
    }

    const authorized =
      allowedRoles.includes(user.role) ||
      allowedRoles.some((role) => hasPermission(user.role, role));

    if (!authorized) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden',
        message: `Action requires one of [${allowedRoles.join(', ')}]. Your active role is ${user.role}.`
      });
    }

    next();
  };
}
