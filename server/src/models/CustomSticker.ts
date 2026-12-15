import mongoose, { Schema } from 'mongoose';

const stickerSchema = new Schema(
  {
    creator: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, maxlength: 40 },
    description: { type: String, trim: true, maxlength: 140, default: '' },
    imageUrl: { type: String, default: '' }, // for uploaded image
    emoji: { type: String, default: '' }, // for emoji sticker
    category: {
      type: String,
      enum: ['Happy', 'Sad', 'Excited', 'Angry', 'Sleepy', 'Love', 'Funny', 'Random', 'Custom'],
      default: 'Custom',
    },
    visibility: { type: String, enum: ['private', 'room'], default: 'private' },
    room: { type: Schema.Types.ObjectId, ref: 'Room', default: null },
  },
  { timestamps: true }
);

stickerSchema.index({ creator: 1, createdAt: -1 });
stickerSchema.index({ room: 1, visibility: 1 });

export const CustomSticker = mongoose.model('CustomSticker', stickerSchema);
