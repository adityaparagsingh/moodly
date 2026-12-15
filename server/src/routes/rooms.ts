import { Router } from 'express';
import { z } from 'zod';
import { nanoid } from 'nanoid';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth, AuthRequest } from '../middleware/auth.js';
import { Room } from '../models/Room.js';
import { RoomMember } from '../models/RoomMember.js';
import { Invitation } from '../models/Invitation.js';
import { User } from '../models/User.js';
import { Notification } from '../models/Notification.js';
import { AppError } from '../utils/AppError.js';
import { env } from '../config/env.js';

const router = Router();
router.use(requireAuth);

async function getMembership(roomId: string, userId: string) {
  return RoomMember.findOne({ room: roomId, user: userId });
}
async function requireMembership(roomId: string, userId: string) {
  const m = await getMembership(roomId, userId);
  if (!m) throw new AppError('You are not a member of this room', 403);
  return m;
}

router.post(
  '/',
  asyncHandler(async (req: AuthRequest, res) => {
    const data = z
      .object({
        name: z.string().min(2).max(60),
        description: z.string().max(280).optional(),
        emoji: z.string().max(8).optional(),
        imageUrl: z.string().url().or(z.literal('')).optional(),
        timezone: z.string().optional(),
      })
      .parse(req.body);

    const room = await Room.create({
      name: data.name,
      description: data.description || '',
      emoji: data.emoji || '💜',
      imageUrl: data.imageUrl || '',
      owner: req.userId,
      timezone: data.timezone || 'UTC',
    });
    await RoomMember.create({ room: room._id, user: req.userId, role: 'owner' });
    const invite = await Invitation.create({ room: room._id, token: nanoid(16), createdBy: req.userId });
    res.status(201).json({ room: formatRoom(room), invite: formatInvite(invite) });
  })
);

router.get(
  '/',
  asyncHandler(async (req: AuthRequest, res) => {
    const memberships = await RoomMember.find({ user: req.userId }).populate('room');
    const rooms = memberships
      .filter((m: any) => m.room)
      .map((m: any) => ({ ...formatRoom(m.room), myRole: m.role }));
    res.json({ rooms });
  })
);

router.get(
  '/:roomId',
  asyncHandler(async (req: AuthRequest, res) => {
    const roomId = String(req.params.roomId);
    const membership = await requireMembership(roomId, req.userId!);
    const room = await Room.findById(roomId);
    if (!room) throw new AppError('Room not found', 404);
    const members = await RoomMember.find({ room: roomId }).populate('user', 'fullName username displayName avatarUrl bio');
    const invite = await Invitation.findOne({ room: roomId, revokedAt: null }).sort({ createdAt: -1 });
    res.json({
      room: { ...formatRoom(room), myRole: membership.role },
      members: members.map((m: any) => ({
        id: m._id.toString(),
        role: m.role,
        joinedAt: m.joinedAt,
        user: {
          id: m.user._id.toString(),
          fullName: m.user.fullName,
          username: m.user.username,
          displayName: m.user.displayName || m.user.fullName,
          avatarUrl: m.user.avatarUrl || '',
          bio: m.user.bio || '',
        },
      })),
      invite: invite ? formatInvite(invite) : null,
    });
  })
);

router.patch(
  '/:roomId',
  asyncHandler(async (req: AuthRequest, res) => {
    const roomId = String(req.params.roomId);
    const membership = await requireMembership(roomId, req.userId!);
    if (membership.role !== 'owner') throw new AppError('Only the owner can edit the room', 403);
    const data = z
      .object({
        name: z.string().min(2).max(60).optional(),
        description: z.string().max(280).optional(),
        emoji: z.string().max(8).optional(),
        imageUrl: z.string().url().or(z.literal('')).optional(),
        stickerUploadsEnabled: z.boolean().optional(),
      })
      .parse(req.body);
    const room = await Room.findByIdAndUpdate(roomId, data, { new: true });
    if (!room) throw new AppError('Room not found', 404);
    res.json({ room: formatRoom(room) });
  })
);

router.post(
  '/:roomId/invitations',
  asyncHandler(async (req: AuthRequest, res) => {
    const roomId = String(req.params.roomId);
    const membership = await requireMembership(roomId, req.userId!);
    if (membership.role !== 'owner') throw new AppError('Only the owner can manage invitations', 403);
    // revoke previous active ones
    await Invitation.updateMany({ room: roomId, revokedAt: null }, { $set: { revokedAt: new Date() } });
    const invite = await Invitation.create({ room: roomId, token: nanoid(16), createdBy: req.userId });
    res.status(201).json({ invite: formatInvite(invite) });
  })
);

router.post(
  '/:roomId/invitations/revoke',
  asyncHandler(async (req: AuthRequest, res) => {
    const roomId = String(req.params.roomId);
    const membership = await requireMembership(roomId, req.userId!);
    if (membership.role !== 'owner') throw new AppError('Only the owner can manage invitations', 403);
    await Invitation.updateMany({ room: roomId, revokedAt: null }, { $set: { revokedAt: new Date() } });
    res.json({ ok: true });
  })
);

router.get(
  '/join/:token/info',
  asyncHandler(async (req: AuthRequest, res) => {
    const invite = await Invitation.findOne({ token: String(req.params.token) }).populate('room');
    if (!invite || invite.revokedAt) throw new AppError('This invite link is invalid or has been revoked', 404);
    if (invite.expiresAt && invite.expiresAt < new Date()) throw new AppError('This invite link has expired', 410);
    const room: any = invite.room;
    const memberCount = await RoomMember.countDocuments({ room: room._id });
    res.json({ room: { id: room._id.toString(), name: room.name, description: room.description, emoji: room.emoji, memberCount } });
  })
);

router.post(
  '/join/:token',
  asyncHandler(async (req: AuthRequest, res) => {
    const invite = await Invitation.findOne({ token: String(req.params.token) });
    if (!invite || invite.revokedAt) throw new AppError('This invite link is invalid or has been revoked', 404);
    if (invite.expiresAt && invite.expiresAt < new Date()) throw new AppError('This invite link has expired', 410);
    if (invite.maxUses && invite.uses >= invite.maxUses) throw new AppError('This invite link has reached its limit', 410);

    const existing = await RoomMember.findOne({ room: invite.room, user: req.userId });
    if (existing) {
      return res.json({ ok: true, alreadyMember: true, roomId: invite.room.toString() });
    }
    await RoomMember.create({ room: invite.room, user: req.userId, role: 'member' });
    invite.uses += 1;
    await invite.save();

    const user = await User.findById(req.userId);
    const room = await Room.findById(invite.room);
    // notify owner
    if (room) {
      await Notification.create({
        user: room.owner,
        type: 'room_join',
        title: 'New member joined',
        message: `${user?.displayName || user?.username} joined ${room.name}.`,
        link: `/rooms/${room._id}`,
      });
    }

    res.json({ ok: true, roomId: invite.room.toString() });
  })
);

router.post(
  '/:roomId/members/:memberId/role',
  asyncHandler(async (req: AuthRequest, res) => {
    const roomId = String(req.params.roomId); const memberId = String(req.params.memberId);
    const me = await requireMembership(roomId, req.userId!);
    if (me.role !== 'owner') throw new AppError('Only the owner can change roles', 403);
    const { role } = z.object({ role: z.enum(['moderator', 'member']) }).parse(req.body);
    const target = await RoomMember.findOne({ room: roomId, user: memberId });
    if (!target) throw new AppError('Member not found', 404);
    if (target.role === 'owner') throw new AppError('Cannot change owner role', 400);
    target.role = role;
    await target.save();
    res.json({ ok: true });
  })
);

router.delete(
  '/:roomId/members/:memberId',
  asyncHandler(async (req: AuthRequest, res) => {
    const roomId = String(req.params.roomId); const memberId = String(req.params.memberId);
    const me = await requireMembership(roomId, req.userId!);
    const target = await RoomMember.findOne({ room: roomId, user: memberId });
    if (!target) throw new AppError('Member not found', 404);
    const isSelf = memberId === req.userId;
    if (!isSelf && me.role !== 'owner' && !(me.role === 'moderator' && target.role === 'member')) {
      throw new AppError('Not allowed to remove this member', 403);
    }
    if (target.role === 'owner') throw new AppError('Owner cannot be removed', 400);
    await RoomMember.deleteOne({ _id: target._id });
    // access is revoked by membership removal; historical ratings/memories remain (no deletion)
    if (!isSelf) {
      await Notification.create({
        user: memberId,
        type: 'room_removed',
        title: 'Removed from room',
        message: 'You were removed from a room.',
        link: '/rooms',
      });
    }
    res.json({ ok: true });
  })
);

router.delete(
  '/:roomId',
  asyncHandler(async (req: AuthRequest, res) => {
    const roomId = String(req.params.roomId);
    const me = await requireMembership(roomId, req.userId!);
    if (me.role !== 'owner') throw new AppError('Only the owner can delete the room', 403);
    await RoomMember.deleteMany({ room: roomId });
    await Invitation.deleteMany({ room: roomId });
    // Keep ratings/memories? For simplicity delete room-owned content when room deleted.
    // But prompt says preserve historical ratings when member removed (not when room deleted). We'll delete room cascade.
    await Room.findByIdAndDelete(roomId);
    res.json({ ok: true });
  })
);

function formatRoom(room: any) {
  return {
    id: room._id.toString(),
    name: room.name,
    description: room.description,
    emoji: room.emoji,
    imageUrl: room.imageUrl || '',
    owner: room.owner.toString(),
    visibility: room.visibility,
    timezone: room.timezone || 'UTC',
    stickerUploadsEnabled: room.stickerUploadsEnabled !== false,
    createdAt: room.createdAt,
  };
}
function formatInvite(invite: any) {
  return {
    id: invite._id.toString(),
    token: invite.token,
    url: `${env.INVITE_BASE_URL}/${invite.token}`,
    expiresAt: invite.expiresAt,
    revokedAt: invite.revokedAt,
    uses: invite.uses,
  };
}

export default router;
