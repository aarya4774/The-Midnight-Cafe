import { DEFAULT_AVATAR, DEFAULT_TRIVIA_QUESTIONS, DRINKS_CATALOG, SPECIAL_ACTIONS } from '../../data/catalog';
import { computeUpdatedStreak } from '../streaks';
import { supabase } from '../supabaseClient';
import type {
  AchievementRecord,
  AuthSession,
  AvatarConfig,
  BroadcastConsumeEvent,
  BroadcastEmoteEvent,
  CafeConfig,
  ChatMessage,
  DailyEntry,
  DailyResponseEntry,
  DrinkCustomization,
  DrinkOrder,
  DrinkType,
  EmoteAction,
  GameSession,
  LetterItem,
  MemoryItem,
  MemoryJarEntry,
  MiniGameType,
  MoodType,
  OpenWhenCategory,
  PetAccessory,
  PetAction,
  PetBreed,
  PlayerRealtimeState,
  PresenceInfo,
  Room,
  RoomMapConfig,
  RoomMember,
  SharedMediaSession,
  SpecialEventItem,
  SurpriseDelivery,
  SurpriseKind,
  TimelineEntry,
  TriviaQuestion,
  UserProfile,
  VirtualPetState,
  VoiceMessageItem,
  WishBoardItem,
  WishCategory,
} from '../../types/cafe';
import type { CafeBackend, ConnectionState, RoomChannelHandle, RoomSnapshot, RoomSubscriptionHandlers } from './types';
import { computePetActionState, createDefaultMediaSession, normalizeRoom } from './worldHelpers';

function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase environment variables are not configured.');
  }
  return supabase;
}

const DEFAULT_CAFE_CONFIG: CafeConfig = {
  wallDecor: ['decor_warm_candles'],
  tableDecor: 'table_brass_candle',
  wallpaper: 'warm_wood',
  floorStyle: 'classic_oak',
  activeTrack: 'track_midnight',
  fireplaceCat: false,
  fairyLights: false,
  extraPlants: false,
  weather: 'gentle_rain',
  weatherAuto: true,
  timeOfDay: 'midnight',
  timeAuto: false,
};

function extractCleanAvatar(raw: unknown): AvatarConfig {
  const obj = (raw as Record<string, unknown>) ?? {};
  const { _rt: _ignored, ...clean } = obj;
  return { ...DEFAULT_AVATAR, ...clean } as AvatarConfig;
}

function mapProfile(row: Record<string, unknown>): UserProfile {
  return {
    id: String(row.id),
    displayName: String(row.display_name ?? 'Midnight Guest'),
    city: String(row.city ?? 'Starlight City'),
    timezone: String(row.timezone ?? 'UTC'),
    avatar: extractCleanAvatar(row.avatar_config),
    unlockedItems: Array.isArray(row.unlocked_items) ? (row.unlocked_items as string[]) : [],
    cozyBeans: Number(row.cozy_beans ?? 30),
    mood: row.mood ? (row.mood as MoodType) : 'relaxed',
    lastSeenAt: row.last_seen_at ? String(row.last_seen_at) : undefined,
  };
}

function mapRoom(row: Record<string, unknown>): Room {
  return normalizeRoom({
    id: String(row.id),
    name: String(row.name ?? 'Our Midnight Café'),
    inviteCode: String(row.invite_code),
    createdBy: String(row.created_by),
    cafeConfig: { ...DEFAULT_CAFE_CONFIG, ...((row.cafe_config as Record<string, unknown>) ?? {}) },
    unlockedRooms: Array.isArray(row.unlocked_rooms) ? (row.unlocked_rooms as string[]) : undefined,
    unlockedRecipes: Array.isArray(row.unlocked_recipes) ? (row.unlocked_recipes as string[]) : undefined,
    fishCollection: Array.isArray(row.fish_collection) ? (row.fish_collection as string[]) : undefined,
    plushies: Array.isArray(row.plushies) ? (row.plushies as string[]) : undefined,
    mapConfig: (row.map_config as RoomMapConfig | undefined) ?? undefined,
    streakCount: Number(row.streak_count ?? 0),
    lastStreakDate: row.last_streak_date ? String(row.last_streak_date) : null,
    createdAt: String(row.created_at),
  });
}

function mapMessage(row: Record<string, unknown>): ChatMessage {
  return {
    id: String(row.id),
    roomId: String(row.room_id),
    senderId: String(row.sender_id),
    type: (row.type as ChatMessage['type']) ?? 'text',
    content: String(row.content ?? ''),
    metadata: (row.metadata as Record<string, unknown>) ?? {},
    reactions: (row.reactions as Record<string, string[]>) ?? {},
    createdAt: String(row.created_at),
  };
}

function mapDrink(row: Record<string, unknown>): DrinkOrder {
  const custom = row.customization as DrinkCustomization | undefined;
  return {
    id: String(row.id),
    roomId: String(row.room_id),
    orderedBy: String(row.ordered_by),
    recipientId: String(row.recipient_id),
    drinkType: row.drink_type as DrinkOrder['drinkType'],
    note: row.note ? String(row.note) : undefined,
    customization: custom && Object.keys(custom).length > 0 ? custom : undefined,
    prepSeconds: Number(row.prep_seconds ?? 4),
    status: (row.status as DrinkOrder['status']) ?? 'served',
    readyAt: String(row.ready_at ?? row.created_at),
    deliveredAt: row.delivered_at ? String(row.delivered_at) : null,
    tableId: row.table_id ? String(row.table_id) : null,
    sipsRemaining: row.sips_remaining !== undefined ? Number(row.sips_remaining) : 3,
    finishedAt: row.finished_at ? String(row.finished_at) : null,
    createdAt: String(row.created_at),
  };
}

function mapGame(row: Record<string, unknown>): GameSession {
  return {
    id: String(row.id),
    roomId: String(row.room_id),
    gameType: row.game_type as GameSession['gameType'],
    status: row.status as GameSession['status'],
    invitedBy: String(row.invited_by),
    currentTurn: row.current_turn ? String(row.current_turn) : null,
    state: (row.state as Record<string, unknown>) ?? {},
    winnerId: row.winner_id ? String(row.winner_id) : null,
    scores: (row.scores as Record<string, number>) ?? {},
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapTrivia(row: Record<string, unknown>): TriviaQuestion {
  return {
    id: String(row.id),
    roomId: String(row.room_id),
    createdBy: String(row.created_by),
    question: String(row.question),
    options: Array.isArray(row.options) ? (row.options as string[]) : [],
    correctIndex: typeof row.correct_index === 'number' ? row.correct_index : null,
    category: String(row.category ?? 'Us'),
    createdAt: String(row.created_at),
  };
}

function mapDaily(row: Record<string, unknown>): DailyEntry {
  return {
    id: String(row.id),
    roomId: String(row.room_id),
    entryDate: String(row.entry_date),
    promptIndex: Number(row.prompt_index ?? 0),
    responses: (row.responses as DailyEntry['responses']) ?? {},
    completedBy: Array.isArray(row.completed_by) ? (row.completed_by as string[]) : [],
    updatedAt: String(row.updated_at),
  };
}

async function resolveBucketSignedUrl(bucket: 'cafe-memories' | 'cafe-voice', path: string): Promise<string> {
  if (!path) return '';
  if (path.startsWith('http') || path.startsWith('data:')) return path;
  const client = requireSupabase();
  const { data } = await client.storage.from(bucket).createSignedUrl(path, 60 * 60 * 12);
  return data?.signedUrl ?? '';
}

async function mapMemory(row: Record<string, unknown>): Promise<MemoryItem> {
  const imagePath = String(row.image_path ?? '');
  const imageUrl = await resolveBucketSignedUrl('cafe-memories', imagePath);
  return {
    id: String(row.id),
    roomId: String(row.room_id),
    uploadedBy: String(row.uploaded_by),
    imagePath,
    imageUrl,
    caption: String(row.caption ?? ''),
    location: row.location ? String(row.location) : '',
    description: row.description ? String(row.description) : '',
    memoryDate: String(row.memory_date ?? ''),
    posX: Number(row.pos_x ?? 60),
    posY: Number(row.pos_y ?? 60),
    rotation: Number(row.rotation ?? 0),
    createdAt: String(row.created_at),
  };
}

function mapTimeline(row: Record<string, unknown>): TimelineEntry {
  return {
    id: String(row.id),
    roomId: String(row.room_id),
    authorId: String(row.author_id),
    title: String(row.title ?? ''),
    description: String(row.description ?? ''),
    eventDate: String(row.event_date ?? ''),
    category: (row.category as TimelineEntry['category']) ?? 'milestone',
    createdAt: String(row.created_at),
  };
}

async function mapLetter(row: Record<string, unknown>): Promise<LetterItem> {
  const rawPhoto = row.photo_url ? String(row.photo_url) : null;
  const photoUrl = rawPhoto ? await resolveBucketSignedUrl('cafe-memories', rawPhoto) : null;
  return {
    id: String(row.id),
    roomId: String(row.room_id),
    senderId: String(row.sender_id),
    recipientId: String(row.recipient_id),
    title: String(row.title ?? ''),
    body: String(row.body ?? ''),
    category: (row.category as OpenWhenCategory) ?? 'miss_me',
    stationery: (row.stationery as LetterItem['stationery']) ?? 'parchment',
    waxColor: String(row.wax_color ?? '#b8434a'),
    photoUrl,
    unlockAt: row.unlock_at ? String(row.unlock_at) : null,
    openedAt: row.opened_at ? String(row.opened_at) : null,
    letterDate: String(row.letter_date ?? ''),
    createdAt: String(row.created_at),
  };
}

function mapMemoryJar(row: Record<string, unknown>): MemoryJarEntry {
  return {
    id: String(row.id),
    roomId: String(row.room_id),
    authorId: String(row.author_id),
    content: String(row.content ?? ''),
    monthKey: String(row.month_key ?? ''),
    createdAt: String(row.created_at),
  };
}

async function mapVoiceMessage(row: Record<string, unknown>): Promise<VoiceMessageItem> {
  const audioPath = String(row.audio_path ?? '');
  const audioUrl = await resolveBucketSignedUrl('cafe-voice', audioPath);
  return {
    id: String(row.id),
    roomId: String(row.room_id),
    senderId: String(row.sender_id),
    title: String(row.title ?? 'Midnight Tape'),
    audioPath,
    audioUrl,
    durationSeconds: Number(row.duration_seconds ?? 0),
    cassetteColor: String(row.cassette_color ?? '#c86d3b'),
    createdAt: String(row.created_at),
  };
}

async function mapWishItem(row: Record<string, unknown>): Promise<WishBoardItem> {
  const rawPhoto = row.photo_url ? String(row.photo_url) : null;
  const photoUrl = rawPhoto ? await resolveBucketSignedUrl('cafe-memories', rawPhoto) : null;
  return {
    id: String(row.id),
    roomId: String(row.room_id),
    authorId: String(row.author_id),
    title: String(row.title ?? ''),
    category: (row.category as WishCategory) ?? 'places',
    notes: String(row.notes ?? ''),
    photoUrl,
    pinned: Boolean(row.pinned),
    completed: Boolean(row.completed),
    posX: Number(row.pos_x ?? 36),
    posY: Number(row.pos_y ?? 36),
    color: String(row.color ?? '#f6e4b8'),
    createdAt: String(row.created_at),
  };
}

function mapSpecialEvent(row: Record<string, unknown>): SpecialEventItem {
  return {
    id: String(row.id),
    roomId: String(row.room_id),
    createdBy: String(row.created_by),
    title: String(row.title ?? ''),
    eventType: (row.event_type as SpecialEventItem['eventType']) ?? 'milestone',
    eventDate: String(row.event_date ?? ''),
    message: String(row.message ?? ''),
    createdAt: String(row.created_at),
  };
}

function mapPet(row: Record<string, unknown>): VirtualPetState {
  return {
    id: String(row.id),
    roomId: String(row.room_id),
    name: String(row.name ?? 'Mochi'),
    breed: (row.breed as PetBreed) ?? 'ginger_tabby',
    accessory: (row.accessory as PetAccessory) ?? 'red_ribbon',
    bedStyle: String(row.bed_style ?? 'crimson_cushion'),
    hunger: Number(row.hunger ?? 85),
    happiness: Number(row.happiness ?? 90),
    energy: Number(row.energy ?? 85),
    mood: (row.mood as VirtualPetState['mood']) ?? 'cozy',
    lastInteractionAt: String(row.last_interaction_at ?? row.created_at),
  };
}

function mapAchievement(row: Record<string, unknown>): AchievementRecord {
  return {
    id: String(row.id),
    roomId: String(row.room_id),
    achievementId: String(row.achievement_id ?? ''),
    unlockedBy: String(row.unlocked_by ?? ''),
    unlockedAt: String(row.unlocked_at ?? ''),
  };
}

function mapSurprise(row: Record<string, unknown>): SurpriseDelivery {
  return {
    id: String(row.id),
    roomId: String(row.room_id),
    senderId: String(row.sender_id),
    recipientId: String(row.recipient_id),
    kind: (row.kind as SurpriseKind) ?? 'gift',
    title: String(row.title ?? ''),
    message: String(row.message ?? ''),
    openedAt: row.opened_at ? String(row.opened_at) : null,
    createdAt: String(row.created_at),
  };
}

function mapMediaSession(row: Record<string, unknown>): SharedMediaSession {
  return {
    roomId: String(row.room_id),
    movieUrl: String(row.movie_url ?? ''),
    movieTitle: String(row.movie_title ?? 'Midnight Feature'),
    moviePlaying: Boolean(row.movie_playing),
    movieTimeSec: Number(row.movie_time_sec ?? 0),
    musicQueue: Array.isArray(row.music_queue) ? (row.music_queue as string[]) : ['track_midnight'],
    musicIndex: Number(row.music_index ?? 0),
    musicPlaying: Boolean(row.music_playing),
    updatedBy: row.updated_by ? String(row.updated_by) : null,
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

export class SupabaseBackend implements CafeBackend {
  readonly mode = 'supabase' as const;
  private cachedAvatarByUser = new Map<string, AvatarConfig>();
  private latestRtByUser = new Map<string, PlayerRealtimeState>();

  async getSession(): Promise<AuthSession | null> {
    const client = requireSupabase();
    const { data, error } = await client.auth.getSession();
    if (error || !data.session?.user) return null;
    return {
      userId: data.session.user.id,
      email: data.session.user.email ?? '',
    };
  }

  async signUp(params: {
    email: string;
    password: string;
    displayName: string;
    city: string;
  }): Promise<{ session: AuthSession; profile: UserProfile }> {
    const client = requireSupabase();
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    const { data, error } = await client.auth.signUp({
      email: params.email,
      password: params.password,
      options: {
        data: {
          display_name: params.displayName,
        },
      },
    });
    if (error) throw new Error(error.message);
    if (!data.user) throw new Error('Check your email to confirm your account before entering the café.');

    const profileRow = {
      id: data.user.id,
      display_name: params.displayName.trim() || 'Midnight Guest',
      city: params.city.trim() || 'Starlight City',
      timezone,
    };

    const { data: upserted, error: profErr } = await client
      .from('profiles')
      .upsert(profileRow, { onConflict: 'id' })
      .select()
      .single();

    if (profErr) {
      return {
        session: { userId: data.user.id, email: data.user.email ?? params.email },
        profile: {
          id: data.user.id,
          displayName: profileRow.display_name,
          city: profileRow.city,
          timezone,
          avatar: DEFAULT_AVATAR,
          unlockedItems: ['decor_warm_candles', 'table_brass_candle', 'acc_none', 'acc_glasses', 'track_midnight'],
          cozyBeans: 30,
        },
      };
    }

    return {
      session: { userId: data.user.id, email: data.user.email ?? params.email },
      profile: mapProfile(upserted as Record<string, unknown>),
    };
  }

  async signIn(params: { email: string; password: string }): Promise<{ session: AuthSession; profile: UserProfile }> {
    const client = requireSupabase();
    const { data, error } = await client.auth.signInWithPassword({
      email: params.email,
      password: params.password,
    });
    if (error || !data.user) throw new Error(error?.message ?? 'Unable to sign in');
    let profile = await this.getProfile(data.user.id);
    if (!profile) {
      profile = await this.updateProfile(data.user.id, {
        displayName: data.user.email?.split('@')[0] ?? 'Midnight Guest',
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      });
    }
    return {
      session: { userId: data.user.id, email: data.user.email ?? params.email },
      profile,
    };
  }

  async signOut(): Promise<void> {
    const client = requireSupabase();
    await client.auth.signOut();
  }

  async getProfile(userId: string): Promise<UserProfile | null> {
    const client = requireSupabase();
    const { data, error } = await client.from('profiles').select('*').eq('id', userId).maybeSingle();
    if (error || !data) return null;
    const mapped = mapProfile(data as Record<string, unknown>);
    this.cachedAvatarByUser.set(userId, mapped.avatar);
    return mapped;
  }

  async updateProfile(
    userId: string,
    patch: Partial<
      Pick<UserProfile, 'displayName' | 'city' | 'timezone' | 'avatar' | 'unlockedItems' | 'cozyBeans' | 'mood' | 'lastSeenAt'>
    >
  ): Promise<UserProfile> {
    const client = requireSupabase();
    const payload: Record<string, unknown> = { id: userId, updated_at: new Date().toISOString() };
    if (patch.displayName !== undefined) payload.display_name = patch.displayName;
    if (patch.city !== undefined) payload.city = patch.city;
    if (patch.timezone !== undefined) payload.timezone = patch.timezone;
    if (patch.avatar !== undefined) {
      this.cachedAvatarByUser.set(userId, patch.avatar);
      const rt = this.latestRtByUser.get(userId);
      payload.avatar_config = rt ? { ...patch.avatar, _rt: rt } : patch.avatar;
    }
    if (patch.unlockedItems !== undefined) payload.unlocked_items = patch.unlockedItems;
    if (patch.cozyBeans !== undefined) payload.cozy_beans = patch.cozyBeans;
    if (patch.mood !== undefined) payload.mood = patch.mood;
    if (patch.lastSeenAt !== undefined) payload.last_seen_at = patch.lastSeenAt;

    const { data, error } = await client.from('profiles').upsert(payload, { onConflict: 'id' }).select().single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to update profile');
    const updated = mapProfile(data as Record<string, unknown>);
    this.cachedAvatarByUser.set(userId, updated.avatar);
    return updated;
  }

  async listMyRooms(userId: string): Promise<Room[]> {
    const client = requireSupabase();
    const { data: memberRows, error } = await client
      .from('room_members')
      .select('room_id')
      .eq('user_id', userId);
    if (error || !memberRows?.length) return [];
    const roomIds = memberRows.map((m) => m.room_id);
    const { data: roomsData, error: roomsErr } = await client
      .from('rooms')
      .select('*')
      .in('id', roomIds)
      .order('created_at', { ascending: false });
    if (roomsErr || !roomsData) return [];
    return roomsData.map((r) => mapRoom(r as Record<string, unknown>));
  }

  async createPrivateRoom(_userId: string, name: string): Promise<Room> {
    const client = requireSupabase();
    const { data, error } = await client.rpc('create_private_room', { room_name: name });
    if (error || !data) throw new Error(error?.message ?? 'Failed to create private café');
    return mapRoom(data as Record<string, unknown>);
  }

  async joinRoomByCode(_userId: string, code: string): Promise<Room> {
    const client = requireSupabase();
    const { data, error } = await client.rpc('join_room_by_code', { code });
    if (error || !data) {
      if (error?.message.includes('ROOM_FULL')) {
        throw new Error('This private café already has two guests.');
      }
      if (error?.message.includes('ROOM_NOT_FOUND')) {
        throw new Error('No private café found with that invitation code.');
      }
      throw new Error(error?.message ?? 'Unable to join room');
    }
    return mapRoom(data as Record<string, unknown>);
  }

  private async fetchMembersWithProfiles(roomId: string): Promise<RoomMember[]> {
    const client = requireSupabase();
    const { data: memRows } = await client
      .from('room_members')
      .select('*')
      .eq('room_id', roomId)
      .order('joined_at', { ascending: true });
    if (!memRows?.length) return [];
    const userIds = memRows.map((m) => m.user_id);
    const { data: profiles } = await client.from('profiles').select('*').in('id', userIds);
    const profileMap = new Map<string, UserProfile>();
    (profiles ?? []).forEach((p) => {
      const mp = mapProfile(p as Record<string, unknown>);
      profileMap.set(mp.id, mp);
    });
    return memRows.map((m) => ({
      roomId: String(m.room_id),
      userId: String(m.user_id),
      role: m.role as 'host' | 'guest',
      joinedAt: String(m.joined_at),
      profile: profileMap.get(String(m.user_id)),
    }));
  }

  async getRoomSnapshot(roomId: string, viewerId: string): Promise<RoomSnapshot> {
    const client = requireSupabase();
    const [
      roomRes,
      members,
      msgRes,
      drinkRes,
      gameRes,
      triviaRes,
      dailyRes,
      memRes,
      tlRes,
      letterRes,
      jarRes,
      voiceRes,
      wishRes,
      eventRes,
      petRes,
      achRes,
      surpriseRes,
      mediaRes,
    ] = await Promise.all([
      client.from('rooms').select('*').eq('id', roomId).single(),
      this.fetchMembersWithProfiles(roomId),
      client.from('messages').select('*').eq('room_id', roomId).order('created_at', { ascending: true }).limit(150),
      client.from('drinks').select('*').eq('room_id', roomId).order('created_at', { ascending: false }).limit(20),
      client.from('game_sessions').select('*').eq('room_id', roomId).order('updated_at', { ascending: false }).limit(30),
      client.from('trivia_questions').select('*').eq('room_id', roomId).order('created_at', { ascending: true }),
      client.from('daily_entries').select('*').eq('room_id', roomId).order('entry_date', { ascending: false }).limit(30),
      client.from('memories').select('*').eq('room_id', roomId).order('created_at', { ascending: true }),
      client.from('timeline_entries').select('*').eq('room_id', roomId).order('event_date', { ascending: false }),
      client.from('letters').select('*').eq('room_id', roomId).order('created_at', { ascending: false }),
      client.from('memory_jar_entries').select('*').eq('room_id', roomId).order('created_at', { ascending: false }),
      client.from('voice_messages').select('*').eq('room_id', roomId).order('created_at', { ascending: false }),
      client.from('wish_board_items').select('*').eq('room_id', roomId).order('created_at', { ascending: false }),
      client.from('events').select('*').eq('room_id', roomId).order('event_date', { ascending: true }),
      client.from('pets').select('*').eq('room_id', roomId).maybeSingle(),
      client.from('player_achievements').select('*').eq('room_id', roomId),
      client.from('surprise_deliveries').select('*').eq('room_id', roomId).order('created_at', { ascending: false }),
      client.from('shared_media_sessions').select('*').eq('room_id', roomId).maybeSingle(),
    ]);

    if (roomRes.error || !roomRes.data) {
      throw new Error('You do not have access to this private café.');
    }

    let triviaQuestions = (triviaRes.data ?? []).map((t) => mapTrivia(t as Record<string, unknown>));
    if (triviaQuestions.length === 0) {
      // Seed default couple trivia questions once for this room
      const seedPayload = DEFAULT_TRIVIA_QUESTIONS.map((q) => ({
        room_id: roomId,
        created_by: viewerId,
        question: q.question,
        options: q.options,
        correct_index: q.correctIndex,
        category: q.category,
      }));
      const { data: seeded } = await client.from('trivia_questions').insert(seedPayload).select();
      if (seeded) {
        triviaQuestions = seeded.map((t) => mapTrivia(t as Record<string, unknown>));
      }
    }

    const [memories, letters, voiceMessages, wishItems] = await Promise.all([
      Promise.all((memRes.data ?? []).map((m) => mapMemory(m as Record<string, unknown>))),
      Promise.all((letterRes.data ?? []).map((l) => mapLetter(l as Record<string, unknown>))),
      Promise.all((voiceRes.data ?? []).map((v) => mapVoiceMessage(v as Record<string, unknown>))),
      Promise.all((wishRes.data ?? []).map((w) => mapWishItem(w as Record<string, unknown>))),
    ]);

    return {
      room: mapRoom(roomRes.data as Record<string, unknown>),
      members,
      messages: (msgRes.data ?? []).map((m) => mapMessage(m as Record<string, unknown>)),
      drinks: (drinkRes.data ?? []).map((d) => mapDrink(d as Record<string, unknown>)),
      games: (gameRes.data ?? []).map((g) => mapGame(g as Record<string, unknown>)),
      triviaQuestions,
      dailyEntries: (dailyRes.data ?? []).map((d) => mapDaily(d as Record<string, unknown>)),
      memories,
      timelineEntries: (tlRes.data ?? []).map((t) => mapTimeline(t as Record<string, unknown>)),
      letters,
      memoryJar: (jarRes.data ?? []).map((j) => mapMemoryJar(j as Record<string, unknown>)),
      voiceMessages,
      wishItems,
      events: (eventRes.data ?? []).map((e) => mapSpecialEvent(e as Record<string, unknown>)),
      pet: petRes.data ? mapPet(petRes.data as Record<string, unknown>) : null,
      achievements: (achRes.data ?? []).map((a) => mapAchievement(a as Record<string, unknown>)),
      surprises: (surpriseRes.data ?? []).map((s) => mapSurprise(s as Record<string, unknown>)),
      mediaSession: mediaRes.data ? mapMediaSession(mediaRes.data as Record<string, unknown>) : createDefaultMediaSession(roomId),
    };
  }

  async updateRoomConfig(roomId: string, config: CafeConfig): Promise<Room> {
    const client = requireSupabase();
    const { data, error } = await client
      .from('rooms')
      .update({ cafe_config: config, updated_at: new Date().toISOString() })
      .eq('id', roomId)
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to save café decorations');
    return mapRoom(data as Record<string, unknown>);
  }

  async updateRoomProgress(
    roomId: string,
    patch: Partial<Pick<Room, 'unlockedRooms' | 'unlockedRecipes' | 'fishCollection' | 'plushies' | 'mapConfig'>>
  ): Promise<Room> {
    const client = requireSupabase();
    const payload: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (patch.unlockedRooms !== undefined) payload.unlocked_rooms = patch.unlockedRooms;
    if (patch.unlockedRecipes !== undefined) payload.unlocked_recipes = patch.unlockedRecipes;
    if (patch.fishCollection !== undefined) payload.fish_collection = patch.fishCollection;
    if (patch.plushies !== undefined) payload.plushies = patch.plushies;
    if (patch.mapConfig !== undefined) payload.map_config = patch.mapConfig;
    const { data, error } = await client.from('rooms').update(payload).eq('id', roomId).select().single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to save café progression');
    return mapRoom(data as Record<string, unknown>);
  }

  async awardBeans(userId: string, delta: number): Promise<UserProfile> {
    const existing = await this.getProfile(userId);
    const nextBeans = Math.max(0, (existing?.cozyBeans ?? 0) + delta);
    return this.updateProfile(userId, { cozyBeans: nextBeans });
  }

  async sendMessage(params: {
    roomId: string;
    senderId: string;
    type: ChatMessage['type'];
    content: string;
    metadata?: Record<string, unknown>;
  }): Promise<ChatMessage> {
    const client = requireSupabase();
    const { data, error } = await client
      .from('messages')
      .insert({
        room_id: params.roomId,
        sender_id: params.senderId,
        type: params.type,
        content: params.content,
        metadata: params.metadata ?? {},
      })
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to send message');
    return mapMessage(data as Record<string, unknown>);
  }

  async toggleReaction(_roomId: string, messageId: string, emoji: string, userId: string): Promise<ChatMessage> {
    const client = requireSupabase();
    const { data: current } = await client.from('messages').select('*').eq('id', messageId).single();
    if (!current) throw new Error('Message not found');
    const reactions = { ...((current.reactions as Record<string, string[]>) ?? {}) };
    const list = new Set(reactions[emoji] ?? []);
    if (list.has(userId)) list.delete(userId);
    else list.add(userId);
    if (list.size === 0) delete reactions[emoji];
    else reactions[emoji] = Array.from(list);

    const { data, error } = await client
      .from('messages')
      .update({ reactions })
      .eq('id', messageId)
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to update reaction');
    return mapMessage(data as Record<string, unknown>);
  }

  async orderDrink(params: {
    roomId: string;
    orderedBy: string;
    recipientId: string;
    drinkType: DrinkType;
    note?: string;
    customization?: DrinkCustomization;
  }): Promise<DrinkOrder> {
    const client = requireSupabase();
    const item = DRINKS_CATALOG.find((d) => d.id === params.drinkType);
    const prepSeconds = item?.prepSeconds ?? 4;
    const readyAt = new Date(Date.now() + prepSeconds * 1000).toISOString();
    const { data, error } = await client
      .from('drinks')
      .insert({
        room_id: params.roomId,
        ordered_by: params.orderedBy,
        recipient_id: params.recipientId,
        drink_type: params.drinkType,
        note: params.note ?? null,
        customization: params.customization ?? {},
        prep_seconds: prepSeconds,
        status: 'preparing',
        ready_at: readyAt,
      })
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to order drink');
    return mapDrink(data as Record<string, unknown>);
  }

  async updateDrinkOrder(
    _roomId: string,
    orderId: string,
    patch: Partial<Pick<DrinkOrder, 'status' | 'deliveredAt' | 'tableId' | 'sipsRemaining' | 'finishedAt'>>
  ): Promise<DrinkOrder> {
    const client = requireSupabase();
    const payload: Record<string, unknown> = {};
    if (patch.status !== undefined) payload.status = patch.status;
    if (patch.deliveredAt !== undefined) payload.delivered_at = patch.deliveredAt;
    if (patch.tableId !== undefined) payload.table_id = patch.tableId;
    if (patch.sipsRemaining !== undefined) payload.sips_remaining = patch.sipsRemaining;
    if (patch.finishedAt !== undefined) payload.finished_at = patch.finishedAt;
    const { data, error } = await client.from('drinks').update(payload).eq('id', orderId).select().single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to update order');
    return mapDrink(data as Record<string, unknown>);
  }

  async createGameInvite(params: {
    roomId: string;
    invitedBy: string;
    partnerId: string;
    gameType: MiniGameType;
    initialState: Record<string, unknown>;
    scores?: Record<string, number>;
  }): Promise<GameSession> {
    const client = requireSupabase();
    const { data, error } = await client
      .from('game_sessions')
      .insert({
        room_id: params.roomId,
        game_type: params.gameType,
        status: 'invited',
        invited_by: params.invitedBy,
        current_turn: params.invitedBy,
        state: params.initialState,
        scores: params.scores ?? { [params.invitedBy]: 0, [params.partnerId]: 0 },
      })
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to invite to mini-game');
    return mapGame(data as Record<string, unknown>);
  }

  async updateGameSession(
    _roomId: string,
    gameId: string,
    patch: Partial<Pick<GameSession, 'status' | 'currentTurn' | 'state' | 'winnerId' | 'scores'>>
  ): Promise<GameSession> {
    const client = requireSupabase();
    const payload: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (patch.status !== undefined) payload.status = patch.status;
    if (patch.currentTurn !== undefined) payload.current_turn = patch.currentTurn;
    if (patch.state !== undefined) payload.state = patch.state;
    if (patch.winnerId !== undefined) payload.winner_id = patch.winnerId;
    if (patch.scores !== undefined) payload.scores = patch.scores;

    const { data, error } = await client
      .from('game_sessions')
      .update(payload)
      .eq('id', gameId)
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to update game state');
    return mapGame(data as Record<string, unknown>);
  }

  async addTriviaQuestion(params: {
    roomId: string;
    createdBy: string;
    question: string;
    options: string[];
    correctIndex: number | null;
    category: string;
  }): Promise<TriviaQuestion> {
    const client = requireSupabase();
    const { data, error } = await client
      .from('trivia_questions')
      .insert({
        room_id: params.roomId,
        created_by: params.createdBy,
        question: params.question,
        options: params.options,
        correct_index: params.correctIndex,
        category: params.category,
      })
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to add trivia question');
    return mapTrivia(data as Record<string, unknown>);
  }

  async saveDailyResponse(params: {
    roomId: string;
    userId: string;
    entryDate: string;
    promptIndex: number;
    memberIds: string[];
    patch: Partial<DailyResponseEntry>;
    markCompleted?: boolean;
  }): Promise<{ entry: DailyEntry; room: Room }> {
    const client = requireSupabase();
    const { data: existing } = await client
      .from('daily_entries')
      .select('*')
      .eq('room_id', params.roomId)
      .eq('entry_date', params.entryDate)
      .maybeSingle();

    const prevResponses = (existing?.responses as Record<string, DailyResponseEntry>) ?? {};
    const prevMine = prevResponses[params.userId] ?? {};
    const nextMine: DailyResponseEntry = {
      ...prevMine,
      ...params.patch,
      answeredAt: new Date().toISOString(),
    };
    const nextResponses = { ...prevResponses, [params.userId]: nextMine };

    const completedSet = new Set<string>(Array.isArray(existing?.completed_by) ? existing.completed_by : []);
    if (params.markCompleted || (nextMine.questionAnswer && nextMine.challengeDone)) {
      completedSet.add(params.userId);
    }

    const { data: upserted, error } = await client
      .from('daily_entries')
      .upsert(
        {
          room_id: params.roomId,
          entry_date: params.entryDate,
          prompt_index: params.promptIndex,
          responses: nextResponses,
          completed_by: Array.from(completedSet),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'room_id,entry_date' }
      )
      .select()
      .single();
    if (error || !upserted) throw new Error(error?.message ?? 'Failed to save daily response');

    const { data: roomRow } = await client.from('rooms').select('*').eq('id', params.roomId).single();
    let updatedRoom = mapRoom(roomRow as Record<string, unknown>);

    const bothDone =
      params.memberIds.length >= 2
        ? params.memberIds.every((id) => completedSet.has(id))
        : completedSet.has(params.userId);

    if (bothDone) {
      const nextStreak = computeUpdatedStreak(updatedRoom.streakCount, updatedRoom.lastStreakDate, params.entryDate);
      if (nextStreak.incremented) {
        const { data: roomUpdated } = await client
          .from('rooms')
          .update({
            streak_count: nextStreak.streakCount,
            last_streak_date: nextStreak.lastStreakDate,
            updated_at: new Date().toISOString(),
          })
          .eq('id', params.roomId)
          .select()
          .single();
        if (roomUpdated) updatedRoom = mapRoom(roomUpdated as Record<string, unknown>);
      }
    }

    return { entry: mapDaily(upserted as Record<string, unknown>), room: updatedRoom };
  }

  async uploadMemory(params: {
    roomId: string;
    uploadedBy: string;
    file: File;
    caption: string;
    location?: string;
    description?: string;
    memoryDate: string;
    posX: number;
    posY: number;
    rotation: number;
  }): Promise<MemoryItem> {
    const client = requireSupabase();
    const ext = params.file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `${params.roomId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error: uploadErr } = await client.storage.from('cafe-memories').upload(path, params.file, {
      upsert: false,
      contentType: params.file.type || 'image/jpeg',
    });
    if (uploadErr) throw new Error(uploadErr.message);

    const { data, error } = await client
      .from('memories')
      .insert({
        room_id: params.roomId,
        uploaded_by: params.uploadedBy,
        image_path: path,
        caption: params.caption,
        location: params.location ?? '',
        description: params.description ?? '',
        memory_date: params.memoryDate,
        pos_x: params.posX,
        pos_y: params.posY,
        rotation: params.rotation,
      })
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to save memory card');
    return mapMemory(data as Record<string, unknown>);
  }

  async updateMemoryPosition(
    _roomId: string,
    memoryId: string,
    posX: number,
    posY: number,
    rotation: number
  ): Promise<MemoryItem> {
    const client = requireSupabase();
    const { data, error } = await client
      .from('memories')
      .update({ pos_x: posX, pos_y: posY, rotation })
      .eq('id', memoryId)
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to move memory');
    return mapMemory(data as Record<string, unknown>);
  }

  async deleteMemory(_roomId: string, memoryId: string, imagePath: string): Promise<void> {
    const client = requireSupabase();
    if (imagePath && !imagePath.startsWith('data:')) {
      await client.storage.from('cafe-memories').remove([imagePath]);
    }
    const { error } = await client.from('memories').delete().eq('id', memoryId);
    if (error) throw new Error(error.message);
  }

  async addTimelineEntry(params: {
    roomId: string;
    authorId: string;
    title: string;
    description: string;
    eventDate: string;
    category: TimelineEntry['category'];
  }): Promise<TimelineEntry> {
    const client = requireSupabase();
    const { data, error } = await client
      .from('timeline_entries')
      .insert({
        room_id: params.roomId,
        author_id: params.authorId,
        title: params.title,
        description: params.description,
        event_date: params.eventDate,
        category: params.category,
      })
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to save timeline entry');
    return mapTimeline(data as Record<string, unknown>);
  }

  async sendLetter(params: {
    roomId: string;
    senderId: string;
    recipientId: string;
    title: string;
    body: string;
    category: OpenWhenCategory;
    stationery: LetterItem['stationery'];
    waxColor: string;
    photoFile?: File | null;
    unlockAt?: string | null;
    letterDate: string;
  }): Promise<LetterItem> {
    const client = requireSupabase();
    let photoPath: string | null = null;
    if (params.photoFile) {
      const ext = params.photoFile.name.split('.').pop()?.toLowerCase() || 'jpg';
      photoPath = `${params.roomId}/letters/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const { error: upErr } = await client.storage.from('cafe-memories').upload(photoPath, params.photoFile, {
        upsert: false,
        contentType: params.photoFile.type || 'image/jpeg',
      });
      if (upErr) throw new Error(upErr.message);
    }
    const { data, error } = await client
      .from('letters')
      .insert({
        room_id: params.roomId,
        sender_id: params.senderId,
        recipient_id: params.recipientId,
        title: params.title,
        body: params.body,
        category: params.category,
        stationery: params.stationery,
        wax_color: params.waxColor,
        photo_url: photoPath,
        unlock_at: params.unlockAt ?? null,
        letter_date: params.letterDate,
      })
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to send letter');
    return mapLetter(data as Record<string, unknown>);
  }

  async markLetterOpened(_roomId: string, letterId: string): Promise<LetterItem> {
    const client = requireSupabase();
    const { data, error } = await client
      .from('letters')
      .update({ opened_at: new Date().toISOString() })
      .eq('id', letterId)
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to open letter');
    return mapLetter(data as Record<string, unknown>);
  }

  async addMemoryJarEntry(params: {
    roomId: string;
    authorId: string;
    content: string;
    monthKey?: string;
  }): Promise<MemoryJarEntry> {
    const client = requireSupabase();
    const monthKey = params.monthKey ?? new Date().toISOString().slice(0, 7);
    const { data, error } = await client
      .from('memory_jar_entries')
      .insert({
        room_id: params.roomId,
        author_id: params.authorId,
        content: params.content,
        month_key: monthKey,
      })
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to add note to Memory Jar');
    return mapMemoryJar(data as Record<string, unknown>);
  }

  async uploadVoiceMessage(params: {
    roomId: string;
    senderId: string;
    title: string;
    audioBlob: Blob;
    durationSeconds: number;
    cassetteColor: string;
  }): Promise<VoiceMessageItem> {
    const client = requireSupabase();
    const path = `${params.roomId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.webm`;
    const { error: upErr } = await client.storage.from('cafe-voice').upload(path, params.audioBlob, {
      upsert: false,
      contentType: params.audioBlob.type || 'audio/webm',
    });
    if (upErr) throw new Error(upErr.message);

    const { data, error } = await client
      .from('voice_messages')
      .insert({
        room_id: params.roomId,
        sender_id: params.senderId,
        title: params.title,
        audio_path: path,
        duration_seconds: Math.round(params.durationSeconds),
        cassette_color: params.cassetteColor,
      })
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to upload voice tape');
    return mapVoiceMessage(data as Record<string, unknown>);
  }

  async deleteVoiceMessage(_roomId: string, voiceId: string, audioPath: string): Promise<void> {
    const client = requireSupabase();
    if (audioPath && !audioPath.startsWith('data:')) {
      await client.storage.from('cafe-voice').remove([audioPath]);
    }
    const { error } = await client.from('voice_messages').delete().eq('id', voiceId);
    if (error) throw new Error(error.message);
  }

  async createWishItem(params: {
    roomId: string;
    authorId: string;
    title: string;
    category: WishCategory;
    notes: string;
    photoFile?: File | null;
    pinned?: boolean;
    posX?: number;
    posY?: number;
    color?: string;
  }): Promise<WishBoardItem> {
    const client = requireSupabase();
    let photoPath: string | null = null;
    if (params.photoFile) {
      const ext = params.photoFile.name.split('.').pop()?.toLowerCase() || 'jpg';
      photoPath = `${params.roomId}/wishes/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const { error: upErr } = await client.storage.from('cafe-memories').upload(photoPath, params.photoFile, {
        upsert: false,
        contentType: params.photoFile.type || 'image/jpeg',
      });
      if (upErr) throw new Error(upErr.message);
    }
    const { data, error } = await client
      .from('wish_board_items')
      .insert({
        room_id: params.roomId,
        author_id: params.authorId,
        title: params.title,
        category: params.category,
        notes: params.notes,
        photo_url: photoPath,
        pinned: params.pinned ?? true,
        pos_x: params.posX ?? 60,
        pos_y: params.posY ?? 48,
        color: params.color ?? '#f6e4b8',
      })
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to add wish card');
    return mapWishItem(data as Record<string, unknown>);
  }

  async updateWishItem(
    _roomId: string,
    wishId: string,
    patch: Partial<Pick<WishBoardItem, 'title' | 'category' | 'notes' | 'pinned' | 'completed' | 'posX' | 'posY' | 'color'>>
  ): Promise<WishBoardItem> {
    const client = requireSupabase();
    const payload: Record<string, unknown> = {};
    if (patch.title !== undefined) payload.title = patch.title;
    if (patch.category !== undefined) payload.category = patch.category;
    if (patch.notes !== undefined) payload.notes = patch.notes;
    if (patch.pinned !== undefined) payload.pinned = patch.pinned;
    if (patch.completed !== undefined) payload.completed = patch.completed;
    if (patch.posX !== undefined) payload.pos_x = patch.posX;
    if (patch.posY !== undefined) payload.pos_y = patch.posY;
    if (patch.color !== undefined) payload.color = patch.color;
    const { data, error } = await client.from('wish_board_items').update(payload).eq('id', wishId).select().single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to update wish card');
    return mapWishItem(data as Record<string, unknown>);
  }

  async deleteWishItem(_roomId: string, wishId: string): Promise<void> {
    const client = requireSupabase();
    const { error } = await client.from('wish_board_items').delete().eq('id', wishId);
    if (error) throw new Error(error.message);
  }

  async addSpecialEvent(params: {
    roomId: string;
    createdBy: string;
    title: string;
    eventType: SpecialEventItem['eventType'];
    eventDate: string;
    message: string;
  }): Promise<SpecialEventItem> {
    const client = requireSupabase();
    const { data, error } = await client
      .from('events')
      .insert({
        room_id: params.roomId,
        created_by: params.createdBy,
        title: params.title,
        event_type: params.eventType,
        event_date: params.eventDate,
        message: params.message,
      })
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to add special event');
    return mapSpecialEvent(data as Record<string, unknown>);
  }

  async deleteSpecialEvent(_roomId: string, eventId: string): Promise<void> {
    const client = requireSupabase();
    const { error } = await client.from('events').delete().eq('id', eventId);
    if (error) throw new Error(error.message);
  }

  async adoptOrUpdatePet(params: {
    roomId: string;
    name: string;
    breed: PetBreed;
    accessory?: PetAccessory;
    bedStyle?: string;
  }): Promise<VirtualPetState> {
    const client = requireSupabase();
    const { data, error } = await client
      .from('pets')
      .upsert(
        {
          room_id: params.roomId,
          name: params.name.trim() || 'Mochi',
          breed: params.breed,
          accessory: params.accessory ?? 'red_ribbon',
          bed_style: params.bedStyle ?? 'crimson_cushion',
          last_interaction_at: new Date().toISOString(),
        },
        { onConflict: 'room_id' }
      )
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to adopt pet');
    return mapPet(data as Record<string, unknown>);
  }

  async performPetAction(roomId: string, userId: string, action: PetAction): Promise<VirtualPetState> {
    const client = requireSupabase();
    const { data: currentRow } = await client.from('pets').select('*').eq('room_id', roomId).single();
    if (!currentRow) throw new Error('Adopt a café pet first');
    const nextState = computePetActionState(mapPet(currentRow as Record<string, unknown>), action, new Date().toISOString());
    const { data, error } = await client
      .from('pets')
      .update({
        hunger: nextState.hunger,
        happiness: nextState.happiness,
        energy: nextState.energy,
        mood: nextState.mood,
        last_interaction_at: nextState.lastInteractionAt,
      })
      .eq('id', nextState.id)
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to care for pet');
    await client.from('pet_interactions').insert({
      pet_id: nextState.id,
      room_id: roomId,
      user_id: userId,
      action,
    });
    return mapPet(data as Record<string, unknown>);
  }

  async unlockAchievement(roomId: string, userId: string, achievementId: string): Promise<AchievementRecord | null> {
    const client = requireSupabase();
    const { data, error } = await client
      .from('player_achievements')
      .upsert(
        {
          room_id: roomId,
          achievement_id: achievementId,
          unlocked_by: userId,
        },
        { onConflict: 'room_id,achievement_id' }
      )
      .select()
      .single();
    if (error || !data) return null;
    return mapAchievement(data as Record<string, unknown>);
  }

  async sendSurpriseDelivery(params: {
    roomId: string;
    senderId: string;
    recipientId: string;
    kind: SurpriseKind;
    title: string;
    message: string;
  }): Promise<SurpriseDelivery> {
    const client = requireSupabase();
    const { data, error } = await client
      .from('surprise_deliveries')
      .insert({
        room_id: params.roomId,
        sender_id: params.senderId,
        recipient_id: params.recipientId,
        kind: params.kind,
        title: params.title,
        message: params.message,
      })
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to send surprise');
    return mapSurprise(data as Record<string, unknown>);
  }

  async markSurpriseOpened(_roomId: string, surpriseId: string): Promise<SurpriseDelivery> {
    const client = requireSupabase();
    const { data, error } = await client
      .from('surprise_deliveries')
      .update({ opened_at: new Date().toISOString() })
      .eq('id', surpriseId)
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to open surprise');
    return mapSurprise(data as Record<string, unknown>);
  }

  async updateMediaSession(
    roomId: string,
    userId: string,
    patch: Partial<Omit<SharedMediaSession, 'roomId' | 'updatedAt' | 'updatedBy'>>
  ): Promise<SharedMediaSession> {
    const client = requireSupabase();
    const { data: existingRow } = await client.from('shared_media_sessions').select('*').eq('room_id', roomId).maybeSingle();
    const base = existingRow ? mapMediaSession(existingRow as Record<string, unknown>) : createDefaultMediaSession(roomId);
    const merged: SharedMediaSession = {
      ...base,
      ...patch,
      roomId,
      updatedBy: userId,
      updatedAt: new Date().toISOString(),
    };
    const { data, error } = await client
      .from('shared_media_sessions')
      .upsert(
        {
          room_id: roomId,
          movie_url: merged.movieUrl,
          movie_title: merged.movieTitle,
          movie_playing: merged.moviePlaying,
          movie_time_sec: merged.movieTimeSec,
          music_queue: merged.musicQueue,
          music_index: merged.musicIndex,
          music_playing: merged.musicPlaying,
          updated_by: userId,
          updated_at: merged.updatedAt,
        },
        { onConflict: 'room_id' }
      )
      .select()
      .single();
    if (error || !data) throw new Error(error?.message ?? 'Failed to sync media session');
    return mapMediaSession(data as Record<string, unknown>);
  }

  subscribeRoom(roomId: string, userId: string, handlers: RoomSubscriptionHandlers): RoomChannelHandle {
    const client = requireSupabase();
    let connStatus: ConnectionState = 'connecting';
    const notifyConn = (next: ConnectionState) => {
      if (connStatus === next) return;
      connStatus = next;
      handlers.onConnectionChange(next);
    };
    notifyConn('connecting');

    // Ensure Realtime socket carries the current Auth JWT immediately
    void client.auth.getSession().then(({ data }) => {
      if (data.session?.access_token) {
        client.realtime.setAuth(data.session.access_token);
      }
    });

    const liveChannel = client.channel(`room-live:${roomId}`, {
      config: {
        presence: { key: userId },
        broadcast: { self: false },
      },
    });

    let isSubscribed = false;

    liveChannel
      .on('presence', { event: 'sync' }, () => {
        const rawState = liveChannel.presenceState<Omit<PresenceInfo, 'lastSeen'>>();
        const mapped: Record<string, PresenceInfo> = {};
        Object.entries(rawState).forEach(([key, entries]) => {
          const latest = entries[entries.length - 1];
          if (latest) {
            mapped[key] = {
              userId: latest.userId || key,
              online: true,
              zone: latest.zone || 'main_seating',
              sittingSeatId: latest.sittingSeatId ?? null,
              activityLabel: latest.activityLabel,
              lastSeen: new Date().toISOString(),
            };
          }
        });
        handlers.onPresenceChange(mapped);
      })
      .on('broadcast', { event: 'player_state' }, ({ payload }) => {
        if (payload && payload.userId !== userId) {
          handlers.onRemotePlayerState(payload as PlayerRealtimeState);
        }
      })
      .on('broadcast', { event: 'emote' }, ({ payload }) => {
        if (payload) {
          handlers.onEmote(payload as BroadcastEmoteEvent);
        }
      })
      .on('broadcast', { event: 'consume' }, ({ payload }) => {
        if (payload) {
          handlers.onConsumeAnim(payload as BroadcastConsumeEvent);
        }
      })
      .subscribe((status, err) => {
        if (status === 'SUBSCRIBED') {
          isSubscribed = true;
          notifyConn('connected');
          liveChannel.track({
            userId,
            online: true,
            zone: 'main_seating',
            sittingSeatId: null,
          });
        } else {
          isSubscribed = false;
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            console.warn('[Midnight Cafe Live Realtime]', status, err?.message ?? err ?? '');
            notifyConn('reconnecting');
          } else if (status === 'CLOSED') {
            notifyConn('reconnecting');
          }
        }
      });

    const channel = client.channel(`room-db:${roomId}`);

    channel
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'rooms', filter: `id=eq.${roomId}` },
        (payload) => {
          if (payload.new) handlers.onRoomUpdated(mapRoom(payload.new as Record<string, unknown>));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'room_members', filter: `room_id=eq.${roomId}` },
        async () => {
          const members = await this.fetchMembersWithProfiles(roomId);
          handlers.onMembersUpdated(members);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        async () => {
          const members = await this.fetchMembersWithProfiles(roomId);
          handlers.onMembersUpdated(members);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages', filter: `room_id=eq.${roomId}` },
        (payload) => {
          if (payload.new) handlers.onMessage(mapMessage(payload.new as Record<string, unknown>));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'drinks', filter: `room_id=eq.${roomId}` },
        (payload) => {
          if (payload.new) handlers.onDrink(mapDrink(payload.new as Record<string, unknown>));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'game_sessions', filter: `room_id=eq.${roomId}` },
        (payload) => {
          if (payload.new) handlers.onGame(mapGame(payload.new as Record<string, unknown>));
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'trivia_questions', filter: `room_id=eq.${roomId}` },
        (payload) => {
          if (payload.new) handlers.onTriviaQuestion(mapTrivia(payload.new as Record<string, unknown>));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'daily_entries', filter: `room_id=eq.${roomId}` },
        (payload) => {
          if (payload.new) handlers.onDailyEntry(mapDaily(payload.new as Record<string, unknown>));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'memories', filter: `room_id=eq.${roomId}` },
        async (payload) => {
          if (payload.eventType === 'DELETE' && payload.old) {
            handlers.onMemoryDelete(String((payload.old as Record<string, unknown>).id));
          } else if (payload.new) {
            handlers.onMemoryUpsert(await mapMemory(payload.new as Record<string, unknown>));
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'timeline_entries', filter: `room_id=eq.${roomId}` },
        (payload) => {
          if (payload.new) handlers.onTimeline?.(mapTimeline(payload.new as Record<string, unknown>));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'letters', filter: `room_id=eq.${roomId}` },
        async (payload) => {
          if (payload.new) handlers.onLetter?.(await mapLetter(payload.new as Record<string, unknown>));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'memory_jar_entries', filter: `room_id=eq.${roomId}` },
        (payload) => {
          if (payload.new) handlers.onMemoryJar?.(mapMemoryJar(payload.new as Record<string, unknown>));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'voice_messages', filter: `room_id=eq.${roomId}` },
        async (payload) => {
          if (payload.eventType === 'DELETE' && payload.old) {
            handlers.onVoiceDelete?.(String((payload.old as Record<string, unknown>).id));
          } else if (payload.new) {
            handlers.onVoiceMessage?.(await mapVoiceMessage(payload.new as Record<string, unknown>));
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'wish_board_items', filter: `room_id=eq.${roomId}` },
        async (payload) => {
          if (payload.eventType === 'DELETE' && payload.old) {
            handlers.onWishDelete?.(String((payload.old as Record<string, unknown>).id));
          } else if (payload.new) {
            handlers.onWishUpsert?.(await mapWishItem(payload.new as Record<string, unknown>));
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'events', filter: `room_id=eq.${roomId}` },
        (payload) => {
          if (payload.eventType === 'DELETE' && payload.old) {
            handlers.onEventDelete?.(String((payload.old as Record<string, unknown>).id));
          } else if (payload.new) {
            handlers.onEventUpsert?.(mapSpecialEvent(payload.new as Record<string, unknown>));
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'pets', filter: `room_id=eq.${roomId}` },
        (payload) => {
          if (payload.new) handlers.onPetUpdated?.(mapPet(payload.new as Record<string, unknown>));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'player_achievements', filter: `room_id=eq.${roomId}` },
        (payload) => {
          if (payload.new) handlers.onAchievement?.(mapAchievement(payload.new as Record<string, unknown>));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'surprise_deliveries', filter: `room_id=eq.${roomId}` },
        (payload) => {
          if (payload.new) handlers.onSurprise?.(mapSurprise(payload.new as Record<string, unknown>));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'shared_media_sessions', filter: `room_id=eq.${roomId}` },
        (payload) => {
          if (payload.new) handlers.onMediaSession?.(mapMediaSession(payload.new as Record<string, unknown>));
        }
      )
      .subscribe((status, err) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          console.warn('[Midnight Cafe DB Realtime]', status, err?.message ?? err ?? '');
        }
      });

    // Automatic HTTPS live movement + state polling fallback if WebSocket is blocked/throttled
    let lastPingAt = 0;
    let lastRestRtSentAt = 0;
    let lastSeatSent: string | null = null;
    let lastMovingSent = false;
    let restRtWriteInFlight = false;
    let partnerRtUpdatedAt = 0;
    let cachedMemberIds: string[] = [userId];
    let seededActionIds = false;
    const seenActionMsgIds = new Set<string>();
    const latestPresenceByUser: Record<string, PresenceInfo> = {};

    const pushLocalRtViaRest = async (state: PlayerRealtimeState) => {
      if (isSubscribed || restRtWriteInFlight) return;
      let baseAvatar = this.cachedAvatarByUser.get(userId);
      if (!baseAvatar) {
        const prof = await this.getProfile(userId).catch(() => null);
        baseAvatar = prof?.avatar ?? DEFAULT_AVATAR;
        this.cachedAvatarByUser.set(userId, baseAvatar);
      }
      restRtWriteInFlight = true;
      try {
        lastRestRtSentAt = Date.now();
        lastSeatSent = state.sittingSeatId;
        lastMovingSent = state.isMoving;
        await client
          .from('profiles')
          .update({
            avatar_config: { ...baseAvatar, _rt: state },
            last_seen_at: new Date().toISOString(),
          })
          .eq('id', userId);
      } catch {
        // ignore transient network errors
      } finally {
        restRtWriteInFlight = false;
      }
    };

    let fastTick = 0;
    const pollFastMovement = async () => {
      if (isSubscribed) return;
      try {
        fastTick += 1;
        if (cachedMemberIds.length < 2 || fastTick % 12 === 1) {
          const { data: memRows } = await client.from('room_members').select('user_id').eq('room_id', roomId);
          if (memRows?.length) {
            cachedMemberIds = memRows.map((m) => String(m.user_id));
          }
        }
        const { data: profRows } = await client
          .from('profiles')
          .select('id, avatar_config, last_seen_at, mood')
          .in('id', cachedMemberIds);
        if (!profRows) return;

        const nowMs = Date.now();
        let presenceChanged = false;
        for (const row of profRows) {
          const uid = String(row.id);
          const rawCfg = (row.avatar_config as Record<string, unknown>) ?? {};
          const rt = rawCfg._rt as PlayerRealtimeState | undefined;
          const seenMs = row.last_seen_at ? new Date(String(row.last_seen_at)).getTime() : 0;
          const isOnline = uid === userId || nowMs - seenMs < 45000;

          if (uid !== userId && rt && typeof rt.x === 'number' && typeof rt.y === 'number') {
            if ((rt.updatedAt ?? 0) > partnerRtUpdatedAt) {
              partnerRtUpdatedAt = rt.updatedAt;
              handlers.onRemotePlayerState(rt);
            }
          }

          if (isOnline) {
            latestPresenceByUser[uid] = {
              userId: uid,
              online: true,
              zone: rt?.zone ?? 'main_seating',
              sittingSeatId: rt?.sittingSeatId ?? null,
              mood: row.mood ? (row.mood as MoodType) : undefined,
              lastSeen: row.last_seen_at ? String(row.last_seen_at) : new Date().toISOString(),
            };
            presenceChanged = true;
          } else if (latestPresenceByUser[uid]) {
            delete latestPresenceByUser[uid];
            presenceChanged = true;
          }
        }
        if (presenceChanged) {
          handlers.onPresenceChange({ ...latestPresenceByUser });
        }
      } catch {
        // ignore transient network errors
      }
    };

    const pollSync = async () => {
      if (isSubscribed) return;
      try {
        const nowMs = Date.now();
        if (nowMs - lastPingAt > 9000) {
          lastPingAt = nowMs;
          await client.from('profiles').update({ last_seen_at: new Date(nowMs).toISOString() }).eq('id', userId);
        }
        const [members, msgRes, drinkRes, gameRes, petRes, mediaRes] = await Promise.all([
          this.fetchMembersWithProfiles(roomId),
          client.from('messages').select('*').eq('room_id', roomId).order('created_at', { ascending: false }).limit(15),
          client.from('drinks').select('*').eq('room_id', roomId).order('created_at', { ascending: false }).limit(8),
          client.from('game_sessions').select('*').eq('room_id', roomId).order('updated_at', { ascending: false }).limit(8),
          client.from('pets').select('*').eq('room_id', roomId).maybeSingle(),
          client.from('shared_media_sessions').select('*').eq('room_id', roomId).maybeSingle(),
        ]);

        notifyConn('connected');
        handlers.onMembersUpdated(members);

        const msgs = (msgRes.data ?? []).reverse().map((m) => mapMessage(m as Record<string, unknown>));
        if (!seededActionIds) {
          seededActionIds = true;
          msgs.forEach((m) => {
            if (m.type === 'action') seenActionMsgIds.add(m.id);
          });
        } else {
          msgs.forEach((m) => {
            if (m.type === 'action' && !seenActionMsgIds.has(m.id)) {
              seenActionMsgIds.add(m.id);
              const act = m.metadata?.action as EmoteAction | undefined;
              const toId = (m.metadata?.toUserId as string | undefined) ?? userId;
              if (act && m.senderId !== userId) {
                handlers.onEmote({
                  id: m.id,
                  fromUserId: m.senderId,
                  toUserId: toId,
                  action: act,
                  createdAt: new Date(m.createdAt).getTime(),
                });
              }
            }
          });
        }
        msgs.forEach((m) => handlers.onMessage(m));
        (drinkRes.data ?? []).forEach((d) => handlers.onDrink(mapDrink(d as Record<string, unknown>)));
        (gameRes.data ?? []).forEach((g) => handlers.onGame(mapGame(g as Record<string, unknown>)));
        if (petRes.data) handlers.onPetUpdated?.(mapPet(petRes.data as Record<string, unknown>));
        if (mediaRes.data) handlers.onMediaSession?.(mapMediaSession(mediaRes.data as Record<string, unknown>));
      } catch {
        // ignore transient network errors
      }
    };

    const fastPosTimer = window.setInterval(() => {
      if (!isSubscribed) void pollFastMovement();
    }, 550);
    const pollTimer = window.setInterval(() => {
      if (!isSubscribed) void pollSync();
    }, 3000);
    const initialFallbackTimer = window.setTimeout(() => {
      if (!isSubscribed) {
        void pollFastMovement();
        void pollSync();
      }
    }, 1800);

    return {
      broadcastPlayerState: (state: PlayerRealtimeState) => {
        this.latestRtByUser.set(userId, state);
        if (isSubscribed) {
          liveChannel.send({ type: 'broadcast', event: 'player_state', payload: state });
          return;
        }
        const now = Date.now();
        const seatChanged = state.sittingSeatId !== lastSeatSent;
        const stoppedMoving = lastMovingSent && !state.isMoving;
        if (seatChanged || stoppedMoving || now - lastRestRtSentAt >= 450) {
          void pushLocalRtViaRest(state);
        }
      },
      updatePresence(presence: Omit<PresenceInfo, 'lastSeen'>) {
        if (!isSubscribed) return;
        liveChannel.track(presence);
      },
      broadcastEmote(event: BroadcastEmoteEvent) {
        if (!isSubscribed) return;
        liveChannel.send({ type: 'broadcast', event: 'emote', payload: event });
      },
      broadcastConsumeAnim(event: BroadcastConsumeEvent) {
        if (!isSubscribed) return;
        liveChannel.send({ type: 'broadcast', event: 'consume', payload: event });
      },
      unsubscribe() {
        isSubscribed = false;
        window.clearInterval(fastPosTimer);
        window.clearInterval(pollTimer);
        window.clearTimeout(initialFallbackTimer);
        client.removeChannel(liveChannel);
        client.removeChannel(channel);
      },
    };
  }

  async emitEmoteAction(
    roomId: string,
    fromUserId: string,
    toUserId: string,
    action: EmoteAction,
    channel: RoomChannelHandle | null
  ): Promise<void> {
    const def = SPECIAL_ACTIONS.find((a) => a.id === action);
    channel?.broadcastEmote({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      fromUserId,
      toUserId,
      action,
      createdAt: Date.now(),
    });
    await this.sendMessage({
      roomId,
      senderId: fromUserId,
      type: 'action',
      content: `${def?.emoji ?? '✨'} ${def?.toastText ?? 'sent warmth'}`,
      metadata: { action, toUserId },
    });
  }
}
