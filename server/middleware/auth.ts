import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { User, IUser, UserRole } from '../models/index.ts';

const ACCESS_SECRET =
  process.env.JWT_ACCESS_SECRET || 'trimaan-dev-access-secret-change-in-production';
const REFRESH_SECRET =
  process.env.JWT_REFRESH_SECRET || 'trimaan-dev-refresh-secret-change-in-production';

export interface AuthPayload {
  userId: string;
  role: UserRole;
  email: string;
}

export interface AuthedRequest extends Request {
  user?: IUser;
  auth?: AuthPayload;
}

export function signAccessToken(payload: AuthPayload): string {
  return jwt.sign(payload, ACCESS_SECRET, { expiresIn: '2h' });
}

export function signRefreshToken(payload: AuthPayload): string {
  return jwt.sign(payload, REFRESH_SECRET, { expiresIn: '7d' });
}

export function verifyRefreshToken(token: string): AuthPayload {
  return jwt.verify(token, REFRESH_SECRET) as AuthPayload;
}

export async function optionalAuth(
  req: AuthedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    next();
    return;
  }

  try {
    const token = header.slice(7);
    const decoded = jwt.verify(token, ACCESS_SECRET) as AuthPayload;
    const user = await User.findById(decoded.userId);
    if (user && user.isActive && !user.isSuspended) {
      req.user = user;
      req.auth = decoded;
    }
  } catch {
    // ignore invalid optional token
  }
  next();
}

export async function requireAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please log in.' });
    return;
  }

  try {
    const token = header.slice(7);
    const decoded = jwt.verify(token, ACCESS_SECRET) as AuthPayload;
    const user = await User.findById(decoded.userId);
    if (!user) {
      res.status(401).json({ error: 'Account not found.' });
      return;
    }
    if (!user.isActive || user.isSuspended) {
      res.status(403).json({ error: 'Account is deactivated or suspended.' });
      return;
    }
    req.user = user;
    req.auth = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Session expired or invalid token.' });
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ error: 'You do not have permission to access this resource.' });
      return;
    }
    next();
  };
}
