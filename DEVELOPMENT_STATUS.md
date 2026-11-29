# The Midnight Café — Development Status

**Tagline:** *"Different Cities. Same Little Café. Every Night."* (Sangli ↔ Pune)

## Phase Tracker

| Phase | Area | Status | Notes |
|---|---|---|---|
| 1 | Foundation, Auth, Private Rooms, Zustand + React Router, SQL Schema | ✅ Complete | `001_midnight_cafe_schema.sql`, `002_full_world_schema.sql`, `useCafeStore.ts`, `BrowserRouter`, `vercel.json` |
| 2 | Pixel-Art Phaser 2D World, Wing Architecture, Props & Nameplates | ✅ Complete | `Phaser.CANVAS`, `ResizeObserver`, Secret Library, Secret Garden, Movie Room, Mailbox, Wishboard, Map, Clock, Pet |
| 3 | Real-Time Multiplayer Sync, Presence, Moods & Proximity Emotes | ✅ Complete | Supabase Realtime + `LocalBackend` dual sync, 14 couple interactions w/ auto-walk, Mood Corner |
| 4 | Café Menu, Customization, Barista Delivery, Dynamic Weather & Sky | ✅ Complete | 14 menu items + size/milk/sweetness/topping customization, 6 weather states (+ wind leaves), 6 time-of-day tints |
| 5 | Relationship Features: Open When Letters, Jar, Timeline, Voice, Surprises | ✅ Complete | Wax-sealed private letters, scheduled unlocks, Memory Jar slips, cassette voice deck, Stargazing overlay |
| 6 | 15-Game Multiplayer + Solo Practice Arcade | ✅ Complete | Tic-Tac-Toe, Connect Four, RPS, Word Guess, Memory Match, Trivia, Bowling, Rhythm Battle, Cook Together (7 recipes), Fishing, Kart Racing, Claw Machine, Pictionary, Dots & Boxes, Battleship |
| 7 | Café Coins Economy, Shared Expansions, Virtual Pet & Achievements | ✅ Complete | Shared wing unlocks, wallpaper/floor styles, virtual cat adoption/care, 12 achievements, Special Events + celebration mode |
| 8 | Sangli × Pune Distance Map, Wish Board, Synchronized Movie Room | ✅ Complete | Illustrated ~235 km Sahyadri railway map, countdown, virtual express mini-game, corkboard wishes, synced cinema |
| 9 | Polish, Automated Tests, Typecheck & Production Build | ✅ Complete | `tsc -b`, `vitest run` (6 files, 18 tests), and `vite build` verified green |

## Architecture Notes
- **Dual Backend Abstraction (`src/lib/backend/`):** Uses `SupabaseBackend` (Auth + Postgres + Storage + Realtime) when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are configured, falling back seamlessly to `LocalBackend` (`BroadcastChannel` + `localStorage` + per-tab `sessionStorage`) for zero-config two-tab play.
- **Persistent Canvas Mounting:** `PhaserCafeCanvas` remains mounted underneath React Router routes so navigating across views never destroys or blanks the WebGL/Canvas context.
