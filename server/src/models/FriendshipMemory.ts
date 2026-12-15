import mongoose, { Schema } from 'mongoose';

const memorySchema = new Schema(
  {
    room: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
    rating: { type: Schema.Types.ObjectId, ref: 'Rating', default: null },
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    relatedPerson: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    title: { type: String, trim: true, maxlength: 100, default: '' },
    description: { type: String, required: true, trim: true, maxlength: 1000 },
    emoji: { type: String, default: '💜' },
    visibility: { type: String, enum: ['room', 'private'], default: 'room' },
    memoryDate: { type: String, required: true }, // YYYY-MM-DD
  },
  { timestamps: true }
);

memorySchema.index({ room: 1, createdAt: -1 });
memorySchema.index({ room: 1, rating: 1 });
memorySchema.index({ author: 1 });

export const FriendshipMemory = mongoose.model('FriendshipMemory', memorySchema);
