import mongoose, { Schema } from 'mongoose';

const streakSchema = new Schema(
  {
    room: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    currentStreak: { type: Number, default: 0 },
    longestStreak: { type: Number, default: 0 },
    totalActiveDays: { type: Number, default: 0 },
    lastActiveDate: { type: String, default: null }, // YYYY-MM-DD
    activeDates: { type: [String], default: [] }, // capped recent history; source of truth for calendar
  },
  { timestamps: true }
);

streakSchema.index({ room: 1, user: 1 }, { unique: true });

export const Streak = mongoose.model('Streak', streakSchema);
