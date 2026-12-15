import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth, AuthRequest } from '../middleware/auth.js';
import { RoomMember } from '../models/RoomMember.js';
import { Friendship } from '../models/Friendship.js';
import { Rating } from '../models/Rating.js';
import { FriendshipMemory } from '../models/FriendshipMemory.js';
import { Notification } from '../models/Notification.js';

const router = Router();
router.use(requireAuth);

router.get(
  '/',
  asyncHandler(async (req: AuthRequest, res) => {
    const userId = req.userId!;
    const [memberships, friendships, recentRatings, unreadCount] = await Promise.all([
      RoomMember.find({ user: userId }).populate('room'),
      Friendship.find({ users: userId }),
      Rating.find({ $or: [{ author: userId }, { targetUser: userId }] })
        .populate('author', 'username displayName avatarUrl fullName')
        .populate('targetUser', 'username displayName avatarUrl fullName')
        .populate('room', 'name emoji')
        .sort({ createdAt: -1 })
        .limit(8),
      Notification.countDocuments({ user: userId, readAt: null }),
    ]);

    const roomIds = memberships.map((m: any) => m.room?._id).filter(Boolean);
    const recentMemories = await FriendshipMemory.find({ room: { $in: roomIds }, visibility: 'room' })
      .populate('author', 'username displayName avatarUrl fullName')
      .populate('relatedPerson', 'username displayName avatarUrl fullName')
      .sort({ createdAt: -1 })
      .limit(5);

    const rooms = memberships.filter((m: any) => m.room).map((m: any) => ({
      id: m.room._id.toString(),
      name: m.room.name,
      emoji: m.room.emoji,
      description: m.room.description,
      myRole: m.role,
    }));

    res.json({
      stats: {
        roomsCount: rooms.length,
        friendsCount: friendships.length,
        unreadCount,
      },
      rooms,
      recentRatings: recentRatings.map((r: any) => ({
        id: r._id.toString(),
        room: r.room ? { id: r.room._id.toString(), name: r.room.name, emoji: r.room.emoji } : null,
        author: r.author ? { id: r.author._id.toString(), username: r.author.username, displayName: r.author.displayName || r.author.fullName, avatarUrl: r.author.avatarUrl || '' } : null,
        targetUser: r.targetUser ? { id: r.targetUser._id.toString(), username: r.targetUser.username, displayName: r.targetUser.displayName || r.targetUser.fullName, avatarUrl: r.targetUser.avatarUrl || '' } : null,
        moodEmoji: r.moodEmoji,
        moodValue: r.moodValue,
        note: r.note,
        date: r.date,
        createdAt: r.createdAt,
      })),
      recentMemories: recentMemories.map((m: any) => ({
        id: m._id.toString(),
        room: m.room?.toString?.() || m.room,
        emoji: m.emoji,
        title: m.title,
        description: m.description,
        memoryDate: m.memoryDate,
        author: m.author ? { id: m.author._id.toString(), username: m.author.username, displayName: m.author.displayName || m.author.fullName, avatarUrl: m.author.avatarUrl || '' } : null,
      })),
    });
  })
);

export default router;
