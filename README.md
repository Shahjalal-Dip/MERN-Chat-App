# MERN Chat App

A production-hardened, real-time chat application built with **MongoDB, Express, React, Node.js, Socket.IO, Tailwind CSS, DaisyUI, and Zustand**.

## Features

- **Authentication & Session Security**: `httpOnly` cookie JWT authentication, `/api/auth/me` session hydration, Zod validation, `bcryptjs` hashing, `helmet` headers, and rate limiting.
- **1-to-1 & Group Chats**: Deduplicated DM conversations (`participantsKey` unique index), group creation, admin member management, rename, and leave flows.
- **Real-Time Messaging (Socket.IO)**: Cookie-authenticated WebSocket handshake, multi-tab online presence & `lastSeenAt`, typing indicators, server-authoritative message delivery, and reconnect catch-up.
- **Rich Message UX**: Cursor-based pagination, in-chat & global message search, emoji reactions, inline editing, soft-deletion, read/delivery receipts, unread badges, and image/file attachments (`multer` v2).
- **Responsive & Accessible UI**: Mobile-first split/stacked layout with Back navigation, semantic controls, keyboard accessibility, and graceful avatar fallbacks.

## Project Structure

```text
backend/
  config/         # Zod env validation & Pino structured logger
  controllers/    # Auth, User, Conversation, Message handlers
  db/             # MongoDB connection & graceful disconnect
  middleware/     # JWT auth guard, Multer upload validation, centralized error handler
  models/         # User, Conversation, Message Mongoose schemas & indexes
  routes/         # Express routers (/api/auth, /api/users, /api/conversations, /api/messages)
  socket/         # Authenticated Socket.IO server & room delivery
  validators/     # Zod request schemas
frontend/
  src/
    components/   # Sidebar, MessageContainer, Modals, Avatar, ErrorBoundary
    context/      # AuthContext & SocketContext
    hooks/        # API & Socket event hooks
    lib/          # Unified fetch client & URL resolvers
    pages/        # Home, Login, SignUp
    utils/        # Date/time/file formatting helpers
    zustand/      # Centralized chat store
tests/            # Backend API & Socket.IO integration tests (Vitest + Supertest + MongoMemoryServer)
render.yaml       # Render Blueprint for backend API + WebSocket service
vercel.json       # Vercel config for frontend SPA deployment
```

## Environment Variables

Copy `.env.example` to `.env` in the repository root for local backend development, and see `frontend/.env.example` for Vercel frontend builds:

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `PORT` | No | `5000` | Express & Socket.IO server port |
| `NODE_ENV` | No | `development` | `development`, `production`, or `test` |
| `MONGO_DB_URI` | Yes | — | MongoDB connection string |
| `JWT_SECRET` | Yes | — | Secret key for signing JWT cookies (16+ chars, 32+ recommended) |
| `CLIENT_URL` | No | `http://localhost:3000` | Comma-separated allowed CORS/Socket.IO origins (supports `*` wildcards for Vercel preview URLs) |
| `COOKIE_SAME_SITE` | No | `none` in prod, `lax` in dev | Cookie `SameSite` policy (`none` required for cross-origin Vercel + Render cookies) |
| `SERVE_FRONTEND` | No | `false` | Set `"true"` only if serving `frontend/dist` directly from Express |
| `MAX_FILE_SIZE_MB` | No | `5` | Maximum attachment upload size in MB (max `25`) |
| `VITE_SERVER_URL` | Vercel only | `""` (Vite proxy) | Deployed Render backend URL (e.g. `https://mern-chat-app-api.onrender.com`) |

## Local Development

1. Install dependencies:
   ```bash
   npm install
   npm install --prefix frontend
   ```
2. Configure `.env` from `.env.example`.
3. Start the backend server (`http://localhost:5000`) and Vite frontend (`http://localhost:3000`, proxying `/api`, `/uploads`, and `/socket.io`):
   ```bash
   npm run dev
   npm run dev --prefix frontend
   ```

## Deploying Frontend on Vercel & Backend on Render

### 1. Deploy Backend on Render
You can use the included [`render.yaml`](./render.yaml) Blueprint or create a **Web Service** manually:
- **Root Directory**: `.` (repo root)
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Health Check Path**: `/api/health`
- **Environment Variables**:
  - `NODE_ENV=production`
  - `MONGO_DB_URI=<your-mongodb-atlas-uri>`
  - `JWT_SECRET=<strong-random-32+-char-secret>`
  - `COOKIE_SAME_SITE=none`
  - `SERVE_FRONTEND=false`
  - `CLIENT_URL=https://your-app.vercel.app` (update after Vercel deploys; supports comma-separated origins and wildcards like `https://your-app-*.vercel.app`)

> **Note on file uploads on Render:** Render's free filesystem is ephemeral across restarts/redeploys. For persistent production file storage, swap `multer` disk storage in `backend/middleware/upload.js` for S3 / Cloudinary / R2, or attach a Render Persistent Disk mounted at `backend/uploads`.

### 2. Deploy Frontend on Vercel
Import the repository on Vercel (works with either Root Directory `.` via [`vercel.json`](./vercel.json) or Root Directory `frontend` via [`frontend/vercel.json`](./frontend/vercel.json)):
- **Environment Variables**:
  - `VITE_SERVER_URL=https://your-render-service.onrender.com` (no trailing slash)
- After Vercel provides your `.vercel.app` domain, copy it into Render's `CLIENT_URL` environment variable and redeploy Render if needed.

## Testing & Linting

```bash
# Backend lint & integration tests
npm run lint
npm test

# Frontend lint, unit/component tests & production build
npm --prefix frontend run lint
npm --prefix frontend test
npm --prefix frontend run build
```
