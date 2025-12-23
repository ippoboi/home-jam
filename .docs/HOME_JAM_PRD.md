This PRD outlines "JamSync," a full-stack Next.js and Supabase application designed to bypass Spotify’s platform restrictions by allowing Free users to participate in synchronized listening sessions via a "Broadcast" architecture.[1][2]

## Product Objective

The objective is to provide a "Zero-Friction" social listening experience where the **Premium Host** broadcasts their session to **Free Guests**, enabling remote playback on mobile and PC that Spotify normally restricts for non-paying users.[3][4]

## MVP Feature Set

### 1. Authentication & Session Management

- **Host (Premium):** Sign in via Spotify OAuth 2.0 with `user-read-playback-state` and `user-modify-playback-state` scopes.[5][6]
- **Guest (Free/Any):** "Quick Join" via room code or link; uses Supabase Auth (Magic Link or Guest) to maintain a persistent profile.

### 2. The "Virtual" Queue

- **Real-time Collaboration:** Guests can search the Spotify catalog (`GET /v1/search`) and push tracks to a Supabase-managed queue.[7]
- **Host Override:** The Host has exclusive rights to reorder, delete, or "Force Play" tracks.[8]

### 3. Audio Synchronization (The Workaround)

- **Primary Method (Metadata Sync):** The app tracks the Host's `progress_ms`. For Guests, the app renders a real-time progress bar.[1]
- **Secondary Method (Audio Proxy):** To solve the "Free User Playback" issue, the app implements a **YouTube Audio Fallback**:
  - The system automatically fetches a high-quality audio stream from YouTube for the current Spotify track ID.[9][10]
  - Free users listen to the YouTube stream, perfectly synced to the Host's Spotify timestamp via Supabase Realtime.[11]

## Technical Architecture

| Layer            | Technology                 | Purpose                                                            |
| :--------------- | :------------------------- | :----------------------------------------------------------------- |
| **Frontend**     | Next.js 15/16 (App Router) | Client interface, room UI, and state management.                   |
| **Backend**      | Next.js API Routes         | Handling Spotify API tokens and session creation.                  |
| **Database**     | Supabase (PostgreSQL)      | Storing room state, track queues, and user data.                   |
| **Real-time**    | Supabase Realtime          | Broadcasting the current `track_id` and `timestamp` to all guests. |
| **Client State** | TanStack Query             | Efficient caching of search results and track metadata.            |

## Data Schema (Supabase)

### `rooms` Table

- `id`: UUID (Primary Key)
- `host_id`: UUID (FK to users)
- `current_track_id`: String (Spotify URI)
- `is_playing`: Boolean
- `last_sync_at`: Timestamp (Used to calculate drift)[1]

### `queue` Table

- `id`: UUID
- `room_id`: UUID (FK to rooms)
- `track_data`: JSONB (Metadata: title, artist, art)
- `added_by`: UUID
- `votes`: Integer (For community-based ranking)[12]

## Implementation Roadmap (3-Week Sprint)

- **Week 1: Foundation.** Set up Next.js + Supabase; implement Spotify OAuth and basic room creation logic.[13]
- **Week 2: Sync Engine.** Build the Supabase Realtime listener to broadcast Host playback state to Guests.[14]
- **Week 3: The "Free User" Bridge.** Integrate the YouTube API fallback to allow Free users to hear audio on mobile/PC without Spotify Premium.[10][9]

## Key Constraints & Risks

- **Spotify API 2025 Limits:** New applications are capped at 25 "Extended Access" users until the app is reviewed and approved by Spotify.[15][16]
- **Audio Drift:** Network latency may cause 100-500ms drift; the app must implement a "Catch-up" logic to re-sync Guests every 10 seconds.[1]
- **YouTube ToS:** To ensure compliance, the fallback should use official YouTube Embeds or IFrame API rather than direct audio extraction.[9]

[1](https://github.com/hfellerhoff/listentogether)
[2](https://community.spotify.com/t5/Spotify-for-Developers/I-want-to-create-something-which-can-use-to-sync-music-streaming/td-p/6271944)
[3](https://community.spotify.com/t5/Spotify-for-Developers/Premium-Required-quot-When-Attempting-to-Play-Track-via-API/td-p/6263971)
[4](https://community.latenode.com/t/do-i-need-a-paid-spotify-subscription-to-use-their-api-features/36112)
[5](https://developer.spotify.com/documentation/web-api)
[6](https://github.com/spotify/spotify-web-api-ts-sdk/blob/main/README.md)
[7](https://apidog.com/blog/spotify-web-api/)
[8](https://imusician.pro/en/resources/blog/spotify-jam-a-new-real-time-collaborative-feature-for-up-to-32-users)
[9](https://www.reddit.com/r/SideProject/comments/111cu7w/i_made_a_website_that_converts_between_youtube/)
[10](https://n8n.io/workflows/2853-spotify-to-youtube-playlist-synchronization/)
[11](https://zapier.com/apps/spotify/integrations/youtube)
[12](https://www.reddit.com/r/spotify/comments/t79025/social_extension_of_spotify_that_allows_you_to/)
[13](https://developer.spotify.com/documentation/web-api/tutorials/getting-started)
[14](https://api.aly.com.tr/blog/real-time-spotify-data-how)
[15](https://developer.spotify.com/blog/2025-04-15-updating-the-criteria-for-web-api-extended-access)
[16](https://www.reddit.com/r/truespotify/comments/1l2am4i/spotify_just_killed_indie_development_with_their/)
