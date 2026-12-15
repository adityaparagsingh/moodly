import mongoose, { Schema } from 'mongoose';

const friendshipSchema = new Schema(
  {
    users: { type: [{ type: Schema.Types.ObjectId, ref: 'User' }], required: true },
    pairKey: { type: String, required: true, unique: true }, // sorted "id1:id2"
  },
  { timestamps: true }
);

friendshipSchema.index({ pairKey: 1 }, { unique: true });
friendshipSchema.index({ users: 1 });

export const Friendship = mongoose.model('Friendship', friendshipSchema);
