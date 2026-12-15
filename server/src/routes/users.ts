import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v2 as cloudinary } from 'cloudinary';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth, AuthRequest } from '../middleware/auth.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { sanitizeUser } from './auth.js';
import { env } from '../config/env.js';

const router = Router();
router.use(requireAuth);
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 3 * 1024 * 1024 } });

function configureCloudinary() {
  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) return false;
  cloudinary.config({ cloud_name: env.CLOUDINARY_CLOUD_NAME, api_key: env.CLOUDINARY_API_KEY, api_secret: env.CLOUDINARY_API_SECRET });
  return true;
}

router.post(
  '/me/avatar',
  upload.single('avatar'),
  asyncHandler(async (req: AuthRequest, res) => {
    if (!req.file) throw new AppError('No image file provided', 400);
    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
    if (!allowed.includes(req.file.mimetype)) throw new AppError('Unsupported file type', 400);

    let url = '';
    if (configureCloudinary()) {
      const b64 = req.file.buffer.toString('base64');
      const dataUri = `data:${req.file.mimetype};base64,${b64}`;
      const result = await cloudinary.uploader.upload(dataUri, {
        folder: 'moodly/avatars',
        resource_type: 'image',
        transformation: [{ width: 400, height: 400, crop: 'fill', gravity: 'face' }],
      });
      url = result.secure_url;
    } else {
      // local dev fallback
      const ext = req.file.mimetype === 'image/png' ? 'png' : req.file.mimetype === 'image/webp' ? 'webp' : req.file.mimetype === 'image/gif' ? 'gif' : 'jpg';
      const name = `avatar-${req.userId}-${Date.now()}.${ext}`;
      const dir = path.resolve('uploads');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, name), req.file.buffer);
      const base = process.env.API_PUBLIC_URL || `http://localhost:${env.PORT}`;
      url = `${base}/uploads/${name}`;
    }

    const user = await User.findByIdAndUpdate(req.userId, { avatarUrl: url }, { new: true });
    if (!user) throw new AppError('User not found', 404);
    res.json({ user: sanitizeUser(user), avatarUrl: url });
  })
);

router.get(
  '/:username/profile',
  asyncHandler(async (req: AuthRequest, res) => {
    const user = await User.findOne({ username: String(req.params.username).toLowerCase() });
    if (!user) throw new AppError('User not found', 404);
    const Friendship = (await import('../models/Friendship.js')).Friendship;
    const friendships = await Friendship.find({ users: user._id }).populate('users', 'fullName username displayName avatarUrl bio');
    const friends = friendships.map((f: any) => {
      const other = f.users.find((u: any) => u._id.toString() !== user._id.toString());
      return other ? sanitizeUser(other) : null;
    }).filter(Boolean);
    res.json({ user: sanitizeUser(user), friendsCount: friends.length, friends: friends.slice(0, 12) });
  })
);

router.get(
  '/:username',
  asyncHandler(async (req: AuthRequest, res) => {
    const user = await User.findOne({ username: String(req.params.username).toLowerCase() });
    if (!user) throw new AppError('User not found', 404);
    res.json({ user: sanitizeUser(user) });
  })
);

export default router;
