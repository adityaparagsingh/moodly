import jwt from 'jsonwebtoken';
import { Response } from 'express';
import { env } from '../config/env.js';

export function signToken(userId: string) {
  return jwt.sign({ userId }, env.JWT_SECRET as jwt.Secret, { expiresIn: env.JWT_EXPIRES_IN as any });
}

function cookieOpts() {
  const isProd = env.NODE_ENV === 'production';
  // Use secure+none for https tunnel/public deployments; localhost http still works in modern browsers for local dev when not secure.
  const crossSite = isProd || process.env.PUBLIC_TUNNEL === 'true';
  return {
    httpOnly: true,
    secure: crossSite,
    sameSite: (crossSite ? 'none' : 'lax') as 'none' | 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}

export function setAuthCookie(res: Response, token: string) {
  res.cookie(env.COOKIE_NAME, token, cookieOpts());
}

export function clearAuthCookie(res: Response) {
  const opts = cookieOpts();
  res.clearCookie(env.COOKIE_NAME, { httpOnly: opts.httpOnly, secure: opts.secure, sameSite: opts.sameSite, path: opts.path });
}
