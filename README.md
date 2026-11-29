# The Midnight Café ☕

> *"Different cities. Same little café. Every night."* — Sangli ↔ Pune

A private, real-time multiplayer pixel-art virtual café built for two people in a long-distance relationship.

## Highlights

- **Explorable 2D Pixel-Art Café (Phaser 3)**:
  - Main Café hall with rainy windows, animated curtains, fireplace hearth, coffee counter with live Barista table delivery, glowing lamps, decorative clock, paintings, Wish Corkboard, Mailbox, and Wall Map.
  - **Unlockable Wings**: East **Secret Library**, South-West **Secret Moonlight Garden** (with Koi Pond & flower beds), and South-East **Private Movie Room** with synchronized video playback, chat, and popcorn reactions.
  - **Dynamic Sky & Weather**: 6 time-of-day atmospheres (`sunrise` → `midnight`) and 6 dynamic weather modes (`gentle_rain`, `thunderstorm`, `wind` with falling leaves, `snowfall`, `starry_clear`, `cozy_fog`).
  - **Shared Virtual Pet**: Adopt a café kitty (5 breeds + 4 accessories) that appears inside the café with real-time Feed / Play / Pet / Nap stats.
- **14 Menu Items & Drink Customization**: Espresso, Cappuccino, Latte, Americano, Vanilla Latte, Hot Chocolate, Caramel Macchiato, Matcha Latte, Lavender Tea, Strawberry Milkshake, Iced Coffee, plus Butter Croissant, Cinnamon Roll, and Strawberry Shortcake — with cup size, milk, sweetness, and topping options plus multi-step consumption animations.
- **15 Real-Time 2-Player + Solo Practice Mini-Games**:
  1. Tic-Tac-Toe
  2. Connect Four
  3. Rock Paper Scissors
  4. Midnight Word Guess
  5. Memory Matching
  6. Couple Trivia (custom questions supported)
  7. Midnight Bowling
  8. Rhythm Battle
  9. Cook Together (7 unlockable recipes)
  10. Moonlit Pond Fishing (unlockable fish collection)
  11. Espresso Kart Racing
  12. Cozy Claw Machine (unlockable plushie shelf)
  13. Café Pictionary (live synced drawing strokes)
  14. Dots & Boxes
  15. Starlight Battleship
- **Relationship World & Communication**:
  - **14 Couple Interactions** (`Hug`, `Hold Hands`, `Kiss`, `Blow Kiss`, `Wave`, `Dance`, `High-Five`, `Sit Together`, `Lean Close`, `Laugh`, `Tear Up`, `Sleepy`, `Coffee`, `Heart`) with proximity auto-walk.
  - **Open When Letters & Memory Jar**: Wax-sealed letters with themes, scheduled unlock dates, private recipient delivery, and monthly Memory Jar slip ceremonies.
  - **Memories Wall & Chronological Timeline**: Draggable Polaroids with location/description notes, fullscreen lightbox, and relationship milestones timeline.
  - **Wish Corkboard & Sangli ↔ Pune Map**: Drag-and-drop wish sticky notes, ~235 km Sangli–Pune animated train route map, reunion countdown, travel wishlist, and playable Virtual Express Journey.
  - **Voice Cassettes, Stargazing, Spotify & Soundscape**: Record retro voice tapes, stargaze with shooting stars, listen to shared Spotify soundtracks, or mix Howler.js lo-fi, rain, and hearth audio.

## Local Development

```bash
npm install
npm run generate:audio
npm run dev
```

Without Supabase environment variables configured, The Midnight Café automatically runs in **Local Two-Tab Sandbox Mode** (syncing in real time across two browser tabs via `BroadcastChannel` + `localStorage` + `sessionStorage`).

## Connecting Supabase (Cross-Device Multiplayer)

1. Create a free Supabase project.
2. Open the **SQL Editor** in your Supabase Dashboard and execute **both** migrations in order:
   - [`supabase/migrations/001_midnight_cafe_schema.sql`](./supabase/migrations/001_midnight_cafe_schema.sql)
   - [`supabase/migrations/002_full_world_schema.sql`](./supabase/migrations/002_full_world_schema.sql)
3. Copy `.env.example` to `.env` and set:
   ```env
   VITE_SUPABASE_URL=your-project-url
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```
4. Deploy to Vercel (using [`vercel.json`](./vercel.json)) or Netlify with those environment variables configured.
