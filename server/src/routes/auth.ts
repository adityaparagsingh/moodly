import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { signToken, setAuthCookie, clearAuthCookie } from '../utils/authToken.js';
import { requireAuth, AuthRequest } from '../middleware/auth.js';

const router = Router();

const registerSchema = z.object({
  fullName: z.string().min(2).max(80),
  username: z.string().min(3).max(30).regex(/^[a-z0-9_\.]+$/, 'Username can contain lowercase letters, numbers, _ and .'),
  email: z.string().email(),
  password: z.string().min(8).max(100),
});

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const data = registerSchema.parse(req.body);
    const email = data.email.toLowerCase();
    const username = data.username.toLowerCase();
    const existing = await User.findOne({ $or: [{ email }, { username }] });
    if (existing) {
      if (existing.email === email) throw new AppError('Email is already in use', 409);
      throw new AppError('Username is already taken', 409);
    }
    const passwordHash = await bcrypt.hash(data.password, 12);
    const user = await User.create({
      fullName: data.fullName,
      username,
      email,
      passwordHash,
      displayName: data.fullName,
    });
    const token = signToken(user._id.toString());
    setAuthCookie(res, token);
    res.status(201).json({ user: sanitizeUser(user) });
  })
);

const loginSchema = z.object({
  identifier: z.string().min(1),
  password: z.string().min(1),
});

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { identifier, password } = loginSchema.parse(req.body);
    const ident = identifier.toLowerCase().trim();
    const user = await User.findOne({ $or: [{ email: ident }, { username: ident }] });
    if (!user) throw new AppError('Invalid credentials', 401);
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw new AppError('Invalid credentials', 401);
    const token = signToken(user._id.toString());
    setAuthCookie(res, token);
    res.json({ user: sanitizeUser(user) });
  })
);

router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req: AuthRequest, res) => {
    const user = await User.findById(req.userId);
    if (!user) throw new AppError('User not found', 404);
    res.json({ user: sanitizeUser(user) });
  })
);

const profileSchema = z.object({
  displayName: z.string().min(1).max(50).optional(),
  bio: z.string().max(280).optional(),
  avatarUrl: z.string().url().or(z.literal('')).optional(),
  dateOfBirth: z.string().nullable().optional(),
  hobbies: z.array(z.string().max(40)).max(20).optional(),
  favoriteColor: z.string().max(40).optional(),
  favoriteMusic: z.string().max(80).optional(),
  favoriteFood: z.string().max(80).optional(),
  favoriteMovie: z.string().max(80).optional(),
  otherInterests: z.string().max(280).optional(),
  timezone: z.string().max(60).optional(),
  profileCompleted: z.boolean().optional(),
});

router.patch(
  '/me',
  requireAuth,
  asyncHandler(async (req: AuthRequest, res) => {
    const data = profileSchema.parse(req.body);
    const update: Record<string, unknown> = { ...data };
    if (data.dateOfBirth) update.dateOfBirth = new Date(data.dateOfBirth);
    if (data.dateOfBirth === null) update.dateOfBirth = null;
    const user = await User.findByIdAndUpdate(req.userId, update, { new: true });
    if (!user) throw new AppError('User not found', 404);
    res.json({ user: sanitizeUser(user) });
  })
);

export function sanitizeUser(user: any) {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    username: user.username,
    email: user.email,
    displayName: user.displayName || user.fullName,
    bio: user.bio || '',
    avatarUrl: user.avatarUrl || '',
    dateOfBirth: user.dateOfBirth,
    hobbies: user.hobbies || [],
    favoriteColor: user.favoriteColor || '',
    favoriteMusic: user.favoriteMusic || '',
    favoriteFood: user.favoriteFood || '',
    favoriteMovie: user.favoriteMovie || '',
    otherInterests: user.otherInterests || '',
    profileCompleted: !!user.profileCompleted,
    timezone: user.timezone || 'UTC',
    createdAt: user.createdAt,
  };
}

export default router;
