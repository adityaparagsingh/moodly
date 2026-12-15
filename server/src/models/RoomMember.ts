import mongoose, { Schema } from 'mongoose';

const roomMemberSchema = new Schema(
  {
    room: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['owner', 'moderator', 'member'], default: 'member' },
    joinedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

roomMemberSchema.index({ room: 1, user: 1 }, { unique: true });
roomMemberSchema.index({ user: 1 });

export const RoomMember = mongoose.model('RoomMember', roomMemberSchema);
