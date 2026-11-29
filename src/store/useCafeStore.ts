import { create } from 'zustand';
import type {
  AchievementRecord,
  AuthSession,
  CafeNotification,
  CafeZone,
  ChatMessage,
  DailyEntry,
  DrinkOrder,
  GameSession,
  LetterItem,
  MemoryItem,
  MemoryJarEntry,
  PresenceInfo,
  Room,
  RoomMember,
  SharedMediaSession,
  SpecialEventItem,
  SurpriseDelivery,
  TimelineEntry,
  TriviaQuestion,
  UserProfile,
  VirtualPetState,
  VoiceMessageItem,
  WishBoardItem,
} from '../types/cafe';
import type { ConnectionState } from '../lib/backend/types';

interface CafeStoreState {
  booting: boolean;
  session: AuthSession | null;
  me: UserProfile | null;
  activeRoom: Room | null;
  loadingRoom: boolean;
  roomError: string | null;
  connectionStatus: ConnectionState;

  members: RoomMember[];
  messages: ChatMessage[];
  drinks: DrinkOrder[];
  games: GameSession[];
  triviaQuestions: TriviaQuestion[];
  dailyEntries: DailyEntry[];
  memories: MemoryItem[];
  timelineEntries: TimelineEntry[];
  letters: LetterItem[];
  memoryJar: MemoryJarEntry[];
  voiceMessages: VoiceMessageItem[];
  wishItems: WishBoardItem[];
  events: SpecialEventItem[];
  pet: VirtualPetState | null;
  achievements: AchievementRecord[];
  surprises: SurpriseDelivery[];
  mediaSession: SharedMediaSession | null;

  presenceByUser: Record<string, PresenceInfo>;
  partnerTyping: boolean;
  localSeatId: string | null;
  partnerSeatId: string | null;
  cozyState: { sameTable: boolean; bothAtWindow: boolean; zone: CafeZone };
  notifications: CafeNotification[];

  setBooting: (v: boolean) => void;
  setSession: (s: AuthSession | null) => void;
  setMe: (p: UserProfile | null) => void;
  setActiveRoom: (r: Room | null) => void;
  setLoadingRoom: (v: boolean) => void;
  setRoomError: (err: string | null) => void;
  setConnectionStatus: (c: ConnectionState) => void;
  setMembers: (m: RoomMember[]) => void;
  setMessages: (fn: ChatMessage[] | ((prev: ChatMessage[]) => ChatMessage[])) => void;
  setDrinks: (fn: DrinkOrder[] | ((prev: DrinkOrder[]) => DrinkOrder[])) => void;
  setGames: (fn: GameSession[] | ((prev: GameSession[]) => GameSession[])) => void;
  setTriviaQuestions: (fn: TriviaQuestion[] | ((prev: TriviaQuestion[]) => TriviaQuestion[])) => void;
  setDailyEntries: (fn: DailyEntry[] | ((prev: DailyEntry[]) => DailyEntry[])) => void;
  setMemories: (fn: MemoryItem[] | ((prev: MemoryItem[]) => MemoryItem[])) => void;
  setTimelineEntries: (fn: TimelineEntry[] | ((prev: TimelineEntry[]) => TimelineEntry[])) => void;
  setLetters: (fn: LetterItem[] | ((prev: LetterItem[]) => LetterItem[])) => void;
  setMemoryJar: (fn: MemoryJarEntry[] | ((prev: MemoryJarEntry[]) => MemoryJarEntry[])) => void;
  setVoiceMessages: (fn: VoiceMessageItem[] | ((prev: VoiceMessageItem[]) => VoiceMessageItem[])) => void;
  setWishItems: (fn: WishBoardItem[] | ((prev: WishBoardItem[]) => WishBoardItem[])) => void;
  setEvents: (fn: SpecialEventItem[] | ((prev: SpecialEventItem[]) => SpecialEventItem[])) => void;
  setPet: (pet: VirtualPetState | null) => void;
  setAchievements: (fn: AchievementRecord[] | ((prev: AchievementRecord[]) => AchievementRecord[])) => void;
  setSurprises: (fn: SurpriseDelivery[] | ((prev: SurpriseDelivery[]) => SurpriseDelivery[])) => void;
  setMediaSession: (m: SharedMediaSession | null) => void;
  setPresenceByUser: (p: Record<string, PresenceInfo>) => void;
  setPartnerTyping: (v: boolean) => void;
  setLocalSeatId: (id: string | null) => void;
  setPartnerSeatId: (id: string | null) => void;
  setCozyState: (c: { sameTable: boolean; bothAtWindow: boolean; zone: CafeZone }) => void;
  pushNotification: (n: Omit<CafeNotification, 'id' | 'createdAt' | 'read'>) => void;
  markNotificationsRead: () => void;
  resetRoomState: () => void;
}

export const useCafeStore = create<CafeStoreState>((set) => ({
  booting: true,
  session: null,
  me: null,
  activeRoom: null,
  loadingRoom: false,
  roomError: null,
  connectionStatus: 'connecting',

  members: [],
  messages: [],
  drinks: [],
  games: [],
  triviaQuestions: [],
  dailyEntries: [],
  memories: [],
  timelineEntries: [],
  letters: [],
  memoryJar: [],
  voiceMessages: [],
  wishItems: [],
  events: [],
  pet: null,
  achievements: [],
  surprises: [],
  mediaSession: null,

  presenceByUser: {},
  partnerTyping: false,
  localSeatId: null,
  partnerSeatId: null,
  cozyState: { sameTable: false, bothAtWindow: false, zone: 'main_seating' },
  notifications: [],

  setBooting: (booting) => set({ booting }),
  setSession: (session) => set({ session }),
  setMe: (me) => set({ me }),
  setActiveRoom: (activeRoom) => set({ activeRoom }),
  setLoadingRoom: (loadingRoom) => set({ loadingRoom }),
  setRoomError: (roomError) => set({ roomError }),
  setConnectionStatus: (connectionStatus) => set({ connectionStatus }),
  setMembers: (members) => set({ members }),
  setMessages: (fn) => set((s) => ({ messages: typeof fn === 'function' ? fn(s.messages) : fn })),
  setDrinks: (fn) => set((s) => ({ drinks: typeof fn === 'function' ? fn(s.drinks) : fn })),
  setGames: (fn) => set((s) => ({ games: typeof fn === 'function' ? fn(s.games) : fn })),
  setTriviaQuestions: (fn) => set((s) => ({ triviaQuestions: typeof fn === 'function' ? fn(s.triviaQuestions) : fn })),
  setDailyEntries: (fn) => set((s) => ({ dailyEntries: typeof fn === 'function' ? fn(s.dailyEntries) : fn })),
  setMemories: (fn) => set((s) => ({ memories: typeof fn === 'function' ? fn(s.memories) : fn })),
  setTimelineEntries: (fn) => set((s) => ({ timelineEntries: typeof fn === 'function' ? fn(s.timelineEntries) : fn })),
  setLetters: (fn) => set((s) => ({ letters: typeof fn === 'function' ? fn(s.letters) : fn })),
  setMemoryJar: (fn) => set((s) => ({ memoryJar: typeof fn === 'function' ? fn(s.memoryJar) : fn })),
  setVoiceMessages: (fn) => set((s) => ({ voiceMessages: typeof fn === 'function' ? fn(s.voiceMessages) : fn })),
  setWishItems: (fn) => set((s) => ({ wishItems: typeof fn === 'function' ? fn(s.wishItems) : fn })),
  setEvents: (fn) => set((s) => ({ events: typeof fn === 'function' ? fn(s.events) : fn })),
  setPet: (pet) => set({ pet }),
  setAchievements: (fn) => set((s) => ({ achievements: typeof fn === 'function' ? fn(s.achievements) : fn })),
  setSurprises: (fn) => set((s) => ({ surprises: typeof fn === 'function' ? fn(s.surprises) : fn })),
  setMediaSession: (mediaSession) => set({ mediaSession }),
  setPresenceByUser: (presenceByUser) => set({ presenceByUser }),
  setPartnerTyping: (partnerTyping) => set({ partnerTyping }),
  setLocalSeatId: (localSeatId) => set({ localSeatId }),
  setPartnerSeatId: (partnerSeatId) => set({ partnerSeatId }),
  setCozyState: (cozyState) => set({ cozyState }),
  pushNotification: (n) =>
    set((s) => ({
      notifications: [
        {
          ...n,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          createdAt: new Date().toISOString(),
          read: false,
        },
        ...s.notifications,
      ].slice(0, 35),
    })),
  markNotificationsRead: () =>
    set((s) => ({
      notifications: s.notifications.map((n) => ({ ...n, read: true })),
    })),
  resetRoomState: () =>
    set({
      activeRoom: null,
      members: [],
      messages: [],
      drinks: [],
      games: [],
      triviaQuestions: [],
      dailyEntries: [],
      memories: [],
      timelineEntries: [],
      letters: [],
      memoryJar: [],
      voiceMessages: [],
      wishItems: [],
      events: [],
      pet: null,
      achievements: [],
      surprises: [],
      mediaSession: null,
      presenceByUser: {},
      partnerTyping: false,
      localSeatId: null,
      partnerSeatId: null,
    }),
}));
