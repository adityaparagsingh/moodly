import mongoose, { Schema } from 'mongoose';

const ratingSchema = new Schema(
  {
    room: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    targetUser: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD in room timezone
    moodValue: { type: Number, required: true, min: 1, max: 5 },
    moodEmoji: { type: String, required: true },
    note: { type: String, default: '', maxlength: 1000 },
    customSticker: { type: Schema.Types.ObjectId, ref: 'CustomSticker', default: null },
    stickerSnapshot: {
      type: new Schema(
        {
          name: String,
          imageUrl: String,
          emoji: String,
          category: String,
        },
        { _id: false }
      ),
      default: null,
    },
  },
  { timestamps: true }
);

// Prevent duplicate rating for same author/target/room/date
ratingSchema.index({ room: 1, author: 1, targetUser: 1, date: 1 }, { unique: true });
ratingSchema.index({ room: 1, date: 1 });
ratingSchema.index({ targetUser: 1, createdAt: -1 });

export const Rating = mongoose.model('Rating', ratingSchema);
