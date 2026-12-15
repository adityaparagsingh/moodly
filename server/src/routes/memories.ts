import { Router } from 'express';
import { z } from 'zod';
import dayjs from 'dayjs';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth, AuthRequest } from '../middleware/auth.js';
import { RoomMember } from '../models/RoomMember.js';
import { FriendshipMemory } from '../models/FriendshipMemory.js';
import { Rating } from '../models/Rating.js';
import { AppError } from '../utils/AppError.js';

const router = Router();
router.use(requireAuth);

async function requireMembership(roomId: string, userId: string) {
  const m = await RoomMember.findOne({ room: roomId, user: userId });
  if (!m) throw new AppError('You are not a member of this room', 403);
  return m;
}

router.get(
  '/room/:roomId',
  asyncHandler(async (req: AuthRequest, res) => {
    const roomId = String(req.params.roomId);
    await requireMembership(roomId, req.userId!);
    const { month, author, mood, person } = req.query as any;
    const q: any = { room: roomId, visibility: 'room' };
    if (month && /^\d{4}-\d{2}$/.test(month)) q.memoryDate = { $regex: `^${month}` };
    if (author) q.author = author;
    if (person) q.relatedPerson = person;
    if (mood) q.emoji = mood; // simple filter
    const memories = await FriendshipMemory.find(q)
      .populate('author', 'fullName username displayName avatarUrl')
      .populate('relatedPerson', 'fullName username displayName avatarUrl')
      .sort({ createdAt: -1 })
      .limit(200);
    res.json({ memories: memories.map(formatMemory) });
  })
);

router.get(
  '/room/:roomId/random',
  asyncHandler(async (req: AuthRequest, res) => {
    const roomId = String(req.params.roomId);
    await requireMembership(roomId, req.userId!);
    const count = await FriendshipMemory.countDocuments({ room: roomId, visibility: 'room' });
    if (count === 0) return res.json({ memory: null });
    const skip = Math.floor(Math.random() * count);
    const mem = await FriendshipMemory.findOne({ room: roomId, visibility: 'room' })
      .skip(skip)
      .populate('author', 'fullName username displayName avatarUrl')
      .populate('relatedPerson', 'fullName username displayName avatarUrl');
    res.json({ memory: mem ? formatMemory(mem) : null });
  })
);

router.post(
  '/room/:roomId',
  asyncHandler(async (req: AuthRequest, res) => {
    const roomId = String(req.params.roomId);
    await requireMembership(roomId, req.userId!);
    const data = z
      .object({
        title: z.string().max(100).optional(),
        description: z.string().min(1).max(1000),
        emoji: z.string().max(8).optional(),
        memoryDate: z.string().optional(),
        relatedPersonId: z.string().optional().nullable(),
        ratingId: z.string().optional().nullable(),
        visibility: z.enum(['room', 'private']).optional(),
      })
      .parse(req.body);

    let memoryDate = data.memoryDate || dayjs().format('YYYY-MM-DD');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(memoryDate)) memoryDate = dayjs().format('YYYY-MM-DD');

    // If linking to rating, verify it exists and belongs to room
    if (data.ratingId) {
      const rating = await Rating.findOne({ _id: data.ratingId, room: roomId });
      if (!rating) throw new AppError('Rating not found', 404);
      // avoid duplicate
      const existing = await FriendshipMemory.findOne({ room: roomId, rating: data.ratingId, author: req.userId });
      if (existing) return res.json({ memory: formatMemory(existing) });
    }

    const mem = await FriendshipMemory.create({
      room: roomId,
      rating: data.ratingId || null,
      author: req.userId,
      relatedPerson: data.relatedPersonId || null,
      title: data.title || '',
      description: data.description,
      emoji: data.emoji || '💜',
      visibility: data.visibility || 'room',
      memoryDate,
    });
    const populated = await FriendshipMemory.findById(mem._id)
      .populate('author', 'fullName username displayName avatarUrl')
      .populate('relatedPerson', 'fullName username displayName avatarUrl');
    res.status(201).json({ memory: formatMemory(populated) });
  })
);

router.delete(
  '/:memoryId',
  asyncHandler(async (req: AuthRequest, res) => {
    const mem = await FriendshipMemory.findById(String(req.params.memoryId));
    if (!mem) throw new AppError('Memory not found', 404);
    const membership = await requireMembership(mem.room.toString(), req.userId!);
    const isAuthor = mem.author.toString() === req.userId;
    const canModerate = membership.role === 'owner' || membership.role === 'moderator';
    if (!isAuthor && !canModerate) throw new AppError('Not allowed to delete this memory', 403);
    await FriendshipMemory.deleteOne({ _id: mem._id });
    res.json({ ok: true });
  })
);

function formatMemory(m: any) {
  const author = m.author && typeof m.author === 'object' ? m.author : null;
  const rel = m.relatedPerson && typeof m.relatedPerson === 'object' ? m.relatedPerson : null;
  return {
    id: m._id.toString(),
    room: m.room.toString(),
    rating: m.rating ? m.rating.toString() : null,
    author: author
      ? { id: author._id.toString(), username: author.username, displayName: author.displayName || author.fullName, avatarUrl: author.avatarUrl || '' }
      : m.author.toString(),
    relatedPerson: rel
      ? { id: rel._id.toString(), username: rel.username, displayName: rel.displayName || rel.fullName, avatarUrl: rel.avatarUrl || '' }
      : m.relatedPerson ? m.relatedPerson.toString() : null,
    title: m.title || '',
    description: m.description,
    emoji: m.emoji || '💜',
    visibility: m.visibility,
    memoryDate: m.memoryDate,
    createdAt: m.createdAt,
  };
}

export default router;
