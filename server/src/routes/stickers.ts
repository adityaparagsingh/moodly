import { Router } from 'express';
import { z } from 'zod';
import multer from 'multer';
import { v2 as cloudinary } from 'cloudinary';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth, AuthRequest } from '../middleware/auth.js';
import { CustomSticker } from '../models/CustomSticker.js';
import { StickerFavorite } from '../models/StickerFavorite.js';
import { RoomMember } from '../models/RoomMember.js';
import { Room } from '../models/Room.js';
import { AppError } from '../utils/AppError.js';
import { env } from '../config/env.js';

const router = Router();
router.use(requireAuth);
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024 } });

function configureCloudinary() {
  if (!env.CLOUDINARY_CLOUD_NAME || !env.CLOUDINARY_API_KEY || !env.CLOUDINARY_API_SECRET) return false;
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
  });
  return true;
}

async function requireMembership(roomId: string, userId: string) {
  const m = await RoomMember.findOne({ room: roomId, user: userId });
  if (!m) throw new AppError('You are not a member of this room', 403);
  return m;
}

router.get(
  '/mine',
  asyncHandler(async (req: AuthRequest, res) => {
    const stickers = await CustomSticker.find({ creator: req.userId }).sort({ createdAt: -1 }).limit(200);
    res.json({ stickers: stickers.map(formatSticker) });
  })
);

router.get(
  '/room/:roomId',
  asyncHandler(async (req: AuthRequest, res) => {
    const roomId = String(req.params.roomId);
    await requireMembership(roomId, req.userId!);
    const stickers = await CustomSticker.find({ room: roomId, visibility: 'room' })
      .populate('creator', 'username displayName avatarUrl')
      .sort({ createdAt: -1 })
      .limit(200);
    res.json({ stickers: stickers.map(formatSticker) });
  })
);

router.post(
  '/',
  asyncHandler(async (req: AuthRequest, res) => {
    const data = z
      .object({
        name: z.string().min(1).max(40),
        description: z.string().max(140).optional(),
        imageUrl: z.string().url().optional().or(z.literal('')),
        emoji: z.string().max(8).optional(),
        category: z.enum(['Happy', 'Sad', 'Excited', 'Angry', 'Sleepy', 'Love', 'Funny', 'Random', 'Custom']).optional(),
        visibility: z.enum(['private', 'room']).optional(),
        roomId: z.string().optional().nullable(),
      })
      .parse(req.body);

    if (!data.imageUrl && !data.emoji) throw new AppError('Provide an emoji or an image', 400);

    if (data.visibility === 'room') {
      if (!data.roomId) throw new AppError('roomId is required for room stickers', 400);
      await requireMembership(data.roomId, req.userId!);
      const room = await Room.findById(data.roomId);
      if (!room) throw new AppError('Room not found', 404);
      if (!room.stickerUploadsEnabled) {
        const m = await RoomMember.findOne({ room: data.roomId, user: req.userId });
        if (m?.role !== 'owner') throw new AppError('Sticker uploads are disabled in this room', 403);
      }
    }

    const sticker = await CustomSticker.create({
      creator: req.userId,
      name: data.name,
      description: data.description || '',
      imageUrl: data.imageUrl || '',
      emoji: data.emoji || '',
      category: data.category || 'Custom',
      visibility: data.visibility || 'private',
      room: data.visibility === 'room' ? data.roomId : null,
    });
    res.status(201).json({ sticker: formatSticker(sticker) });
  })
);

router.post(
  '/upload',
  upload.single('image'),
  asyncHandler(async (req: AuthRequest, res) => {
    if (!req.file) throw new AppError('No image file provided', 400);
    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
    if (!allowed.includes(req.file.mimetype)) throw new AppError('Unsupported file type', 400);

    if (!configureCloudinary()) {
      throw new AppError('Image uploads are not configured. Set Cloudinary env vars, or create an emoji sticker instead.', 400);
    }

    const b64 = req.file.buffer.toString('base64');
    const dataUri = `data:${req.file.mimetype};base64,${b64}`;
    const result = await cloudinary.uploader.upload(dataUri, {
      folder: 'moodly/stickers',
      resource_type: 'image',
      transformation: [{ width: 256, height: 256, crop: 'limit' }],
    });
    res.json({ url: result.secure_url });
  })
);

router.patch(
  '/:id',
  asyncHandler(async (req: AuthRequest, res) => {
    const sticker = await CustomSticker.findById(String(req.params.id));
    if (!sticker) throw new AppError('Sticker not found', 404);
    if (sticker.creator.toString() !== req.userId) throw new AppError('Not allowed', 403);
    const data = z
      .object({ name: z.string().min(1).max(40).optional(), description: z.string().max(140).optional(), category: z.enum(['Happy', 'Sad', 'Excited', 'Angry', 'Sleepy', 'Love', 'Funny', 'Random', 'Custom']).optional() })
      .parse(req.body);
    Object.assign(sticker, data);
    await sticker.save();
    res.json({ sticker: formatSticker(sticker) });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req: AuthRequest, res) => {
    const sticker = await CustomSticker.findById(String(req.params.id));
    if (!sticker) throw new AppError('Sticker not found', 404);
    const isCreator = sticker.creator.toString() === req.userId;
    let canModerate = false;
    if (sticker.room) {
      const m = await RoomMember.findOne({ room: sticker.room, user: req.userId });
      canModerate = !!m && (m.role === 'owner' || m.role === 'moderator');
    }
    if (!isCreator && !canModerate) throw new AppError('Not allowed', 403);
    await CustomSticker.deleteOne({ _id: sticker._id });
    await StickerFavorite.deleteMany({ sticker: sticker._id });
    // historical ratings keep stickerSnapshot, so no breakage
    res.json({ ok: true });
  })
);

router.post(
  '/:id/favorite',
  asyncHandler(async (req: AuthRequest, res) => {
    await StickerFavorite.updateOne({ user: req.userId, sticker: String(req.params.id) }, { $setOnInsert: { user: req.userId, sticker: String(req.params.id) } }, { upsert: true });
    res.json({ ok: true });
  })
);

router.delete(
  '/:id/favorite',
  asyncHandler(async (req: AuthRequest, res) => {
    await StickerFavorite.deleteOne({ user: req.userId, sticker: String(req.params.id) });
    res.json({ ok: true });
  })
);

router.get(
  '/favorites/mine',
  asyncHandler(async (req: AuthRequest, res) => {
    const favs = await StickerFavorite.find({ user: req.userId }).populate('sticker');
    const stickers = favs.map((f: any) => f.sticker).filter(Boolean).map(formatSticker);
    res.json({ stickers });
  })
);

function formatSticker(s: any) {
  const creator = s.creator && typeof s.creator === 'object' ? s.creator : null;
  return {
    id: s._id.toString(),
    creator: creator
      ? { id: creator._id.toString(), username: creator.username, displayName: creator.displayName, avatarUrl: creator.avatarUrl || '' }
      : s.creator?.toString?.() || s.creator,
    name: s.name,
    description: s.description || '',
    imageUrl: s.imageUrl || '',
    emoji: s.emoji || '',
    category: s.category,
    visibility: s.visibility,
    room: s.room ? s.room.toString() : null,
    createdAt: s.createdAt,
  };
}

export default router;
