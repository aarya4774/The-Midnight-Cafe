import { DEFAULT_AVATAR, DEFAULT_TRIVIA_QUESTIONS, DRINKS_CATALOG, SPECIAL_ACTIONS } from '../../data/catalog';
import { computeUpdatedStreak } from '../streaks';
import type {
  AchievementRecord,
  AuthSession,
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
  OpenWhenCategory,
  PetAccessory,
  PetAction,
  PetBreed,
  PlayerRealtimeState,
  PresenceInfo,
  Room,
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
import type { CafeBackend, RoomChannelHandle, RoomSnapshot, RoomSubscriptionHandlers } from './types';
import {
  blobToDataUrl,
  computePetActionState,
  createDefaultMediaSession,
  normalizeRoom,
} from './worldHelpers';

const DB_STORAGE_KEY = 'midnight_cafe_local_db_v1';
const SESSION_STORAGE_KEY = 'midnight_cafe_tab_session_v1';
const BROADCAST_CHANNEL_NAME = 'midnight_cafe_realtime_bus_v1';

interface LocalAccountRecord {
  userId: string;
  email: string;
  passwordHash: string;
}

interface LocalDatabase {
  accounts: LocalAccountRecord[];
  profiles: Record<string, UserProfile>;
  rooms: Record<string, Room>;
  members: RoomMember[];
  messages: ChatMessage[];
  drinks: DrinkOrder[];
  games: GameSession[];
  trivia: TriviaQuestion[];
  dailyEntries: DailyEntry[];
  memories: MemoryItem[];
  timelineEntries: TimelineEntry[];
  letters: LetterItem[];
  memoryJar: MemoryJarEntry[];
  voiceMessages: VoiceMessageItem[];
  wishItems: WishBoardItem[];
  events: SpecialEventItem[];
  pets: Record<string, VirtualPetState>;
  achievements: AchievementRecord[];
  surprises: SurpriseDelivery[];
  mediaSessions: Record<string, SharedMediaSession>;
}

function emptyDb(): LocalDatabase {
  return {
    accounts: [],
    profiles: {},
    rooms: {},
    members: [],
    messages: [],
    drinks: [],
    games: [],
    trivia: [],
    dailyEntries: [],
    memories: [],
    timelineEntries: [],
    letters: [],
    memoryJar: [],
    voiceMessages: [],
    wishItems: [],
    events: [],
    pets: {},
    achievements: [],
    surprises: [],
    mediaSessions: {},
  };
}

function makeId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function hashPassword(pw: string): string {
  let h = 2166136261;
  for (let i = 0; i < pw.length; i++) {
    h ^= pw.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `h_${(h >>> 0).toString(16)}`;
}

function generateInviteCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `CAFE-${suffix}`;
}

export async function compressImageToDataUrl(file: File): Promise<string> {
  if (typeof document === 'undefined' || !file.type.startsWith('image/')) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed to read image'));
      reader.readAsDataURL(file);
    });
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read photograph'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(String(reader.result));
      img.onload = () => {
        const maxDim = 960;
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

type SyncEnvelope =
  | { kind: 'room_updated'; roomId: string; room: Room }
  | { kind: 'members_updated'; roomId: string }
  | { kind: 'message'; roomId: string; message: ChatMessage }
  | { kind: 'drink'; roomId: string; drink: DrinkOrder }
  | { kind: 'game'; roomId: string; game: GameSession }
  | { kind: 'trivia'; roomId: string; question: TriviaQuestion }
  | { kind: 'daily'; roomId: string; entry: DailyEntry }
  | { kind: 'memory_upsert'; roomId: string; memory: MemoryItem }
  | { kind: 'memory_delete'; roomId: string; memoryId: string }
  | { kind: 'timeline'; roomId: string; entry: TimelineEntry }
  | { kind: 'letter'; roomId: string; letter: LetterItem }
  | { kind: 'memory_jar'; roomId: string; entry: MemoryJarEntry }
  | { kind: 'voice'; roomId: string; voice: VoiceMessageItem }
  | { kind: 'voice_delete'; roomId: string; voiceId: string }
  | { kind: 'wish_upsert'; roomId: string; wish: WishBoardItem }
  | { kind: 'wish_delete'; roomId: string; wishId: string }
  | { kind: 'event_upsert'; roomId: string; eventItem: SpecialEventItem }
  | { kind: 'event_delete'; roomId: string; eventId: string }
  | { kind: 'pet'; roomId: string; pet: VirtualPetState }
  | { kind: 'achievement'; roomId: string; achievement: AchievementRecord }
  | { kind: 'surprise'; roomId: string; surprise: SurpriseDelivery }
  | { kind: 'media_session'; roomId: string; media: SharedMediaSession }
  | { kind: 'player_state'; roomId: string; state: PlayerRealtimeState }
  | { kind: 'emote'; roomId: string; event: BroadcastEmoteEvent }
  | { kind: 'consume'; roomId: string; event: BroadcastConsumeEvent }
  | { kind: 'presence_ping'; roomId: string; presence: PresenceInfo }
  | { kind: 'presence_leave'; roomId: string; userId: string };

export class LocalBackend implements CafeBackend {
  readonly mode = 'local' as const;
  private bus: BroadcastChannel | null =
    typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(BROADCAST_CHANNEL_NAME) : null;
  private localListeners = new Set<(msg: SyncEnvelope) => void>();

  constructor() {
    if (this.bus) {
      this.bus.onmessage = (ev) => {
        const msg = ev.data as SyncEnvelope;
        this.localListeners.forEach((fn) => fn(msg));
      };
    }
  }

  private loadDb(): LocalDatabase {
    try {
      const raw = localStorage.getItem(DB_STORAGE_KEY);
      if (!raw) return emptyDb();
      return { ...emptyDb(), ...(JSON.parse(raw) as Partial<LocalDatabase>) };
    } catch {
      return emptyDb();
    }
  }

  private saveDb(db: LocalDatabase): void {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  }

  private emit(envelope: SyncEnvelope): void {
    try {
      this.bus?.postMessage(envelope);
    } catch {
      // Ignore BroadcastChannel closed errors
    }
    this.localListeners.forEach((fn) => fn(envelope));
  }

  async getSession(): Promise<AuthSession | null> {
    try {
      const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as AuthSession;
    } catch {
      return null;
    }
  }

  async signUp(params: {
    email: string;
    password: string;
    displayName: string;
    city: string;
  }): Promise<{ session: AuthSession; profile: UserProfile }> {
    const db = this.loadDb();
    const email = params.email.trim().toLowerCase();
    if (!email || !params.password) {
      throw new Error('Please enter both an email and a password.');
    }
    if (db.accounts.some((a) => a.email === email)) {
      throw new Error('An account with this email already exists. Please sign in instead.');
    }
    const userId = makeId('user');
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    const account: LocalAccountRecord = {
      userId,
      email,
      passwordHash: hashPassword(params.password),
    };
    const profile: UserProfile = {
      id: userId,
      displayName: params.displayName.trim() || email.split('@')[0] || 'Midnight Guest',
      city: params.city.trim() || 'Starlight City',
      timezone,
      avatar: { ...DEFAULT_AVATAR },
      unlockedItems: ['decor_warm_candles', 'table_brass_candle', 'acc_none', 'acc_glasses', 'track_midnight'],
      cozyBeans: 30,
    };

    db.accounts.push(account);
    db.profiles[userId] = profile;
    this.saveDb(db);

    const session: AuthSession = { userId, email };
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    return { session, profile };
  }

  async signIn(params: { email: string; password: string }): Promise<{ session: AuthSession; profile: UserProfile }> {
    const db = this.loadDb();
    const email = params.email.trim().toLowerCase();
    const acc = db.accounts.find((a) => a.email === email);
    if (!acc || acc.passwordHash !== hashPassword(params.password)) {
      throw new Error('Invalid email or password.');
    }
    const profile =
      db.profiles[acc.userId] ??
      ({
        id: acc.userId,
        displayName: email.split('@')[0],
        city: 'Starlight City',
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        avatar: { ...DEFAULT_AVATAR },
        unlockedItems: ['decor_warm_candles', 'table_brass_candle', 'acc_none', 'acc_glasses', 'track_midnight'],
        cozyBeans: 30,
      } satisfies UserProfile);

    const session: AuthSession = { userId: acc.userId, email };
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    return { session, profile };
  }

  async signOut(): Promise<void> {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  }

  async getProfile(userId: string): Promise<UserProfile | null> {
    const db = this.loadDb();
    return db.profiles[userId] ?? null;
  }

  async updateProfile(
    userId: string,
    patch: Partial<
      Pick<UserProfile, 'displayName' | 'city' | 'timezone' | 'avatar' | 'unlockedItems' | 'cozyBeans' | 'mood' | 'lastSeenAt'>
    >
  ): Promise<UserProfile> {
    const db = this.loadDb();
    const current = db.profiles[userId];
    if (!current) throw new Error('Profile not found');
    const updated: UserProfile = {
      ...current,
      ...patch,
      avatar: patch.avatar ? { ...current.avatar, ...patch.avatar } : current.avatar,
    };
    db.profiles[userId] = updated;
    this.saveDb(db);

    db.members
      .filter((m) => m.userId === userId)
      .forEach((m) => {
        this.emit({ kind: 'members_updated', roomId: m.roomId });
      });

    return updated;
  }

  async listMyRooms(userId: string): Promise<Room[]> {
    const db = this.loadDb();
    const roomIds = new Set(db.members.filter((m) => m.userId === userId).map((m) => m.roomId));
    return Object.values(db.rooms)
      .filter((r) => roomIds.has(r.id))
      .map(normalizeRoom)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async createPrivateRoom(userId: string, name: string): Promise<Room> {
    const db = this.loadDb();
    let code = generateInviteCode();
    const existingCodes = new Set(Object.values(db.rooms).map((r) => r.inviteCode));
    while (existingCodes.has(code)) {
      code = generateInviteCode();
    }
    const room = normalizeRoom({
      id: makeId('room'),
      name: name.trim() || 'Our Midnight Café',
      inviteCode: code,
      createdBy: userId,
      cafeConfig: {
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
      },
      streakCount: 0,
      lastStreakDate: null,
      createdAt: new Date().toISOString(),
    });
    db.rooms[room.id] = room;
    db.members.push({
      roomId: room.id,
      userId,
      role: 'host',
      joinedAt: new Date().toISOString(),
    });
    this.saveDb(db);
    return room;
  }

  async joinRoomByCode(userId: string, code: string): Promise<Room> {
    const db = this.loadDb();
    const normalized = code.trim().toUpperCase();
    const room = Object.values(db.rooms).find((r) => r.inviteCode === normalized);
    if (!room) {
      throw new Error('No private café found with that invitation code.');
    }
    const roomMembers = db.members.filter((m) => m.roomId === room.id);
    if (roomMembers.some((m) => m.userId === userId)) {
      return normalizeRoom(room);
    }
    if (roomMembers.length >= 2) {
      throw new Error('This private café already has two guests.');
    }
    db.members.push({
      roomId: room.id,
      userId,
      role: 'guest',
      joinedAt: new Date().toISOString(),
    });
    this.saveDb(db);
    this.emit({ kind: 'members_updated', roomId: room.id });
    return normalizeRoom(room);
  }

  private buildMembers(db: LocalDatabase, roomId: string): RoomMember[] {
    return db.members
      .filter((m) => m.roomId === roomId)
      .map((m) => ({
        ...m,
        profile: db.profiles[m.userId],
      }));
  }

  async getRoomSnapshot(roomId: string, viewerId: string): Promise<RoomSnapshot> {
    const db = this.loadDb();
    const room = db.rooms[roomId];
    const isMember = db.members.some((m) => m.roomId === roomId && m.userId === viewerId);
    if (!room || !isMember) {
      throw new Error('You do not have access to this private café.');
    }

    let triviaQuestions = db.trivia.filter((t) => t.roomId === roomId);
    if (triviaQuestions.length === 0) {
      const seeded: TriviaQuestion[] = DEFAULT_TRIVIA_QUESTIONS.map((q) => ({
        id: makeId('trivia'),
        roomId,
        createdBy: viewerId,
        question: q.question,
        options: q.options,
        correctIndex: q.correctIndex,
        category: q.category,
        createdAt: new Date().toISOString(),
      }));
      db.trivia.push(...seeded);
      this.saveDb(db);
      triviaQuestions = seeded;
    }

    return {
      room: normalizeRoom(room),
      members: this.buildMembers(db, roomId),
      messages: db.messages.filter((m) => m.roomId === roomId),
      drinks: db.drinks.filter((d) => d.roomId === roomId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      games: db.games.filter((g) => g.roomId === roomId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
      triviaQuestions,
      dailyEntries: db.dailyEntries.filter((d) => d.roomId === roomId).sort((a, b) => b.entryDate.localeCompare(a.entryDate)),
      memories: db.memories.filter((m) => m.roomId === roomId),
      timelineEntries: db.timelineEntries
        .filter((t) => t.roomId === roomId)
        .sort((a, b) => b.eventDate.localeCompare(a.eventDate)),
      letters: db.letters.filter((l) => l.roomId === roomId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      memoryJar: db.memoryJar.filter((j) => j.roomId === roomId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      voiceMessages: db.voiceMessages
        .filter((v) => v.roomId === roomId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      wishItems: db.wishItems.filter((w) => w.roomId === roomId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      events: db.events.filter((e) => e.roomId === roomId).sort((a, b) => a.eventDate.localeCompare(b.eventDate)),
      pet: db.pets[roomId] ?? null,
      achievements: db.achievements.filter((a) => a.roomId === roomId),
      surprises: db.surprises.filter((s) => s.roomId === roomId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      mediaSession: db.mediaSessions[roomId] ?? createDefaultMediaSession(roomId),
    };
  }

  async updateRoomConfig(roomId: string, config: CafeConfig): Promise<Room> {
    const db = this.loadDb();
    const room = db.rooms[roomId];
    if (!room) throw new Error('Room not found');
    const updated = normalizeRoom({ ...room, cafeConfig: config });
    db.rooms[roomId] = updated;
    this.saveDb(db);
    this.emit({ kind: 'room_updated', roomId, room: updated });
    return updated;
  }

  async updateRoomProgress(
    roomId: string,
    patch: Partial<Pick<Room, 'unlockedRooms' | 'unlockedRecipes' | 'fishCollection' | 'plushies' | 'mapConfig'>>
  ): Promise<Room> {
    const db = this.loadDb();
    const room = db.rooms[roomId];
    if (!room) throw new Error('Room not found');
    const updated = normalizeRoom({ ...room, ...patch });
    db.rooms[roomId] = updated;
    this.saveDb(db);
    this.emit({ kind: 'room_updated', roomId, room: updated });
    return updated;
  }

  async awardBeans(userId: string, delta: number): Promise<UserProfile> {
    const profile = await this.getProfile(userId);
    if (!profile) throw new Error('Profile not found');
    return this.updateProfile(userId, { cozyBeans: Math.max(0, profile.cozyBeans + delta) });
  }

  async sendMessage(params: {
    roomId: string;
    senderId: string;
    type: ChatMessage['type'];
    content: string;
    metadata?: Record<string, unknown>;
  }): Promise<ChatMessage> {
    const db = this.loadDb();
    const message: ChatMessage = {
      id: makeId('msg'),
      roomId: params.roomId,
      senderId: params.senderId,
      type: params.type,
      content: params.content,
      metadata: params.metadata ?? {},
      reactions: {},
      createdAt: new Date().toISOString(),
    };
    db.messages.push(message);
    this.saveDb(db);
    this.emit({ kind: 'message', roomId: params.roomId, message });
    return message;
  }

  async toggleReaction(roomId: string, messageId: string, emoji: string, userId: string): Promise<ChatMessage> {
    const db = this.loadDb();
    const idx = db.messages.findIndex((m) => m.id === messageId && m.roomId === roomId);
    if (idx === -1) throw new Error('Message not found');
    const msg = db.messages[idx];
    const reactions = { ...msg.reactions };
    const set = new Set(reactions[emoji] ?? []);
    if (set.has(userId)) set.delete(userId);
    else set.add(userId);
    if (set.size === 0) delete reactions[emoji];
    else reactions[emoji] = Array.from(set);
    const updated = { ...msg, reactions };
    db.messages[idx] = updated;
    this.saveDb(db);
    this.emit({ kind: 'message', roomId, message: updated });
    return updated;
  }

  async orderDrink(params: {
    roomId: string;
    orderedBy: string;
    recipientId: string;
    drinkType: DrinkType;
    note?: string;
    customization?: DrinkCustomization;
  }): Promise<DrinkOrder> {
    const db = this.loadDb();
    const item = DRINKS_CATALOG.find((d) => d.id === params.drinkType);
    const prepSeconds = item?.prepSeconds ?? 4;
    const now = Date.now();
    const drink: DrinkOrder = {
      id: makeId('drink'),
      roomId: params.roomId,
      orderedBy: params.orderedBy,
      recipientId: params.recipientId,
      drinkType: params.drinkType,
      note: params.note,
      customization: params.customization,
      prepSeconds,
      status: 'preparing',
      readyAt: new Date(now + prepSeconds * 1000).toISOString(),
      deliveredAt: null,
      tableId: null,
      sipsRemaining: 3,
      finishedAt: null,
      createdAt: new Date(now).toISOString(),
    };
    db.drinks.unshift(drink);
    this.saveDb(db);
    this.emit({ kind: 'drink', roomId: params.roomId, drink });
    return drink;
  }

  async updateDrinkOrder(
    roomId: string,
    orderId: string,
    patch: Partial<Pick<DrinkOrder, 'status' | 'deliveredAt' | 'tableId' | 'sipsRemaining' | 'finishedAt'>>
  ): Promise<DrinkOrder> {
    const db = this.loadDb();
    const idx = db.drinks.findIndex((d) => d.id === orderId && d.roomId === roomId);
    if (idx === -1) throw new Error('Order not found');
    const updated: DrinkOrder = { ...db.drinks[idx], ...patch };
    db.drinks[idx] = updated;
    this.saveDb(db);
    this.emit({ kind: 'drink', roomId, drink: updated });
    return updated;
  }

  async createGameInvite(params: {
    roomId: string;
    invitedBy: string;
    partnerId: string;
    gameType: MiniGameType;
    initialState: Record<string, unknown>;
    scores?: Record<string, number>;
  }): Promise<GameSession> {
    const db = this.loadDb();
    const now = new Date().toISOString();
    const game: GameSession = {
      id: makeId('game'),
      roomId: params.roomId,
      gameType: params.gameType,
      status: 'invited',
      invitedBy: params.invitedBy,
      currentTurn: params.invitedBy,
      state: params.initialState,
      winnerId: null,
      scores: params.scores ?? { [params.invitedBy]: 0, [params.partnerId]: 0 },
      createdAt: now,
      updatedAt: now,
    };
    db.games.unshift(game);
    this.saveDb(db);
    this.emit({ kind: 'game', roomId: params.roomId, game });
    return game;
  }

  async updateGameSession(
    roomId: string,
    gameId: string,
    patch: Partial<Pick<GameSession, 'status' | 'currentTurn' | 'state' | 'winnerId' | 'scores'>>
  ): Promise<GameSession> {
    const db = this.loadDb();
    const idx = db.games.findIndex((g) => g.id === gameId && g.roomId === roomId);
    if (idx === -1) throw new Error('Game not found');
    const updated: GameSession = {
      ...db.games[idx],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    db.games[idx] = updated;
    this.saveDb(db);
    this.emit({ kind: 'game', roomId, game: updated });
    return updated;
  }

  async addTriviaQuestion(params: {
    roomId: string;
    createdBy: string;
    question: string;
    options: string[];
    correctIndex: number | null;
    category: string;
  }): Promise<TriviaQuestion> {
    const db = this.loadDb();
    const q: TriviaQuestion = {
      id: makeId('trivia'),
      roomId: params.roomId,
      createdBy: params.createdBy,
      question: params.question,
      options: params.options,
      correctIndex: params.correctIndex,
      category: params.category,
      createdAt: new Date().toISOString(),
    };
    db.trivia.push(q);
    this.saveDb(db);
    this.emit({ kind: 'trivia', roomId: params.roomId, question: q });
    return q;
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
    const db = this.loadDb();
    const existingIdx = db.dailyEntries.findIndex(
      (d) => d.roomId === params.roomId && d.entryDate === params.entryDate
    );
    const existing = existingIdx >= 0 ? db.dailyEntries[existingIdx] : null;
    const prevResponses = existing?.responses ?? {};
    const prevMine = prevResponses[params.userId] ?? {};
    const nextMine: DailyResponseEntry = {
      ...prevMine,
      ...params.patch,
      answeredAt: new Date().toISOString(),
    };
    const nextResponses = { ...prevResponses, [params.userId]: nextMine };
    const completedSet = new Set<string>(existing?.completedBy ?? []);
    if (params.markCompleted || (nextMine.questionAnswer && nextMine.challengeDone)) {
      completedSet.add(params.userId);
    }

    const entry: DailyEntry = {
      id: existing?.id ?? makeId('daily'),
      roomId: params.roomId,
      entryDate: params.entryDate,
      promptIndex: params.promptIndex,
      responses: nextResponses,
      completedBy: Array.from(completedSet),
      updatedAt: new Date().toISOString(),
    };

    if (existingIdx >= 0) db.dailyEntries[existingIdx] = entry;
    else db.dailyEntries.unshift(entry);

    let room = db.rooms[params.roomId];
    const bothDone =
      params.memberIds.length >= 2
        ? params.memberIds.every((id) => completedSet.has(id))
        : completedSet.has(params.userId);

    if (bothDone && room) {
      const nextStreak = computeUpdatedStreak(room.streakCount, room.lastStreakDate, params.entryDate);
      if (nextStreak.incremented) {
        room = {
          ...room,
          streakCount: nextStreak.streakCount,
          lastStreakDate: nextStreak.lastStreakDate,
        };
        db.rooms[params.roomId] = room;
        this.emit({ kind: 'room_updated', roomId: params.roomId, room });
      }
    }

    this.saveDb(db);
    this.emit({ kind: 'daily', roomId: params.roomId, entry });
    return { entry, room };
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
    const dataUrl = await compressImageToDataUrl(params.file);
    const db = this.loadDb();
    const memory: MemoryItem = {
      id: makeId('mem'),
      roomId: params.roomId,
      uploadedBy: params.uploadedBy,
      imageUrl: dataUrl,
      imagePath: dataUrl,
      caption: params.caption,
      location: params.location,
      description: params.description,
      memoryDate: params.memoryDate,
      posX: params.posX,
      posY: params.posY,
      rotation: params.rotation,
      createdAt: new Date().toISOString(),
    };
    db.memories.push(memory);
    this.saveDb(db);
    this.emit({ kind: 'memory_upsert', roomId: params.roomId, memory });
    return memory;
  }

  async updateMemoryPosition(
    roomId: string,
    memoryId: string,
    posX: number,
    posY: number,
    rotation: number
  ): Promise<MemoryItem> {
    const db = this.loadDb();
    const idx = db.memories.findIndex((m) => m.id === memoryId && m.roomId === roomId);
    if (idx === -1) throw new Error('Memory not found');
    const updated = { ...db.memories[idx], posX, posY, rotation };
    db.memories[idx] = updated;
    this.saveDb(db);
    this.emit({ kind: 'memory_upsert', roomId, memory: updated });
    return updated;
  }

  async deleteMemory(roomId: string, memoryId: string): Promise<void> {
    const db = this.loadDb();
    db.memories = db.memories.filter((m) => m.id !== memoryId);
    this.saveDb(db);
    this.emit({ kind: 'memory_delete', roomId, memoryId });
  }

  async addTimelineEntry(params: {
    roomId: string;
    authorId: string;
    title: string;
    description: string;
    eventDate: string;
    category: TimelineEntry['category'];
  }): Promise<TimelineEntry> {
    const db = this.loadDb();
    const entry: TimelineEntry = {
      id: makeId('tl'),
      roomId: params.roomId,
      authorId: params.authorId,
      title: params.title,
      description: params.description,
      eventDate: params.eventDate,
      category: params.category,
      createdAt: new Date().toISOString(),
    };
    db.timelineEntries.unshift(entry);
    this.saveDb(db);
    this.emit({ kind: 'timeline', roomId: params.roomId, entry });
    return entry;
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
    const photoUrl = params.photoFile ? await compressImageToDataUrl(params.photoFile) : null;
    const db = this.loadDb();
    const letter: LetterItem = {
      id: makeId('letter'),
      roomId: params.roomId,
      senderId: params.senderId,
      recipientId: params.recipientId,
      title: params.title,
      body: params.body,
      category: params.category,
      stationery: params.stationery,
      waxColor: params.waxColor,
      photoUrl,
      unlockAt: params.unlockAt ?? null,
      openedAt: null,
      letterDate: params.letterDate,
      createdAt: new Date().toISOString(),
    };
    db.letters.unshift(letter);
    this.saveDb(db);
    this.emit({ kind: 'letter', roomId: params.roomId, letter });
    return letter;
  }

  async markLetterOpened(roomId: string, letterId: string): Promise<LetterItem> {
    const db = this.loadDb();
    const idx = db.letters.findIndex((l) => l.id === letterId && l.roomId === roomId);
    if (idx === -1) throw new Error('Letter not found');
    const updated: LetterItem = {
      ...db.letters[idx],
      openedAt: db.letters[idx].openedAt ?? new Date().toISOString(),
    };
    db.letters[idx] = updated;
    this.saveDb(db);
    this.emit({ kind: 'letter', roomId, letter: updated });
    return updated;
  }

  async addMemoryJarEntry(params: {
    roomId: string;
    authorId: string;
    content: string;
    monthKey?: string;
  }): Promise<MemoryJarEntry> {
    const db = this.loadDb();
    const now = new Date();
    const entry: MemoryJarEntry = {
      id: makeId('jar'),
      roomId: params.roomId,
      authorId: params.authorId,
      content: params.content,
      monthKey: params.monthKey ?? now.toISOString().slice(0, 7),
      createdAt: now.toISOString(),
    };
    db.memoryJar.unshift(entry);
    this.saveDb(db);
    this.emit({ kind: 'memory_jar', roomId: params.roomId, entry });
    return entry;
  }

  async uploadVoiceMessage(params: {
    roomId: string;
    senderId: string;
    title: string;
    audioBlob: Blob;
    durationSeconds: number;
    cassetteColor: string;
  }): Promise<VoiceMessageItem> {
    const audioUrl = await blobToDataUrl(params.audioBlob);
    const db = this.loadDb();
    const voice: VoiceMessageItem = {
      id: makeId('voice'),
      roomId: params.roomId,
      senderId: params.senderId,
      title: params.title,
      audioUrl,
      audioPath: audioUrl,
      durationSeconds: params.durationSeconds,
      cassetteColor: params.cassetteColor,
      createdAt: new Date().toISOString(),
    };
    db.voiceMessages.unshift(voice);
    this.saveDb(db);
    this.emit({ kind: 'voice', roomId: params.roomId, voice });
    return voice;
  }

  async deleteVoiceMessage(roomId: string, voiceId: string): Promise<void> {
    const db = this.loadDb();
    db.voiceMessages = db.voiceMessages.filter((v) => !(v.id === voiceId && v.roomId === roomId));
    this.saveDb(db);
    this.emit({ kind: 'voice_delete', roomId, voiceId });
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
    const photoUrl = params.photoFile ? await compressImageToDataUrl(params.photoFile) : null;
    const db = this.loadDb();
    const wish: WishBoardItem = {
      id: makeId('wish'),
      roomId: params.roomId,
      authorId: params.authorId,
      title: params.title,
      category: params.category,
      notes: params.notes,
      photoUrl,
      pinned: params.pinned ?? true,
      completed: false,
      posX: params.posX ?? 60 + Math.round(Math.random() * 480),
      posY: params.posY ?? 40 + Math.round(Math.random() * 240),
      color: params.color ?? '#f3d9a4',
      createdAt: new Date().toISOString(),
    };
    db.wishItems.unshift(wish);
    this.saveDb(db);
    this.emit({ kind: 'wish_upsert', roomId: params.roomId, wish });
    return wish;
  }

  async updateWishItem(
    roomId: string,
    wishId: string,
    patch: Partial<Pick<WishBoardItem, 'title' | 'category' | 'notes' | 'pinned' | 'completed' | 'posX' | 'posY' | 'color'>>
  ): Promise<WishBoardItem> {
    const db = this.loadDb();
    const idx = db.wishItems.findIndex((w) => w.id === wishId && w.roomId === roomId);
    if (idx === -1) throw new Error('Wish item not found');
    const updated: WishBoardItem = { ...db.wishItems[idx], ...patch };
    db.wishItems[idx] = updated;
    this.saveDb(db);
    this.emit({ kind: 'wish_upsert', roomId, wish: updated });
    return updated;
  }

  async deleteWishItem(roomId: string, wishId: string): Promise<void> {
    const db = this.loadDb();
    db.wishItems = db.wishItems.filter((w) => !(w.id === wishId && w.roomId === roomId));
    this.saveDb(db);
    this.emit({ kind: 'wish_delete', roomId, wishId });
  }

  async addSpecialEvent(params: {
    roomId: string;
    createdBy: string;
    title: string;
    eventType: SpecialEventItem['eventType'];
    eventDate: string;
    message: string;
  }): Promise<SpecialEventItem> {
    const db = this.loadDb();
    const eventItem: SpecialEventItem = {
      id: makeId('event'),
      roomId: params.roomId,
      createdBy: params.createdBy,
      title: params.title,
      eventType: params.eventType,
      eventDate: params.eventDate,
      message: params.message,
      createdAt: new Date().toISOString(),
    };
    db.events.push(eventItem);
    this.saveDb(db);
    this.emit({ kind: 'event_upsert', roomId: params.roomId, eventItem });
    return eventItem;
  }

  async deleteSpecialEvent(roomId: string, eventId: string): Promise<void> {
    const db = this.loadDb();
    db.events = db.events.filter((e) => !(e.id === eventId && e.roomId === roomId));
    this.saveDb(db);
    this.emit({ kind: 'event_delete', roomId, eventId });
  }

  async adoptOrUpdatePet(params: {
    roomId: string;
    name: string;
    breed: PetBreed;
    accessory?: PetAccessory;
    bedStyle?: string;
  }): Promise<VirtualPetState> {
    const db = this.loadDb();
    const existing = db.pets[params.roomId];
    const pet: VirtualPetState = {
      id: existing?.id ?? makeId('pet'),
      roomId: params.roomId,
      name: params.name.trim() || 'Mochi',
      breed: params.breed,
      accessory: params.accessory ?? existing?.accessory ?? 'red_ribbon',
      bedStyle: params.bedStyle ?? existing?.bedStyle ?? 'velvet_cushion',
      hunger: existing?.hunger ?? 85,
      happiness: existing?.happiness ?? 90,
      energy: existing?.energy ?? 85,
      mood: existing?.mood ?? 'cozy',
      lastInteractionAt: new Date().toISOString(),
    };
    db.pets[params.roomId] = pet;
    this.saveDb(db);
    this.emit({ kind: 'pet', roomId: params.roomId, pet });
    return pet;
  }

  async performPetAction(roomId: string, _userId: string, action: PetAction): Promise<VirtualPetState> {
    const db = this.loadDb();
    const current = db.pets[roomId];
    if (!current) throw new Error('Adopt a café pet first');
    const updated = computePetActionState(current, action, new Date().toISOString());
    db.pets[roomId] = updated;
    this.saveDb(db);
    this.emit({ kind: 'pet', roomId, pet: updated });
    return updated;
  }

  async unlockAchievement(roomId: string, userId: string, achievementId: string): Promise<AchievementRecord | null> {
    const db = this.loadDb();
    const existing = db.achievements.find((a) => a.roomId === roomId && a.achievementId === achievementId);
    if (existing) return existing;
    const record: AchievementRecord = {
      id: makeId('ach'),
      roomId,
      achievementId,
      unlockedBy: userId,
      unlockedAt: new Date().toISOString(),
    };
    db.achievements.push(record);
    this.saveDb(db);
    this.emit({ kind: 'achievement', roomId, achievement: record });
    return record;
  }

  async sendSurpriseDelivery(params: {
    roomId: string;
    senderId: string;
    recipientId: string;
    kind: SurpriseKind;
    title: string;
    message: string;
  }): Promise<SurpriseDelivery> {
    const db = this.loadDb();
    const surprise: SurpriseDelivery = {
      id: makeId('surprise'),
      roomId: params.roomId,
      senderId: params.senderId,
      recipientId: params.recipientId,
      kind: params.kind,
      title: params.title,
      message: params.message,
      openedAt: null,
      createdAt: new Date().toISOString(),
    };
    db.surprises.unshift(surprise);
    this.saveDb(db);
    this.emit({ kind: 'surprise', roomId: params.roomId, surprise });
    return surprise;
  }

  async markSurpriseOpened(roomId: string, surpriseId: string): Promise<SurpriseDelivery> {
    const db = this.loadDb();
    const idx = db.surprises.findIndex((s) => s.id === surpriseId && s.roomId === roomId);
    if (idx === -1) throw new Error('Surprise not found');
    const updated: SurpriseDelivery = {
      ...db.surprises[idx],
      openedAt: db.surprises[idx].openedAt ?? new Date().toISOString(),
    };
    db.surprises[idx] = updated;
    this.saveDb(db);
    this.emit({ kind: 'surprise', roomId, surprise: updated });
    return updated;
  }

  async updateMediaSession(
    roomId: string,
    userId: string,
    patch: Partial<Omit<SharedMediaSession, 'roomId' | 'updatedAt' | 'updatedBy'>>
  ): Promise<SharedMediaSession> {
    const db = this.loadDb();
    const base = db.mediaSessions[roomId] ?? createDefaultMediaSession(roomId);
    const updated: SharedMediaSession = {
      ...base,
      ...patch,
      roomId,
      updatedBy: userId,
      updatedAt: new Date().toISOString(),
    };
    db.mediaSessions[roomId] = updated;
    this.saveDb(db);
    this.emit({ kind: 'media_session', roomId, media: updated });
    return updated;
  }

  subscribeRoom(roomId: string, userId: string, handlers: RoomSubscriptionHandlers): RoomChannelHandle {
    const presenceMap: Record<string, PresenceInfo> = {
      [userId]: {
        userId,
        online: true,
        zone: 'main_seating',
        sittingSeatId: null,
        lastSeen: new Date().toISOString(),
      },
    };
    let latestSelfPresence: PresenceInfo = presenceMap[userId];

    const listener = (msg: SyncEnvelope) => {
      if (msg.roomId !== roomId) return;
      switch (msg.kind) {
        case 'room_updated':
          handlers.onRoomUpdated(msg.room);
          break;
        case 'members_updated': {
          const db = this.loadDb();
          handlers.onMembersUpdated(this.buildMembers(db, roomId));
          break;
        }
        case 'message':
          handlers.onMessage(msg.message);
          break;
        case 'drink':
          handlers.onDrink(msg.drink);
          break;
        case 'game':
          handlers.onGame(msg.game);
          break;
        case 'trivia':
          handlers.onTriviaQuestion(msg.question);
          break;
        case 'daily':
          handlers.onDailyEntry(msg.entry);
          break;
        case 'memory_upsert':
          handlers.onMemoryUpsert(msg.memory);
          break;
        case 'memory_delete':
          handlers.onMemoryDelete(msg.memoryId);
          break;
        case 'timeline':
          handlers.onTimeline?.(msg.entry);
          break;
        case 'letter':
          handlers.onLetter?.(msg.letter);
          break;
        case 'memory_jar':
          handlers.onMemoryJar?.(msg.entry);
          break;
        case 'voice':
          handlers.onVoiceMessage?.(msg.voice);
          break;
        case 'voice_delete':
          handlers.onVoiceDelete?.(msg.voiceId);
          break;
        case 'wish_upsert':
          handlers.onWishUpsert?.(msg.wish);
          break;
        case 'wish_delete':
          handlers.onWishDelete?.(msg.wishId);
          break;
        case 'event_upsert':
          handlers.onEventUpsert?.(msg.eventItem);
          break;
        case 'event_delete':
          handlers.onEventDelete?.(msg.eventId);
          break;
        case 'pet':
          handlers.onPetUpdated?.(msg.pet);
          break;
        case 'achievement':
          handlers.onAchievement?.(msg.achievement);
          break;
        case 'surprise':
          handlers.onSurprise?.(msg.surprise);
          break;
        case 'media_session':
          handlers.onMediaSession?.(msg.media);
          break;
        case 'player_state':
          if (msg.state.userId !== userId) {
            handlers.onRemotePlayerState(msg.state);
          }
          break;
        case 'emote':
          handlers.onEmote(msg.event);
          break;
        case 'consume':
          handlers.onConsumeAnim(msg.event);
          break;
        case 'presence_ping':
          presenceMap[msg.presence.userId] = msg.presence;
          handlers.onPresenceChange({ ...presenceMap });
          if (msg.presence.userId !== userId) {
            // Reply with our own presence so newly joined tab discovers us immediately
            try {
              this.bus?.postMessage({
                kind: 'presence_ping',
                roomId,
                presence: { ...latestSelfPresence, lastSeen: new Date().toISOString() },
              } satisfies SyncEnvelope);
            } catch {
              // ignore
            }
          }
          break;
        case 'presence_leave':
          delete presenceMap[msg.userId];
          handlers.onPresenceChange({ ...presenceMap });
          break;
      }
    };

    this.localListeners.add(listener);
    handlers.onConnectionChange('connected');
    handlers.onPresenceChange({ ...presenceMap });

    // Announce presence to any open tab
    this.emit({ kind: 'presence_ping', roomId, presence: latestSelfPresence });

    const heartbeat = window.setInterval(() => {
      latestSelfPresence = { ...latestSelfPresence, lastSeen: new Date().toISOString() };
      try {
        this.bus?.postMessage({
          kind: 'presence_ping',
          roomId,
          presence: latestSelfPresence,
        } satisfies SyncEnvelope);
      } catch {
        // ignore
      }
      // Prune stale peer presence only after 90s (handles Chrome background tab throttling)
      const now = Date.now();
      let changed = false;
      Object.entries(presenceMap).forEach(([uid, info]) => {
        if (uid !== userId && now - new Date(info.lastSeen).getTime() > 90000) {
          delete presenceMap[uid];
          changed = true;
        }
      });
      if (changed) handlers.onPresenceChange({ ...presenceMap });
    }, 3000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        latestSelfPresence = { ...latestSelfPresence, lastSeen: new Date().toISOString() };
        try {
          this.bus?.postMessage({
            kind: 'presence_ping',
            roomId,
            presence: latestSelfPresence,
          } satisfies SyncEnvelope);
        } catch {
          // ignore
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    const onBeforeUnload = () => {
      try {
        this.bus?.postMessage({ kind: 'presence_leave', roomId, userId } satisfies SyncEnvelope);
      } catch {
        // ignore
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);

    return {
      broadcastPlayerState: (state: PlayerRealtimeState) => {
        try {
          this.bus?.postMessage({ kind: 'player_state', roomId, state } satisfies SyncEnvelope);
        } catch {
          // ignore
        }
      },
      updatePresence: (presence: Omit<PresenceInfo, 'lastSeen'>) => {
        latestSelfPresence = { ...presence, lastSeen: new Date().toISOString() };
        presenceMap[userId] = latestSelfPresence;
        handlers.onPresenceChange({ ...presenceMap });
        try {
          this.bus?.postMessage({
            kind: 'presence_ping',
            roomId,
            presence: latestSelfPresence,
          } satisfies SyncEnvelope);
        } catch {
          // ignore
        }
      },
      broadcastEmote: (event: BroadcastEmoteEvent) => {
        this.emit({ kind: 'emote', roomId, event });
      },
      broadcastConsumeAnim: (event: BroadcastConsumeEvent) => {
        this.emit({ kind: 'consume', roomId, event });
      },
      unsubscribe: () => {
        window.clearInterval(heartbeat);
        document.removeEventListener('visibilitychange', onVisibility);
        window.removeEventListener('beforeunload', onBeforeUnload);
        onBeforeUnload();
        this.localListeners.delete(listener);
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
      id: makeId('emote'),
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
