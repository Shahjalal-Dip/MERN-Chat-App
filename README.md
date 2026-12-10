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
backend/          # Self-contained Express + Socket.IO server (own package.json, node_modules, .env)
  config/         # Zod env validation & Pino structured logger
  controllers/    # Auth, User, Conversation, Message handlers
  db/             # MongoDB connection & graceful disconnect
  middleware/     # JWT auth guard, Multer upload validation, centralized error handler
  models/         # User, Conversation, Message Mongoose schemas & indexes
  routes/         # Express routers (/api/auth, /api/users, /api/conversations, /api/messages)
  socket/         # Authenticated Socket.IO server & room delivery
  validators/     # Zod request schemas
frontend/         # Self-contained React + Vite SPA (own package.json, node_modules)
  src/
    components/   # Sidebar, MessageContainer, Modals, Avatar, ErrorBoundary
    context/      # AuthContext & SocketContext
    hooks/        # API & Socket event hooks
    lib/          # Unified fetch client & URL resolvers
    pages/        # Home, Login, SignUp
    utils/        # Date/time/file formatting helpers
    zustand/      # Centralized chat store
tests/            # Backend API & Socket.IO integration tests (Vitest + Supertest + MongoMemoryServer)
```

## Environment Variables

Copy `backend/.env.example` to `backend/.env` for local backend development, and see `frontend/.env.example` for Vercel frontend builds:

| Variable | Location | Required | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `PORT` | `backend/.env` | No | `5000` | Express & Socket.IO server port |
| `NODE_ENV` | `backend/.env` | No | `development` | `development`, `production`, or `test` |
| `MONGO_DB_URI` | `backend/.env` | Yes | — | MongoDB connection string |
| `JWT_SECRET` | `backend/.env` | Yes | — | Secret key for signing JWT cookies (16+ chars, 32+ recommended) |
| `CLIENT_URL` | `backend/.env` | No | `http://localhost:3000` | Comma-separated allowed CORS/Socket.IO origins (supports `*` wildcards for Vercel previews) |
| `COOKIE_SAME_SITE` | `backend/.env` | No | `none` in prod, `lax` in dev | Cookie `SameSite` policy (`none` required for cross-origin Vercel + Render cookies) |
| `SERVE_FRONTEND` | `backend/.env` | No | `false` | Set `"true"` only if serving `frontend/dist` directly from Express |
| `MAX_FILE_SIZE_MB` | `backend/.env` | No | `5` | Maximum attachment upload size in MB (max `25`) |
| `VITE_SERVER_URL` | Vercel / `frontend/.env` | Vercel only | `""` (Vite proxy) | Deployed Render backend URL (e.g. `https://mern-chat-app-api.onrender.com`) |

## Local Development

1. Install dependencies in `backend` and `frontend`:
   ```bash
   npm install --prefix backend
   npm install --prefix frontend
   ```
2. Configure `backend/.env` from `backend/.env.example`.
3. Start the backend server (`http://localhost:5000`) and Vite frontend (`http://localhost:3000`, proxying `/api`, `/uploads`, and `/socket.io`):
   ```bash
   npm run dev --prefix backend
   npm run dev --prefix frontend
   ```

## Deploying Frontend on Vercel & Backend on Render

### 1. Deploy Backend on Render
Create a **Web Service** pointing to this repository:
- **Root Directory**: `backend`
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Health Check Path**: `/api/health`
- **Environment Variables**:
  - `NODE_ENV=production`
  - `MONGO_DB_URI=<your-mongodb-atlas-uri>`
  - `JWT_SECRET=<strong-random-32+-char-secret>`
  - `COOKIE_SAME_SITE=none`
  - `SERVE_FRONTEND=false`
  - `CLIENT_URL=https://your-app.vercel.app` (supports comma-separated origins and wildcards like `https://your-app-*.vercel.app`)

### 2. Deploy Frontend on Vercel
Create a Vercel project with **Root Directory** set to `frontend` (or run `vercel --prod` inside `frontend/`):
- **Framework Preset**: Vite
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variables**:
  - `VITE_SERVER_URL=https://your-render-service.onrender.com` (no trailing slash)

## Testing & Linting

```bash
# Backend lint & integration tests
npm run lint --prefix backend
npm test --prefix backend

# Frontend lint, unit/component tests & production build
npm run lint --prefix frontend
npm test --prefix frontend
npm run build --prefix frontend
```
