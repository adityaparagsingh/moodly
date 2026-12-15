import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth, AuthRequest } from '../middleware/auth.js';
import { Friendship } from '../models/Friendship.js';
import { User } from '../models/User.js';
import { Message } from '../models/Message.js';
import { AppError } from '../utils/AppError.js';
import { sanitizeUser } from './auth.js';

const router = Router();
router.use(requireAuth);

function pairKey(a: string, b: string) {
  return [a, b].sort().join(':');
}

async function requireFriendship(userId: string, otherId: string) {
  const f = await Friendship.findOne({ pairKey: pairKey(userId, otherId) });
  if (!f) throw new AppError('You can only chat with friends', 403);
  return f;
}

router.get(
  '/conversations',
  asyncHandler(async (req: AuthRequest, res) => {
    const userId = req.userId!;
    const friendships = await Friendship.find({ users: userId }).populate('users', 'fullName username displayName avatarUrl bio');
    const convos = await Promise.all(
      friendships.map(async (f: any) => {
        const other = f.users.find((u: any) => u._id.toString() !== userId);
        if (!other) return null;
        const key = pairKey(userId, other._id.toString());
        const last = await Message.findOne({ conversationKey: key }).sort({ createdAt: -1 });
        const unread = await Message.countDocuments({ conversationKey: key, to: userId, readAt: null });
        return {
          user: sanitizeUser(other),
          lastMessage: last ? { text: last.text, createdAt: last.createdAt, from: last.from.toString() } : null,
          unreadCount: unread,
        };
      })
    );
    convos.sort((a: any, b: any) => {
      const ta = a?.lastMessage?.createdAt ? new Date(a.lastMessage.createdAt).getTime() : 0;
      const tb = b?.lastMessage?.createdAt ? new Date(b.lastMessage.createdAt).getTime() : 0;
      return tb - ta;
    });
    res.json({ conversations: convos.filter(Boolean) });
  })
);

router.get(
  '/:userId/messages',
  asyncHandler(async (req: AuthRequest, res) => {
    const me = req.userId!;
    const otherId = String(req.params.userId);
    await requireFriendship(me, otherId);
    const key = pairKey(me, otherId);
    const messages = await Message.find({ conversationKey: key }).sort({ createdAt: 1 }).limit(200);
    await Message.updateMany({ conversationKey: key, to: me, readAt: null }, { $set: { readAt: new Date() } });
    const other = await User.findById(otherId);
    res.json({
      user: other ? sanitizeUser(other) : null,
      messages: messages.map((m) => ({
        id: m._id.toString(),
        from: m.from.toString(),
        to: m.to.toString(),
        text: m.text,
        createdAt: m.createdAt,
        readAt: m.readAt,
      })),
    });
  })
);

router.post(
  '/:userId/messages',
  asyncHandler(async (req: AuthRequest, res) => {
    const me = req.userId!;
    const otherId = String(req.params.userId);
    await requireFriendship(me, otherId);
    const { text } = z.object({ text: z.string().min(1).max(2000) }).parse(req.body);
    const msg = await Message.create({
      conversationKey: pairKey(me, otherId),
      from: me,
      to: otherId,
      text,
    });
    const payload = {
      id: msg._id.toString(),
      from: me,
      to: otherId,
      text: msg.text,
      createdAt: msg.createdAt,
      readAt: msg.readAt,
    };

    // realtime
    const io = req.app.get('io');
    if (io) {
      io.to(`user:${otherId}`).emit('chat:message', payload);
      io.to(`user:${me}`).emit('chat:message', payload);
    }

    res.status(201).json({ message: payload });
  })
);

export default router;
