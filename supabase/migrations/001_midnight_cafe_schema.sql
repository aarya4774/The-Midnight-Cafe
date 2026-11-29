-- ============================================================================
-- The Midnight Café — Supabase Schema, Privacy RLS Policies & Realtime Setup
-- Private virtual café strictly limited to two invited players per room.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Tables
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT 'Midnight Guest',
  city text NOT NULL DEFAULT 'Starlight City',
  timezone text NOT NULL DEFAULT 'UTC',
  avatar_config jsonb NOT NULL DEFAULT '{
    "skinTone": "#f0c2a0",
    "hairStyle": "soft_waves",
    "hairColor": "#3b2318",
    "outfitStyle": "knit_sweater",
    "outfitColor": "#b85d3b",
    "bottomColor": "#273866",
    "accessory": "none"
  }'::jsonb,
  unlocked_items text[] NOT NULL DEFAULT ARRAY[
    'decor_warm_candles',
    'table_brass_candle',
    'acc_none',
    'acc_glasses',
    'track_midnight'
  ],
  cozy_beans integer NOT NULL DEFAULT 30,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT 'Our Midnight Café',
  invite_code text NOT NULL UNIQUE,
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  cafe_config jsonb NOT NULL DEFAULT '{
    "wallDecor": ["decor_warm_candles"],
    "tableDecor": "table_brass_candle",
    "activeTrack": "track_midnight",
    "fireplaceCat": false,
    "fairyLights": false,
    "extraPlants": false,
    "weather": "gentle_rain",
    "weatherAuto": true
  }'::jsonb,
  streak_count integer NOT NULL DEFAULT 0,
  last_streak_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.room_members (
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('host', 'guest')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (room_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('text', 'quick', 'gift', 'system', 'action')) DEFAULT 'text',
  content text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  reactions jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.drinks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  ordered_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  drink_type text NOT NULL CHECK (drink_type IN (
    'cappuccino',
    'latte',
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
  )),
  note text,
  prep_seconds integer NOT NULL DEFAULT 4,
  status text NOT NULL CHECK (status IN ('preparing', 'ready_for_table', 'delivering', 'served', 'finished')) DEFAULT 'preparing',
  ready_at timestamptz NOT NULL DEFAULT now(),
  delivered_at timestamptz,
  table_id text,
  sips_remaining integer NOT NULL DEFAULT 3,
  finished_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.game_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  game_type text NOT NULL CHECK (game_type IN (
    'tic_tac_toe',
    'connect_four',
    'rock_paper_scissors',
    'word_guess',
    'memory_match',
    'couple_trivia'
  )),
  status text NOT NULL CHECK (status IN ('invited', 'active', 'finished', 'declined')) DEFAULT 'invited',
  invited_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  current_turn uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  state jsonb NOT NULL DEFAULT '{}'::jsonb,
  winner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  scores jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.trivia_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question text NOT NULL,
  options jsonb NOT NULL DEFAULT '[]'::jsonb,
  correct_index integer,
  category text NOT NULL DEFAULT 'Us',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.daily_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  entry_date date NOT NULL,
  prompt_index integer NOT NULL,
  responses jsonb NOT NULL DEFAULT '{}'::jsonb,
  completed_by text[] NOT NULL DEFAULT ARRAY[]::text[],
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (room_id, entry_date)
);

CREATE TABLE IF NOT EXISTS public.memories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id uuid NOT NULL REFERENCES public.rooms(id) ON DELETE CASCADE,
  uploaded_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  image_path text NOT NULL,
  caption text NOT NULL DEFAULT '',
  memory_date date NOT NULL DEFAULT CURRENT_DATE,
  pos_x double precision NOT NULL DEFAULT 60,
  pos_y double precision NOT NULL DEFAULT 60,
  rotation double precision NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes for snappy room-scoped queries
CREATE INDEX IF NOT EXISTS idx_room_members_user ON public.room_members(user_id);
CREATE INDEX IF NOT EXISTS idx_messages_room_time ON public.messages(room_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_drinks_room_time ON public.drinks(room_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_games_room_time ON public.game_sessions(room_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_memories_room_time ON public.memories(room_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_daily_room_date ON public.daily_entries(room_id, entry_date DESC);

-- ----------------------------------------------------------------------------
-- 2. Security Definer Helper Functions (Prevent RLS recursion & lock down access)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_room_member(target_room_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.room_members
    WHERE room_id = target_room_id
      AND user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.shares_room_with(target_user_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT auth.uid() = target_user_id
    OR EXISTS (
      SELECT 1
      FROM public.room_members rm1
      JOIN public.room_members rm2 ON rm1.room_id = rm2.room_id
      WHERE rm1.user_id = auth.uid()
        AND rm2.user_id = target_user_id
    );
$$;

-- Enforce maximum 2 members per room at database trigger level
CREATE OR REPLACE FUNCTION public.enforce_max_two_room_members()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  member_count integer;
BEGIN
  SELECT count(*) INTO member_count
  FROM public.room_members
  WHERE room_id = NEW.room_id;

  IF member_count >= 2 THEN
    RAISE EXCEPTION 'ROOM_FULL: Private café rooms are limited to two guests.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_max_two_room_members ON public.room_members;
CREATE TRIGGER trg_enforce_max_two_room_members
  BEFORE INSERT ON public.room_members
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_max_two_room_members();

-- Auto-create profile row when a new auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1), 'Midnight Guest')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 3. Private Room Creation & Invitation Code Join RPCs
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.generate_invite_code()
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text := 'CAFE-';
  i integer;
BEGIN
  FOR i IN 1..4 LOOP
    code := code || substr(alphabet, floor(random() * length(alphabet) + 1)::int, 1);
  END LOOP;
  RETURN code;
END;
$$;

CREATE OR REPLACE FUNCTION public.create_private_room(room_name text DEFAULT 'Our Midnight Café')
RETURNS public.rooms
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_id uuid := auth.uid();
  candidate_code text;
  created_room public.rooms;
  attempts integer := 0;
BEGIN
  IF caller_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED';
  END IF;

  LOOP
    attempts := attempts + 1;
    candidate_code := public.generate_invite_code();
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.rooms WHERE invite_code = candidate_code);
    IF attempts > 20 THEN
      RAISE EXCEPTION 'COULD_NOT_GENERATE_CODE';
    END IF;
  END LOOP;

  INSERT INTO public.rooms (name, invite_code, created_by)
  VALUES (COALESCE(NULLIF(trim(room_name), ''), 'Our Midnight Café'), candidate_code, caller_id)
  RETURNING * INTO created_room;

  INSERT INTO public.room_members (room_id, user_id, role)
  VALUES (created_room.id, caller_id, 'host');

  RETURN created_room;
END;
$$;

CREATE OR REPLACE FUNCTION public.join_room_by_code(code text)
RETURNS public.rooms
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_id uuid := auth.uid();
  normalized_code text := upper(trim(code));
  target_room public.rooms;
  member_count integer;
BEGIN
  IF caller_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED';
  END IF;

  SELECT * INTO target_room
  FROM public.rooms
  WHERE invite_code = normalized_code
  FOR UPDATE;

  IF target_room.id IS NULL THEN
    RAISE EXCEPTION 'ROOM_NOT_FOUND: No café found with that invitation code.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.room_members
    WHERE room_id = target_room.id AND user_id = caller_id
  ) THEN
    RETURN target_room;
  END IF;

  SELECT count(*) INTO member_count
  FROM public.room_members
  WHERE room_id = target_room.id;

  IF member_count >= 2 THEN
    RAISE EXCEPTION 'ROOM_FULL: This private café already has two guests.';
  END IF;

  INSERT INTO public.room_members (room_id, user_id, role)
  VALUES (target_room.id, caller_id, 'guest');

  RETURN target_room;
END;
$$;

-- ----------------------------------------------------------------------------
-- 4. Row Level Security (Strict Privacy — No Public Discovery)
-- ----------------------------------------------------------------------------

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drinks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trivia_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memories ENABLE ROW LEVEL SECURITY;

-- Profiles: only visible to self and co-member in a shared private room
CREATE POLICY "profiles_select_shared"
  ON public.profiles FOR SELECT
  USING (public.shares_room_with(id));

CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Rooms: strictly only visible & editable by members
CREATE POLICY "rooms_select_member"
  ON public.rooms FOR SELECT
  USING (public.is_room_member(id));

CREATE POLICY "rooms_update_member"
  ON public.rooms FOR UPDATE
  USING (public.is_room_member(id))
  WITH CHECK (public.is_room_member(id));

-- Room members: strictly only visible to fellow members of that room
CREATE POLICY "room_members_select_member"
  ON public.room_members FOR SELECT
  USING (public.is_room_member(room_id));

CREATE POLICY "room_members_delete_self"
  ON public.room_members FOR DELETE
  USING (auth.uid() = user_id);

-- Messages
CREATE POLICY "messages_member_all"
  ON public.messages FOR ALL
  USING (public.is_room_member(room_id))
  WITH CHECK (public.is_room_member(room_id));

-- Drinks
CREATE POLICY "drinks_member_all"
  ON public.drinks FOR ALL
  USING (public.is_room_member(room_id))
  WITH CHECK (public.is_room_member(room_id));

-- Game sessions
CREATE POLICY "games_member_all"
  ON public.game_sessions FOR ALL
  USING (public.is_room_member(room_id))
  WITH CHECK (public.is_room_member(room_id));

-- Trivia questions
CREATE POLICY "trivia_member_all"
  ON public.trivia_questions FOR ALL
  USING (public.is_room_member(room_id))
  WITH CHECK (public.is_room_member(room_id));

-- Daily entries
CREATE POLICY "daily_member_all"
  ON public.daily_entries FOR ALL
  USING (public.is_room_member(room_id))
  WITH CHECK (public.is_room_member(room_id));

-- Memories
CREATE POLICY "memories_member_all"
  ON public.memories FOR ALL
  USING (public.is_room_member(room_id))
  WITH CHECK (public.is_room_member(room_id));

-- ----------------------------------------------------------------------------
-- 5. Storage Bucket & Private Room Policies for Memories Photos
-- ----------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public)
VALUES ('cafe-memories', 'cafe-memories', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "memories_storage_select"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'cafe-memories'
    AND public.is_room_member(((storage.foldername(name))[1])::uuid)
  );

CREATE POLICY "memories_storage_insert"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'cafe-memories'
    AND public.is_room_member(((storage.foldername(name))[1])::uuid)
  );

CREATE POLICY "memories_storage_delete"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'cafe-memories'
    AND public.is_room_member(((storage.foldername(name))[1])::uuid)
  );

-- ----------------------------------------------------------------------------
-- 6. Enable Realtime Publication
-- ----------------------------------------------------------------------------

ALTER PUBLICATION supabase_realtime ADD TABLE
  public.rooms,
  public.room_members,
  public.profiles,
  public.messages,
  public.drinks,
  public.game_sessions,
  public.trivia_questions,
  public.daily_entries,
  public.memories;
