# JamSync: Product Requirements Document (PRD)

JamSync is a full-stack Next.js and Neon-powered application designed to enable synchronized social listening sessions. It bridges the gap between Spotify Premium and Free users by providing a "Broadcast" architecture where a Premium Host can share their playback state with any guest, regardless of their Spotify subscription level.

## Product Objective

To provide a "Zero-Friction" social listening experience. A **Premium Host** broadcasts their session to **Guests** (Free or Premium), enabling remote playback on mobile and PC. For Free users, the app automatically switches to a YouTube audio stream perfectly synced to the Host's Spotify playback.

---

## MVP Feature Set

### 1. Authentication & Session Management

- **Host (Premium):**
  - Sign in via Spotify OAuth 2.0 using **Better Auth**.
  - Required Scopes: `user-read-playback-state`, `user-modify-playback-state`, `user-read-currently-playing`, `streaming`.
- **Guest (Free/Any):**
  - "Quick Join" via room code or unique URL.
  - Uses **Better Auth Anonymous Plugin** to create temporary sessions without sign-up.
  - Guests can optionally link their Spotify account later if desired.

### 2. Collaborative Virtual Queue

- **Real-time Search:** All users can search the Spotify catalog (`GET /v1/search`) and preview tracks.
- **Shared Queue:** Guests push tracks to the shared queue stored in **Neon Postgres**.
- **Host Controls:** Only the Host can:
  - Reorder tracks.
  - Skip/Pause/Play tracks.
  - "Force Play" a track immediately.
  - Clear the queue.

### 3. Audio Synchronization Engine

- **Host Playback:** The Host plays music via the Spotify Web Playback SDK or their native Spotify app.
- **State Broadcast:** Every 2-5 seconds, the app polls the Host's playback state and broadcasts it via **Pusher**.
- **Sync Payload:** Includes `track_id`, `is_playing`, `progress_ms`, and a server-side `timestamp`.
- **Guest Playback (Free - The Bridge):**
  - A backend service identifies the best YouTube match for the current Spotify track.
  - The `react-player` component renders a hidden YouTube player that seeks to the Host's `progress_ms`.
  - **Drift Correction:** Automatic "Catch-up" logic re-syncs the YouTube player if it drifts more than 500ms from the Host.

---

## Technical Stack

| Layer                   | Technology                | Purpose                                                       |
| :---------------------- | :------------------------ | :------------------------------------------------------------ |
| **Framework**           | Next.js 15+ (App Router)  | Core application architecture.                                |
| **Auth**                | Better Auth               | Spotify OAuth for Host; Anonymous Auth for Guests.            |
| **Database**            | Neon Tech (PostgreSQL)    | Serverless Postgres for rooms, queue, and user data.          |
| **ORM**                 | Prisma ORM                | Type-safe database interactions with Neon.                    |
| **Real-time**           | Pusher                    | Low-latency broadcasting of playback state and queue updates. |
| **Spotify Integration** | `@spotify/web-api-ts-sdk` | Official TS SDK for Spotify API interaction.                  |
| **Audio Playback**      | `react-player`            | Handling YouTube fallback playback.                           |
| **State Mgmt**          | TanStack Query (v5)       | Server-state caching and fetching search results.             |
| **Styling**             | Tailwind CSS 4            | Minimal, high-performance styling.                            |
| **Icons**               | Lucide React              | Modern icon set.                                              |

---

## Environment Variables

A `.env.local` file is required with the following keys:

```bash
# Database (Neon)
DATABASE_URL=postgresql://user:pass@ep-hostname.region.aws.neon.tech/neondb?sslmode=require

# Better Auth
BETTER_AUTH_SECRET=your_generated_secret
BETTER_AUTH_URL=http://localhost:3000

# Spotify
SPOTIFY_CLIENT_ID=your_spotify_client_id
SPOTIFY_CLIENT_SECRET=your_spotify_client_secret

# Pusher (Real-time)
PUSHER_APP_ID=your_app_id
PUSHER_KEY=your_key
PUSHER_SECRET=your_secret
NEXT_PUBLIC_PUSHER_CLUSTER=your_cluster

# YouTube (Search API)
YOUTUBE_API_KEY=your_google_cloud_youtube_api_key

# App Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## Data Schema (Prisma)

```prisma
model Room {
  id             String   @id @default(uuid())
  hostId         String
  roomCode       String   @unique
  currentTrackId String?
  isPlaying      Boolean  @default(false)
  progressMs     Int      @default(0)
  lastSyncAt     DateTime @default(now())

  queue          QueueItem[]
}

model QueueItem {
  id        String @id @default(uuid())
  roomId    String
  room      Room   @relation(fields: [roomId], references: [id])
  trackUri  String
  trackData Json
  addedById String
  position  Int
}
```

---

## Proposed Libraries

```bash
# Auth & DB
pnpm add better-auth @prisma/client
pnpm add -D prisma

# Real-time & Playback
pnpm add pusher pusher-js react-player @spotify/web-api-ts-sdk

# Core & State
pnpm add @tanstack/react-query lucide-react clsx tailwind-merge
```

---

## Implementation Roadmap

### Phase 1: Foundation

- [ ] Initialize Next.js 15 project.
- [ ] Set up Neon Postgres and Prisma ORM.
- [ ] Configure Better Auth with Spotify and Anonymous plugins.

### Phase 2: Room & Queue

- [ ] Implement `createRoom` and `joinRoom` logic.
- [ ] Build search interface and `addToQueue` mutation.
- [ ] Set up Pusher channels for real-time queue updates.

### Phase 3: Sync Engine

- [ ] Build Host side playback tracker (polling + broadcasting).
- [ ] Implement Guest side listener (Pusher) and `react-player` sync.
- [ ] Build Spotify-to-YouTube search mapping service.

### Phase 4: Polish

- [ ] Add Host controls (Skip, Play/Pause).
- [ ] Implement "Catch-up" sync logic.
- [ ] Basic Dark-mode UI with Tailwind CSS 4.
