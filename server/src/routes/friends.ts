import { Router } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth, AuthRequest } from '../middleware/auth.js';
import { User } from '../models/User.js';
import { FriendRequest } from '../models/FriendRequest.js';
import { Friendship } from '../models/Friendship.js';
import { Notification } from '../models/Notification.js';
import { AppError } from '../utils/AppError.js';
import { sanitizeUser } from './auth.js';

const router = Router();
router.use(requireAuth);

function pairKey(a: string, b: string) {
  return [a, b].sort().join(':');
}

router.get(
  '/search',
  asyncHandler(async (req: AuthRequest, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    if (!q) return res.json({ users: [] });
    const users = await User.find({
      _id: { $ne: req.userId },
      $or: [{ username: new RegExp(q, 'i') }, { displayName: new RegExp(q, 'i') }, { fullName: new RegExp(q, 'i') }],
    })
      .limit(20)
      .select('fullName username displayName avatarUrl bio');
    res.json({ users: users.map((u) => sanitizeUser(u)) });
  })
);

router.post(
  '/request',
  asyncHandler(async (req: AuthRequest, res) => {
    const { toUsername } = z.object({ toUsername: z.string().min(1) }).parse(req.body);
    const toUser = await User.findOne({ username: toUsername.toLowerCase() });
    if (!toUser) throw new AppError('User not found', 404);
    if (toUser._id.toString() === req.userId) throw new AppError('You cannot friend yourself', 400);

    const existingFriendship = await Friendship.findOne({ pairKey: pairKey(req.userId!, toUser._id.toString()) });
    if (existingFriendship) throw new AppError('You are already friends', 409);

    // Check reverse pending
    const reverse = await FriendRequest.findOne({ from: toUser._id, to: req.userId, status: 'pending' });
    if (reverse) {
      reverse.status = 'accepted';
      await reverse.save();
      await Friendship.create({ users: [req.userId, toUser._id], pairKey: pairKey(req.userId!, toUser._id.toString()) });
      await Notification.create({
        user: toUser._id,
        type: 'friend_accepted',
        title: 'Friend request accepted',
        message: 'Your friend request was accepted!',
        link: '/friends',
      });
      return res.json({ ok: true, accepted: true });
    }

    const existing = await FriendRequest.findOne({ from: req.userId, to: toUser._id });
    if (existing) {
      if (existing.status === 'pending') throw new AppError('Request already pending', 409);
      existing.status = 'pending';
      await existing.save();
    } else {
      await FriendRequest.create({ from: req.userId, to: toUser._id, status: 'pending' });
    }

    const fromUser = await User.findById(req.userId);
    await Notification.create({
      user: toUser._id,
      type: 'friend_request',
      title: 'New friend request',
      message: `${fromUser?.displayName || fromUser?.username || 'Someone'} sent you a friend request.`,
      link: '/friends',
      meta: { from: req.userId },
    });

    res.status(201).json({ ok: true });
  })
);

router.get(
  '/requests',
  asyncHandler(async (req: AuthRequest, res) => {
    const incoming = await FriendRequest.find({ to: req.userId, status: 'pending' }).populate('from', 'fullName username displayName avatarUrl bio');
    const outgoing = await FriendRequest.find({ from: req.userId, status: 'pending' }).populate('to', 'fullName username displayName avatarUrl bio');
    res.json({
      incoming: incoming.map((r: any) => ({ id: r._id.toString(), from: sanitizeUser(r.from), createdAt: r.createdAt })),
      outgoing: outgoing.map((r: any) => ({ id: r._id.toString(), to: sanitizeUser(r.to), createdAt: r.createdAt })),
    });
  })
);

router.post(
  '/requests/:id/accept',
  asyncHandler(async (req: AuthRequest, res) => {
    const fr = await FriendRequest.findOne({ _id: String(req.params.id), to: req.userId, status: 'pending' });
    if (!fr) throw new AppError('Request not found', 404);
    fr.status = 'accepted';
    await fr.save();
    const key = pairKey(fr.from.toString(), fr.to.toString());
    await Friendship.updateOne({ pairKey: key }, { $setOnInsert: { users: [fr.from, fr.to], pairKey: key } }, { upsert: true });
    await Notification.create({
      user: fr.from,
      type: 'friend_accepted',
      title: 'Friend request accepted',
      message: 'Your friend request was accepted! 💜',
      link: '/friends',
    });
    res.json({ ok: true });
  })
);

router.post(
  '/requests/:id/reject',
  asyncHandler(async (req: AuthRequest, res) => {
    const fr = await FriendRequest.findOne({ _id: String(req.params.id), to: req.userId, status: 'pending' });
    if (!fr) throw new AppError('Request not found', 404);
    fr.status = 'rejected';
    await fr.save();
    res.json({ ok: true });
  })
);

router.post(
  '/requests/:id/cancel',
  asyncHandler(async (req: AuthRequest, res) => {
    const fr = await FriendRequest.findOne({ _id: String(req.params.id), from: req.userId, status: 'pending' });
    if (!fr) throw new AppError('Request not found', 404);
    fr.status = 'cancelled';
    await fr.save();
    res.json({ ok: true });
  })
);

router.get(
  '/',
  asyncHandler(async (req: AuthRequest, res) => {
    const friendships = await Friendship.find({ users: new mongoose.Types.ObjectId(req.userId) }).populate('users', 'fullName username displayName avatarUrl bio');
    const friends = friendships.map((f: any) => {
      const other = f.users.find((u: any) => u._id.toString() !== req.userId);
      return other ? sanitizeUser(other) : null;
    }).filter(Boolean);
    res.json({ friends });
  })
);

router.delete(
  '/:userId',
  asyncHandler(async (req: AuthRequest, res) => {
    const otherId = String(req.params.userId);
    await Friendship.deleteOne({ pairKey: pairKey(req.userId!, otherId) });
    // also clean pending requests between them
    await FriendRequest.deleteMany({
      $or: [
        { from: req.userId, to: otherId },
        { from: otherId, to: req.userId },
      ],
    });
    res.json({ ok: true });
  })
);

export default router;
