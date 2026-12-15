export type User = {
  id: string;
  fullName: string;
  username: string;
  email: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  dateOfBirth?: string | null;
  hobbies: string[];
  favoriteColor: string;
  favoriteMusic: string;
  favoriteFood: string;
  favoriteMovie: string;
  otherInterests: string;
  profileCompleted: boolean;
  timezone: string;
};

export type Room = {
  id: string;
  name: string;
  description: string;
  emoji: string;
  imageUrl: string;
  owner: string;
  visibility: 'private' | 'invite';
  timezone: string;
  stickerUploadsEnabled: boolean;
  myRole?: 'owner' | 'moderator' | 'member';
  createdAt?: string;
};

export type RoomMember = {
  id: string;
  role: 'owner' | 'moderator' | 'member';
  joinedAt: string;
  user: { id: string; fullName: string; username: string; displayName: string; avatarUrl: string; bio: string };
};

export type Rating = {
  id: string;
  room: string;
  author: { id: string; username: string; displayName: string; avatarUrl: string } | string;
  targetUser: { id: string; username: string; displayName: string; avatarUrl: string } | string;
  date: string;
  moodValue: number;
  moodEmoji: string;
  note: string;
  customSticker?: string | null;
  stickerSnapshot?: { name: string; imageUrl: string; emoji: string; category: string } | null;
  createdAt: string;
};

export type Memory = {
  id: string;
  room: string;
  rating: string | null;
  author: { id: string; username: string; displayName: string; avatarUrl: string } | string;
  relatedPerson: { id: string; username: string; displayName: string; avatarUrl: string } | string | null;
  title: string;
  description: string;
  emoji: string;
  visibility: 'room' | 'private';
  memoryDate: string;
  createdAt: string;
};

export type Sticker = {
  id: string;
  creator: any;
  name: string;
  description: string;
  imageUrl: string;
  emoji: string;
  category: string;
  visibility: 'private' | 'room';
  room: string | null;
  createdAt: string;
};
