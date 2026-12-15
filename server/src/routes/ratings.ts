import { Router } from 'express';
import { z } from 'zod';
import dayjs from 'dayjs';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth, AuthRequest } from '../middleware/auth.js';
import { RoomMember } from '../models/RoomMember.js';
import { Rating } from '../models/Rating.js';
import { Room } from '../models/Room.js';
import { Streak } from '../models/Streak.js';
import { CustomSticker } from '../models/CustomSticker.js';
import { FriendshipMemory } from '../models/FriendshipMemory.js';
import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { getMood } from '../utils/mood.js';

const router = Router();
router.use(requireAuth);

async function requireMembership(roomId: string, userId: string) {
  const m = await RoomMember.findOne({ room: roomId, user: userId });
  if (!m) throw new AppError('You are not a member of this room', 403);
  return m;
}

function isValidDate(d: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(d) && dayjs(d, 'YYYY-MM-DD', true).isValid();
}

async function updateStreak(roomId: string, userId: string, activityDate: string) {
  // activityDate is YYYY-MM-DD
  const streak = await Streak.findOne({ room: roomId, user: userId });
  if (!streak) {
    await Streak.create({
      room: roomId,
      user: userId,
      currentStreak: 1,
      longestStreak: 1,
      totalActiveDays: 1,
      lastActiveDate: activityDate,
      activeDates: [activityDate],
    });
    return;
  }
  if (streak.lastActiveDate === activityDate) return; // same day, no inflate
  const prev = streak.lastActiveDate ? dayjs(streak.lastActiveDate) : null;
  const cur = dayjs(activityDate);
  let current = streak.currentStreak || 0;
  if (prev && cur.diff(prev, 'day') === 1) {
    current = current + 1;
  } else if (prev && cur.diff(prev, 'day') === 0) {
    // same day
  } else {
    // gap or first; if activity is before lastActiveDate, handle gently
    if (prev && cur.isBefore(prev, 'day')) {
      // backfilled date: don't break current streak, but add to totals/dates if new
      if (!streak.activeDates.includes(activityDate)) {
        streak.totalActiveDays += 1;
        streak.activeDates.push(activityDate);
        streak.activeDates = Array.from(new Set(streak.activeDates)).sort().slice(-400);
        await streak.save();
      }
      return;
    }
    current = 1;
  }
  if (!streak.activeDates.includes(activityDate)) {
    streak.totalActiveDays += 1;
    streak.activeDates.push(activityDate);
  }
  streak.currentStreak = current;
  streak.longestStreak = Math.max(streak.longestStreak || 0, current);
  streak.lastActiveDate = activityDate;
  streak.activeDates = Array.from(new Set(streak.activeDates)).sort().slice(-400);
  await streak.save();
}

const upsertSchema = z.object({
  targetUserId: z.string().min(1),
  date: z.string().min(1),
  moodValue: z.number().int().min(1).max(5),
  note: z.string().max(1000).optional().default(''),
  customStickerId: z.string().optional().nullable(),
  saveAsMemory: z.boolean().optional().default(false),
  memoryTitle: z.string().max(100).optional().default(''),
});

router.post(
  '/room/:roomId',
  asyncHandler(async (req: AuthRequest, res) => {
    const roomId = String(req.params.roomId);
    await requireMembership(roomId, req.userId!);
    const data = upsertSchema.parse(req.body);
    if (!isValidDate(data.date)) throw new AppError('Invalid date format', 400);

    // ensure target is a member
    const targetMembership = await RoomMember.findOne({ room: roomId, user: data.targetUserId });
    if (!targetMembership) throw new AppError('Target user is not in this room', 400);

    const mood = getMood(data.moodValue);

    let stickerSnapshot = null as any;
    let customSticker = null as any;
    if (data.customStickerId) {
      const sticker = await CustomSticker.findById(data.customStickerId);
      if (sticker) {
        // allow if creator or shared in room or public-ish in room
        const allowed =
          sticker.creator.toString() === req.userId ||
          (sticker.visibility === 'room' && sticker.room?.toString() === roomId);
        if (!allowed) throw new AppError('Sticker not accessible', 403);
        customSticker = sticker._id;
        stickerSnapshot = {
          name: sticker.name,
          imageUrl: sticker.imageUrl || '',
          emoji: sticker.emoji || '',
          category: sticker.category,
        };
      }
    }

    const rating = await Rating.findOneAndUpdate(
      { room: roomId, author: req.userId, targetUser: data.targetUserId, date: data.date },
      {
        $set: {
          moodValue: data.moodValue,
          moodEmoji: mood.emoji,
          note: data.note || '',
          customSticker,
          stickerSnapshot,
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    await updateStreak(roomId, req.userId!, data.date);

    // Optionally create memory
    if (data.saveAsMemory && (data.note || '').trim()) {
      // avoid duplicate memory for same rating
      const existingMem = await FriendshipMemory.findOne({ room: roomId, rating: rating._id, author: req.userId });
      if (!existingMem) {
        await FriendshipMemory.create({
          room: roomId,
          rating: rating._id,
          author: req.userId,
          relatedPerson: data.targetUserId,
          title: data.memoryTitle || '',
          description: data.note,
          emoji: stickerSnapshot?.emoji || mood.emoji,
          visibility: 'room',
          memoryDate: data.date,
        });
      }
    }

    // Notify target (if not self)
    if (data.targetUserId !== req.userId) {
      const author = await User.findById(req.userId);
      await Notification.create({
        user: data.targetUserId,
        type: 'new_rating',
        title: 'New mood entry',
        message: `${author?.displayName || author?.username || 'Someone'} shared a mood about you ${mood.emoji}`,
        link: `/rooms/${roomId}/calendar`,
        meta: { roomId, ratingId: rating._id.toString() },
      });
    }

    res.status(201).json({ rating: formatRating(rating) });
  })
);

router.get(
  '/room/:roomId',
  asyncHandler(async (req: AuthRequest, res) => {
    const roomId = String(req.params.roomId);
    await requireMembership(roomId, req.userId!);
    const month = String(req.query.month || ''); // YYYY-MM
    const q: any = { room: roomId };
    if (month && /^\d{4}-\d{2}$/.test(month)) {
      q.date = { $regex: `^${month}` };
    }
    const ratings = await Rating.find(q)
      .populate('author', 'fullName username displayName avatarUrl')
      .populate('targetUser', 'fullName username displayName avatarUrl')
      .sort({ date: -1, createdAt: -1 })
      .limit(500);
    res.json({ ratings: ratings.map(formatRating) });
  })
);

router.get(
  '/room/:roomId/history',
  asyncHandler(async (req: AuthRequest, res) => {
    const roomId = String(req.params.roomId);
    await requireMembership(roomId, req.userId!);
    const { person, mood, q, sort, page = '1', limit = '20' } = req.query as any;
    const filter: any = { room: roomId };
    if (person) filter.targetUser = person;
    if (mood) filter.moodValue = Number(mood);
    if (q) filter.note = { $regex: String(q), $options: 'i' };
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const lim = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
    const sortOpt = sort === 'oldest' ? { date: 1, createdAt: 1 } : { date: -1, createdAt: -1 };
    const [items, total] = await Promise.all([
      Rating.find(filter)
        .populate('author', 'fullName username displayName avatarUrl')
        .populate('targetUser', 'fullName username displayName avatarUrl')
        .sort(sortOpt as any)
        .skip((pageNum - 1) * lim)
        .limit(lim),
      Rating.countDocuments(filter),
    ]);
    res.json({ ratings: items.map(formatRating), total, page: pageNum, pages: Math.ceil(total / lim) });
  })
);

router.delete(
  '/:ratingId',
  asyncHandler(async (req: AuthRequest, res) => {
    const rating = await Rating.findById(String(req.params.ratingId));
    if (!rating) throw new AppError('Rating not found', 404);
    const membership = await requireMembership(rating.room.toString(), req.userId!);
    const isAuthor = rating.author.toString() === req.userId;
    const isOwner = membership.role === 'owner';
    if (!isAuthor && !isOwner) throw new AppError('Not allowed to delete this rating', 403);
    await Rating.deleteOne({ _id: rating._id });
    // keep memory but unlink rating? we'll leave memory as historical record (it has its own content)
    await FriendshipMemory.updateMany({ rating: rating._id }, { $set: { rating: null } });
    res.json({ ok: true });
  })
);

function formatRating(r: any) {
  const author = r.author && typeof r.author === 'object' ? r.author : null;
  const target = r.targetUser && typeof r.targetUser === 'object' ? r.targetUser : null;
  return {
    id: r._id.toString(),
    room: r.room.toString(),
    author: author
      ? { id: author._id.toString(), username: author.username, displayName: author.displayName || author.fullName, avatarUrl: author.avatarUrl || '' }
      : r.author.toString(),
    targetUser: target
      ? { id: target._id.toString(), username: target.username, displayName: target.displayName || target.fullName, avatarUrl: target.avatarUrl || '' }
      : r.targetUser.toString(),
    date: r.date,
    moodValue: r.moodValue,
    moodEmoji: r.moodEmoji,
    note: r.note || '',
    customSticker: r.customSticker ? r.customSticker.toString() : null,
    stickerSnapshot: r.stickerSnapshot || null,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

export default router;
