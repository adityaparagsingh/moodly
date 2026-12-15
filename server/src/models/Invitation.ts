import mongoose, { Schema } from 'mongoose';

const invitationSchema = new Schema(
  {
    room: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
    token: { type: String, required: true, unique: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    expiresAt: { type: Date, default: null },
    revokedAt: { type: Date, default: null },
    maxUses: { type: Number, default: null },
    uses: { type: Number, default: 0 },
  },
  { timestamps: true }
);

invitationSchema.index({ token: 1 }, { unique: true });
invitationSchema.index({ room: 1 });

export const Invitation = mongoose.model('Invitation', invitationSchema);
