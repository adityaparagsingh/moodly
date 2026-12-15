import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const userSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 80 },
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      minlength: 3,
      maxlength: 30,
      match: /^[a-z0-9_\.]+$/,
    },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    phone: { type: String, unique: true, sparse: true, trim: true, default: undefined },
    passwordHash: { type: String, required: true },
    displayName: { type: String, trim: true, maxlength: 50, default: '' },
    bio: { type: String, trim: true, maxlength: 280, default: '' },
    avatarUrl: { type: String, default: '' },
    dateOfBirth: { type: Date, default: null },
    hobbies: { type: [String], default: [] },
    favoriteColor: { type: String, default: '' },
    favoriteMusic: { type: String, default: '' },
    favoriteFood: { type: String, default: '' },
    favoriteMovie: { type: String, default: '' },
    otherInterests: { type: String, default: '' },
    profileCompleted: { type: Boolean, default: false },
    timezone: { type: String, default: 'UTC' },
  },
  { timestamps: true }
);

userSchema.index({ username: 1 }, { unique: true });
userSchema.index({ email: 1 }, { unique: true });

export type UserDoc = InferSchemaType<typeof userSchema> & { _id: mongoose.Types.ObjectId };
export const User = mongoose.model('User', userSchema);
