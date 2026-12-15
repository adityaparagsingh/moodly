import mongoose, { Schema } from 'mongoose';

const roomSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    description: { type: String, trim: true, maxlength: 280, default: '' },
    imageUrl: { type: String, default: '' },
    emoji: { type: String, default: '💜' },
    owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    visibility: { type: String, enum: ['private', 'invite'], default: 'invite' },
    timezone: { type: String, default: 'UTC' },
    stickerUploadsEnabled: { type: Boolean, default: true },
  },
  { timestamps: true }
);

roomSchema.index({ owner: 1 });

export const Room = mongoose.model('Room', roomSchema);
