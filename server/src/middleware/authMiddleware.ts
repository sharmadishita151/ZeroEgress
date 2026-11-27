import { Request, Response, NextFunction } from 'express';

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
 * Local / Autonomous Auth Middleware
 * Requires no Supabase or external authentication service.
 * Supports guest sessions and token-identified client workbench runs.
 */
export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    req.user = {
      id: token.startsWith('user-') ? token : '00000000-0000-0000-0000-000000000001',
      email: 'user@zeroegress.local',
    };
  } else {
    req.user = {
      id: '00000000-0000-0000-0000-000000000001',
      email: 'guest@zeroegress.local',
    };
  }
  next();
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  return requireAuth(req, _res, next);
}
