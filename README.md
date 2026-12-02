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
    lib/          # Unified fetch client
    pages/        # Home, Login, SignUp
    utils/        # Date/time/file formatting helpers
    zustand/      # Centralized chat store
tests/            # Backend API & Socket.IO integration tests (Vitest + Supertest + MongoMemoryServer)
```

## Environment Variables

Copy `.env.example` to `.env` in the repository root:

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `PORT` | No | `5000` | Express & Socket.IO server port |
| `NODE_ENV` | No | `development` | `development`, `production`, or `test` |
| `MONGO_DB_URI` | Yes | — | MongoDB connection string |
| `JWT_SECRET` | Yes | — | Secret key for signing JWT cookies (16+ chars, 32+ recommended) |
| `CLIENT_URL` | No | `http://localhost:3000` | Comma-separated allowed CORS/Socket.IO origins |
| `MAX_FILE_SIZE_MB` | No | `5` | Maximum attachment upload size in MB (max `25`) |
| `VITE_SERVER_URL` | No | `window.location.origin` | Optional frontend override when API/Socket run on a separate origin |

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

## Production Build & Start

```bash
npm run build
NODE_ENV=production npm start
```
