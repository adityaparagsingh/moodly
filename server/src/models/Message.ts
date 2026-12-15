import mongoose, { Schema } from 'mongoose';

const messageSchema = new Schema(
  {
    conversationKey: { type: String, required: true, index: true }, // sorted "userA:userB"
    from: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    to: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, trim: true, maxlength: 2000 },
    readAt: { type: Date, default: null },
  },
  { timestamps: true }
);

messageSchema.index({ conversationKey: 1, createdAt: -1 });
messageSchema.index({ to: 1, readAt: 1 });

export const Message = mongoose.model('Message', messageSchema);
