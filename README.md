# Moodly 💜

**A little space for your favorite people.**

Moodly is a cute full-stack social web app for friendships: rooms, mood ratings, notes, a Friendship Jar of memories, custom emoji stickers, streaks, and notifications.

## Architecture & implementation plan

### Product goals
- Social friendship spaces (rooms) with invite links
- Mood tracking between friends using a 1–5 emoji scale
- Personal notes + memory saving (Friendship Jar)
- Custom emoji stickers (personal + room-shared)
- Streak tracking per room/day
- Notifications and responsive, cute UI

### Stack
- **Frontend:** React + Vite + TypeScript, Tailwind CSS, React Router, Framer Motion, Lucide, Axios
- **Backend:** Node.js + Express + TypeScript
- **DB:** MongoDB Atlas + Mongoose
- **Auth:** Email/username + password, bcrypt, JWT in HTTP-only cookie
- **Realtime:** Socket.IO foundation (server configured; events can be expanded)
- **Uploads:** Cloudinary (for sticker images when configured; emoji stickers work without it)

### Repo structure
```text
moodly/
  client/                 # React app
    src/
      components/         # Avatar, Modal, Loading
      context/            # AuthContext
      layouts/            # AppLayout (sidebar + mobile nav)
      lib/                # API client
      pages/              # Landing, Auth, Dashboard, Friends, Rooms, RoomDetail, Jar, Stickers, Notifications, Profile
      styles/             # Tailwind styles
      types/              # Shared TS types
  server/                 # Express API
    src/
      config/             # env validation, DB connection
      middleware/         # auth, error handler
      models/             # Mongoose schemas
      routes/             # auth, users, friends, rooms, ratings, memories, stickers, notifications, streaks, dashboard
      utils/              # helpers (token/cookie, mood map)
  docs/
```

### Data model (MongoDB)
- **Users**: identity, profile, password hash, preferences
- **FriendRequest**: from/to/status (pending/accepted/rejected/cancelled)
- **Friendship**: unique pairKey for accepted friends
- **Room**: name/description/emoji/owner/settings
- **RoomMember**: room/user/role (owner/moderator/member)
- **Invitation**: room/token/expiry/revoked/uses
- **Rating**: room/author/target/date/moodValue/moodEmoji/note/sticker snapshot (unique per author+target+room+date)
- **FriendshipMemory**: room/rating(optional)/author/relatedPerson/description/emoji/date
- **CustomSticker**: creator/name/emoji or imageUrl/category/visibility/room
- **StickerFavorite**: user/sticker
- **Notification**: user/type/title/message/link/readAt
- **Streak**: room/user/current/longest/total/lastActiveDate/activeDates

### Key API routes
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PATCH /api/auth/me`
- `GET /api/friends`, `GET /api/friends/search`, `POST /api/friends/request`, request accept/reject/cancel, remove friend
- `POST /api/rooms`, `GET /api/rooms`, `GET /api/rooms/:roomId`, join by invite, invitations, member role/remove
- `POST /api/ratings/room/:roomId`, `GET /api/ratings/room/:roomId?month=YYYY-MM`, history, delete
- `GET/POST /api/memories/room/:roomId`, `GET /api/memories/room/:roomId/random`, delete
- `GET/POST /api/stickers/*` (mine, room, upload, favorite, delete)
- `GET /api/notifications`, mark read
- `GET /api/streaks/room/:roomId/me`
- `GET /api/dashboard`
- `GET /api/health`

### Security & reliability
- bcrypt password hashing
- JWT in HTTP-only cookie (`SameSite=Lax` dev, `None+Secure` prod)
- Zod validation on inputs
- Auth middleware + room membership checks on protected resources
- Helmet, CORS allowlist, rate limiting, mongo-sanitize
- Unique DB indexes for usernames/emails/friend pairs/room membership/rating-per-day
- Historical ratings/memories preserve sticker snapshots; member removal revokes access but does not delete history
- Centralized error handler

## Local setup

### Prerequisites
- Node.js 20+
- MongoDB Atlas URI (or local MongoDB)
- (Optional) Cloudinary account for image sticker uploads

### 1) Configure env
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```
Edit `server/.env` with your real `MONGODB_URI` and a strong `JWT_SECRET`.

### 2) Install
```bash
cd server && npm install
cd ../client && npm install
```

### 3) Run
Terminal 1:
```bash
cd server
npm run dev
```
Terminal 2:
```bash
cd client
npm run dev
```
- Client: http://localhost:5173
- API: http://localhost:5001/api/health

## Tests
```bash
cd server && npm test
cd client && npm test
```

## Deployment (recommended)
- **Frontend:** Vercel (set `VITE_API_URL` to your deployed API `/api` URL)
- **Backend:** Render/Railway (set all server env vars; `CLIENT_URL` must match frontend origin; `NODE_ENV=production`)
- **DB:** MongoDB Atlas
- **Images:** Cloudinary

### Production notes
- Use HTTPS in production so secure cookies work.
- Set `CLIENT_URL` to the exact frontend origin.
- Set `INVITE_BASE_URL` to `https://your-frontend/join`.
- Do not commit `.env` files.

## Feature status (implemented in this codebase)
- ✅ Landing page, auth (register/login/logout), profile setup/edit
- ✅ Friends (search, request/accept/reject/cancel/remove)
- ✅ Rooms (create, list, invite link, join by token, member roles/removal basics)
- ✅ Mood calendar with 1–5 emoji slider, notes, save to MongoDB
- ✅ Rating history API + room recent ratings view
- ✅ Friendship Jar (room memories, random memory, save-on-rating)
- ✅ Custom emoji stickers (create/list/delete, use in rating, snapshot preserved)
- ✅ Streak tracking per room (DB-backed, per-day dedupe)
- ✅ Notifications (DB-backed, list/mark read) + Socket.IO server foundation
- ✅ Responsive Moodly UI
- ⚠️ To extend for full production hardening: email/password reset flow, richer notification real-time fanout, Cloudinary profile uploads UI, moderation UI, pagination on all lists, more automated integration/e2e tests, and CI.

## Manual QA checklist
- Register 2 users, complete profiles
- Send/accept friend request
- Create room, copy invite, join as second user
- Add rating on calendar date with note + sticker + "save to jar"
- Confirm rating appears on calendar and recent ratings
- Open Jar / random memory
- Check streak increments once per day
- Verify notifications endpoint shows events
- Refresh page and confirm data persists (MongoDB)
