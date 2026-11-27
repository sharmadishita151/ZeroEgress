import { Request, Response, NextFunction } from 'express';
import { supabaseAdmin, isSupabaseConfigured } from '../lib/supabaseAdmin.js';

export interface AuthenticatedUser {
  id: string;
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

/**
 * Auth Middleware
 * Verifies Supabase JWT token from Authorization: Bearer <token>.
 * If Supabase is unconfigured or token is a local guest token, provides safe guest user fallback.
 */
export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    // If Supabase is not configured, permit guest mode seamlessly
    if (!isSupabaseConfigured) {
      req.user = { id: '00000000-0000-0000-0000-000000000001', email: 'guest@ciphervault.local' };
      return next();
    }

    res.status(401).json({
      error: 'UNAUTHORIZED',
      message: 'Authentication required. Missing Bearer token.',
    });
    return;
  }

  const token = authHeader.split(' ')[1];

  // Handle local guest test token
  if (token === 'guest-token' || !isSupabaseConfigured) {
    req.user = { id: '00000000-0000-0000-0000-000000000001', email: 'guest@ciphervault.local' };
    return next();
  }

  try {
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data.user) {
      res.status(401).json({
        error: 'INVALID_TOKEN',
        message: 'Supplied auth token is invalid or expired.',
      });
      return;
    }

    req.user = {
      id: data.user.id,
      email: data.user.email || 'user@example.com',
    };
    next();
  } catch (err: any) {
    res.status(500).json({
      error: 'AUTH_SERVICE_ERROR',
      message: err.message || 'Internal error verifying auth token.',
    });
  }
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.split(' ')[1];
  if (token === 'guest-token' || !isSupabaseConfigured) {
    req.user = { id: '00000000-0000-0000-0000-000000000001', email: 'guest@ciphervault.local' };
    return next();
  }

  supabaseAdmin.auth.getUser(token)
    .then(({ data }: { data: any }) => {
      if (data?.user) {
        req.user = {
          id: data.user.id,
          email: data.user.email || 'user@example.com',
        };
      }
      next();
    })
    .catch(() => next());
}
