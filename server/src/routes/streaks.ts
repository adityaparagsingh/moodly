import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { requireAuth, AuthRequest } from '../middleware/auth.js';
import { RoomMember } from '../models/RoomMember.js';
import { Streak } from '../models/Streak.js';
import { AppError } from '../utils/AppError.js';

const router = Router();
router.use(requireAuth);

router.get(
  '/room/:roomId/me',
  asyncHandler(async (req: AuthRequest, res) => {
    const roomId = String(req.params.roomId);
    const member = await RoomMember.findOne({ room: roomId, user: req.userId });
    if (!member) throw new AppError('Not a member', 403);
    const streak = await Streak.findOne({ room: roomId, user: req.userId });
    res.json({
      streak: streak
        ? {
            currentStreak: streak.currentStreak,
            longestStreak: streak.longestStreak,
            totalActiveDays: streak.totalActiveDays,
            lastActiveDate: streak.lastActiveDate,
            activeDates: streak.activeDates || [],
          }
        : { currentStreak: 0, longestStreak: 0, totalActiveDays: 0, lastActiveDate: null, activeDates: [] },
    });
  })
);

export default router;
