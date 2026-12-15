import mongoose, { Schema } from 'mongoose';

const favSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    sticker: { type: Schema.Types.ObjectId, ref: 'CustomSticker', required: true },
  },
  { timestamps: true }
);

favSchema.index({ user: 1, sticker: 1 }, { unique: true });

export const StickerFavorite = mongoose.model('StickerFavorite', favSchema);
