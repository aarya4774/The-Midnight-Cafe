-- ============================================================================
-- The Midnight Café — Phase 2 Expansion Schema (World, Letters, Pet, Media,
-- Wish Board, Events, Achievements, Memory Jar & 15-Game Arcade)
-- ============================================================================

-- Expand drinks constraint to include Americano and Vanilla Latte + custom notes
ALTER TABLE public.drinks DROP CONSTRAINT IF EXISTS drinks_drink_type_check;
ALTER TABLE public.drinks
  ADD CONSTRAINT drinks_drink_type_check CHECK (drink_type IN (
    'cappuccino',
    'latte',
    'americano',
    'vanilla_latte',
    'hot_chocolate',
    'espresso',
    'caramel_macchiato',
    'matcha_latte',
    'lavender_tea',
    'strawberry_milkshake',
    'iced_coffee',
    'butter_croissant',
    'cinnamon_roll',
    'strawberry_shortcake'
  ));

ALTER TABLE public.drinks ADD COLUMN IF NOT EXISTS customization jsonb NOT NULL DEFAULT '{}'::jsonb;

-- Expand game_sessions constraint to all 15 arcade games
ALTER TABLE public.game_sessions DROP CONSTRAINT IF EXISTS game_sessions_game_type_check;
ALTER TABLE public.game_sessions
  ADD CONSTRAINT game_sessions_game_type_check CHECK (game_type IN (
    'tic_tac_toe',
    'connect_four',
    'rock_paper_scissors',
    'word_guess',
    'memory_match',
    'couple_trivia',
    'bowling',
    'rhythm_battle',
    'cook_together',
    'fishing',
    'kart_racing',
    'claw_machine',
    'pictionary',
    'dots_and_boxes',
    'battleship'
  ));

-- Add mood & shoes to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS mood text NOT NULL DEFAULT 'relaxed';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_seen_at timestamptz NOT NULL DEFAULT now();

-- Add location & description to memories
ALTER TABLE public.memories ADD COLUMN IF NOT EXISTS location text NOT NULL DEFAULT '';
ALTER TABLE public.memories ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '';

-- Add room progression & shared world config columns
ALTER TABLE public.rooms ADD COLUMN IF NOT EXISTS unlocked_rooms text[] NOT NULL DEFAULT ARRAY[]::text[];
ALTER TABLE public.rooms ADD COLUMN IF NOT EXISTS unlocked_recipes text[] NOT NULL DEFAULT ARRAY['pizza', 'pasta', 'pancakes'];
ALTER TABLE public.rooms ADD COLUMN IF NOT EXISTS fish_collection text[] NOT NULL DEFAULT ARRAY[]::text[];
ALTER TABLE public.rooms ADD COLUMN IF NOT EXISTS plushies text[] NOT NULL DEFAULT ARRAY[]::text[];
ALTER TABLE public.rooms ADD COLUMN IF NOT EXISTS map_config jsonb NOT NULL DEFAULT '{
  "nextMeetingDate": null,
  "plannedVisits": [],
  "wishlistPlaces": ["Mahabaleshwar", "Lonavala", "Panhala Fort", "Marine Drive"],
  "trainTripsCompleted": 0
}'::jsonb;

-- ----------------------------------------------------------------------------
-- Open When Letters & Secret Notes (Private to room + intended recipient)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.letters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL,
  category text NOT NULL DEFAULT 'miss_me',
  stationery text NOT NULL DEFAULT 'parchment',
  wax_color text NOT NULL DEFAULT '#b8434a',
  photo_url text,
  unlock_at timestamptz,
  opened_at timestamptz,
  letter_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- Shared Memory Jar Entries
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.memory_jar_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  content text NOT NULL,
  month_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- Chronological Relationship Timeline & Secret Library Notes
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.timeline_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  event_date date NOT NULL DEFAULT CURRENT_DATE,
  category text NOT NULL DEFAULT 'milestone',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- Voice Messages (Cassette Tapes)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.voice_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'Midnight Tape',
  audio_path text NOT NULL,
  duration_seconds integer NOT NULL DEFAULT 0,
  cassette_color text NOT NULL DEFAULT '#c86d3b',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- Shared Wish Board
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.wish_board_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  author_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  category text NOT NULL DEFAULT 'places',
  notes text NOT NULL DEFAULT '',
  photo_url text,
  pinned boolean NOT NULL DEFAULT false,
  completed boolean NOT NULL DEFAULT false,
  pos_x double precision NOT NULL DEFAULT 36,
  pos_y double precision NOT NULL DEFAULT 36,
  color text NOT NULL DEFAULT '#f6e4b8',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- Special Events & Celebrations
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  event_type text NOT NULL DEFAULT 'milestone',
  event_date date NOT NULL,
  message text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- Interactive Shared Virtual Pet
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.pets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL UNIQUE REFERENCES public.rooms(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT 'Miso',
  breed text NOT NULL DEFAULT 'ginger_tabby',
  accessory text NOT NULL DEFAULT 'red_ribbon',
  bed_style text NOT NULL DEFAULT 'crimson_cushion',
  hunger integer NOT NULL DEFAULT 85,
  happiness integer NOT NULL DEFAULT 90,
  energy integer NOT NULL DEFAULT 85,
  mood text NOT NULL DEFAULT 'cozy',
  last_interaction_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pet_interactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pet_id uuid NOT NULL REFERENCES public.pets(id) ON DELETE CASCADE,
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  action text NOT NULL CHECK (action IN ('feed', 'play', 'pet', 'sleep')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- Shared Achievements & Surprise Deliveries
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.player_achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  achievement_id text NOT NULL,
  unlocked_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (room_id, achievement_id)
);

CREATE TABLE IF NOT EXISTS public.surprise_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('gift', 'letter', 'coffee', 'flower', 'voice')),
  title text NOT NULL,
  message text NOT NULL DEFAULT '',
  opened_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- Shared Media Sessions (Synchronized Music Queue & Movie Night)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.shared_media_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL UNIQUE REFERENCES public.rooms(id) ON DELETE CASCADE,
  movie_url text NOT NULL DEFAULT '',
  movie_title text NOT NULL DEFAULT 'Midnight Feature',
  movie_playing boolean NOT NULL DEFAULT false,
  movie_time_sec double precision NOT NULL DEFAULT 0,
  music_queue jsonb NOT NULL DEFAULT '[]'::jsonb,
  music_index integer NOT NULL DEFAULT 0,
  music_playing boolean NOT NULL DEFAULT false,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- RLS Policies
ALTER TABLE public.letters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memory_jar_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timeline_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.voice_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wish_board_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pet_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.player_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.surprise_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shared_media_sessions ENABLE ROW LEVEL SECURITY;

-- Letters: sender OR recipient inside the room can read/mark opened (strictly private to recipient!)
CREATE POLICY "letters_select_member" ON public.letters FOR SELECT
  USING (public.is_room_member(room_id) AND (auth.uid() = sender_id OR auth.uid() = recipient_id));
CREATE POLICY "letters_insert_sender" ON public.letters FOR INSERT
  WITH CHECK (public.is_room_member(room_id) AND auth.uid() = sender_id);
CREATE POLICY "letters_update_member" ON public.letters FOR UPDATE
  USING (public.is_room_member(room_id) AND (auth.uid() = sender_id OR auth.uid() = recipient_id))
  WITH CHECK (public.is_room_member(room_id) AND (auth.uid() = sender_id OR auth.uid() = recipient_id));

CREATE POLICY "jar_member_all" ON public.memory_jar_entries FOR ALL
  USING (public.is_room_member(room_id)) WITH CHECK (public.is_room_member(room_id));

CREATE POLICY "timeline_member_all" ON public.timeline_entries FOR ALL
  USING (public.is_room_member(room_id)) WITH CHECK (public.is_room_member(room_id));

CREATE POLICY "voice_member_all" ON public.voice_messages FOR ALL
  USING (public.is_room_member(room_id)) WITH CHECK (public.is_room_member(room_id));

CREATE POLICY "wish_member_all" ON public.wish_board_items FOR ALL
  USING (public.is_room_member(room_id)) WITH CHECK (public.is_room_member(room_id));

CREATE POLICY "events_member_all" ON public.events FOR ALL
  USING (public.is_room_member(room_id)) WITH CHECK (public.is_room_member(room_id));

CREATE POLICY "pets_member_all" ON public.pets FOR ALL
  USING (public.is_room_member(room_id)) WITH CHECK (public.is_room_member(room_id));

CREATE POLICY "pet_interactions_member_all" ON public.pet_interactions FOR ALL
  USING (public.is_room_member(room_id)) WITH CHECK (public.is_room_member(room_id));

CREATE POLICY "achievements_member_all" ON public.player_achievements FOR ALL
  USING (public.is_room_member(room_id)) WITH CHECK (public.is_room_member(room_id));

CREATE POLICY "surprises_member_all" ON public.surprise_deliveries FOR ALL
  USING (public.is_room_member(room_id)) WITH CHECK (public.is_room_member(room_id));

CREATE POLICY "media_member_all" ON public.shared_media_sessions FOR ALL
  USING (public.is_room_member(room_id)) WITH CHECK (public.is_room_member(room_id));

-- Private bucket for voice cassettes
INSERT INTO storage.buckets (id, name, public)
VALUES ('cafe-voice', 'cafe-voice', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "voice_storage_select" ON storage.objects FOR SELECT
  USING (bucket_id = 'cafe-voice' AND public.is_room_member(((storage.foldername(name))[1])::uuid));

CREATE POLICY "voice_storage_insert" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'cafe-voice' AND public.is_room_member(((storage.foldername(name))[1])::uuid));

CREATE POLICY "voice_storage_delete" ON storage.objects FOR DELETE
  USING (bucket_id = 'cafe-voice' AND public.is_room_member(((storage.foldername(name))[1])::uuid));

-- Realtime publication additions
ALTER PUBLICATION supabase_realtime ADD TABLE
  public.letters,
  public.memory_jar_entries,
  public.timeline_entries,
  public.voice_messages,
  public.wish_board_items,
  public.events,
  public.pets,
  public.player_achievements,
  public.surprise_deliveries,
  public.shared_media_sessions;
