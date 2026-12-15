import { Router } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { AppError } from '../utils/AppError.js';
import { signToken, setAuthCookie, clearAuthCookie } from '../utils/authToken.js';
import { requireAuth, AuthRequest } from '../middleware/auth.js';
import { OtpCode } from '../models/OtpCode.js';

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


function normalizePhone(phone: string) {
  const p = phone.replace(/[\s\-()]/g, '').trim();
  const digits = p.startsWith('+') ? p.slice(1) : p;
  if (!/^\d{10,15}$/.test(digits)) throw new AppError('Enter a valid mobile number with country code, e.g. +919876543210', 400);
  return `+${digits}`;
}
function hashOtp(phone: string, code: string) {
  return crypto.createHash('sha256').update(`${phone}:${code}:${process.env.JWT_SECRET || 'moodly'}`).digest('hex');
}
function makeCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

const sendOtpSchema = z.object({ phone: z.string().min(8).max(20) });
router.post(
  '/otp/send',
  asyncHandler(async (req, res) => {
    const { phone: raw } = sendOtpSchema.parse(req.body);
    const phone = normalizePhone(raw);
    const recent = await OtpCode.findOne({ phone, createdAt: { $gt: new Date(Date.now() - 60 * 1000) }, usedAt: null });
    if (recent) throw new AppError('Please wait a minute before requesting another OTP', 429);

    const code = makeCode();
    const codeHash = hashOtp(phone, code);
    await OtpCode.create({ phone, codeHash, expiresAt: new Date(Date.now() + 10 * 60 * 1000), purpose: 'login' });

    // SMS provider hook (Twilio) - if env present
    const sid = process.env.TWILIO_ACCOUNT_SID;
    const token = process.env.TWILIO_AUTH_TOKEN;
    const from = process.env.TWILIO_PHONE_NUMBER;
    let sent = false;
    if (sid && token && from) {
      const body = new URLSearchParams({ To: phone, From: from, Body: `Your Moodly OTP is ${code}. It expires in 10 minutes.` });
      const resp = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: 'POST',
        headers: { Authorization: 'Basic ' + Buffer.from(`${sid}:${token}`).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
      });
      if (!resp.ok) {
        const t = await resp.text();
        console.error('Twilio error', t);
        throw new AppError('Could not send OTP SMS. Please try again.', 502);
      }
      sent = true;
    }

    const devMode = process.env.OTP_DEV_MODE === 'true' || (!sid && process.env.NODE_ENV !== 'production');
    console.log(`[OTP] ${phone} -> ${code} (sent=${sent}, devMode=${devMode})`);
    res.json({ ok: true, message: sent ? 'OTP sent to your mobile number.' : 'OTP generated.', ...(devMode ? { devOtp: code } : {}) });
  })
);

const verifyOtpSchema = z.object({
  phone: z.string().min(8).max(20),
  code: z.string().min(4).max(8),
  fullName: z.string().min(2).max(80).optional(),
  username: z.string().min(3).max(30).regex(/^[a-z0-9_\.]+$/).optional(),
});
router.post(
  '/otp/verify',
  asyncHandler(async (req, res) => {
    const data = verifyOtpSchema.parse(req.body);
    const phone = normalizePhone(data.phone);
    const record = await OtpCode.findOne({ phone, usedAt: null }).sort({ createdAt: -1 });
    if (!record) throw new AppError('OTP not found. Please request a new one.', 400);
    if (record.expiresAt < new Date()) throw new AppError('OTP expired. Please request a new one.', 400);
    if (record.attempts >= 5) throw new AppError('Too many attempts. Please request a new OTP.', 429);

    const ok = record.codeHash === hashOtp(phone, data.code.trim());
    if (!ok) {
      record.attempts += 1;
      await record.save();
      throw new AppError('Invalid OTP', 400);
    }
    record.usedAt = new Date();
    await record.save();

    let user = await User.findOne({ phone });
    let isNew = false;
    if (!user) {
      isNew = true;
      const baseName = (data.fullName || 'Moodly User').trim();
      let username = (data.username || `user${phone.replace(/\D/g, '').slice(-6)}${Math.floor(Math.random()*90+10)}`).toLowerCase();
      // ensure unique username/email
      if (await User.findOne({ username })) username = `${username}${Math.floor(Math.random()*900+100)}`;
      const email = `phone_${phone.replace(/\D/g, '')}@moodly.local`;
      const passwordHash = await bcrypt.hash(crypto.randomBytes(16).toString('hex'), 10);
      user = await User.create({
        fullName: baseName,
        username,
        email: (await User.findOne({ email })) ? `phone_${phone.replace(/\D/g, '')}_${Date.now()}@moodly.local` : email,
        phone,
        passwordHash,
        displayName: baseName,
        profileCompleted: false,
      });
    }

    const token = signToken(user._id.toString());
    setAuthCookie(res, token);
    res.json({ user: sanitizeUser(user), isNew });
  })
);

export function sanitizeUser(user: any) {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    username: user.username,
    email: user.email,
    phone: user.phone || '',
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
