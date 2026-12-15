import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth, AuthRequest } from '../middleware/auth.js';
import { Notification } from '../models/Notification.js';

const router = Router();
router.use(requireAuth);

router.get(
  '/',
  asyncHandler(async (req: AuthRequest, res) => {
    const items = await Notification.find({ user: req.userId }).sort({ createdAt: -1 }).limit(50);
    const unreadCount = await Notification.countDocuments({ user: req.userId, readAt: null });
    res.json({
      unreadCount,
      notifications: items.map((n) => ({
        id: n._id.toString(),
        type: n.type,
        title: n.title,
        message: n.message,
        link: n.link || '',
        meta: n.meta || {},
        readAt: n.readAt,
        createdAt: n.createdAt,
      })),
    });
  })
);

router.post(
  '/read-all',
  asyncHandler(async (req: AuthRequest, res) => {
    await Notification.updateMany({ user: req.userId, readAt: null }, { $set: { readAt: new Date() } });
    res.json({ ok: true });
  })
);

router.post(
  '/:id/read',
  asyncHandler(async (req: AuthRequest, res) => {
    await Notification.updateOne({ _id: String(req.params.id), user: req.userId }, { $set: { readAt: new Date() } });
    res.json({ ok: true });
  })
);

export default router;
