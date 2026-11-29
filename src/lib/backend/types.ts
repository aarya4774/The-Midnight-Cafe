import type {
  AchievementRecord,
  AuthSession,
  BroadcastConsumeEvent,
  BroadcastEmoteEvent,
  CafeConfig,
  ChatMessage,
  ChatMessageType,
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

export type ConnectionState = 'connecting' | 'connected' | 'reconnecting' | 'error';

export interface RoomSnapshot {
  room: Room;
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
}

export interface RoomSubscriptionHandlers {
  onConnectionChange: (status: ConnectionState) => void;
  onPresenceChange: (presenceByUser: Record<string, PresenceInfo>) => void;
  onRemotePlayerState: (state: PlayerRealtimeState) => void;
  onEmote: (event: BroadcastEmoteEvent) => void;
  onConsumeAnim: (event: BroadcastConsumeEvent) => void;
  onRoomUpdated: (room: Room) => void;
  onMembersUpdated: (members: RoomMember[]) => void;
  onMessage: (message: ChatMessage) => void;
  onDrink: (drink: DrinkOrder) => void;
  onGame: (game: GameSession) => void;
  onTriviaQuestion: (question: TriviaQuestion) => void;
  onDailyEntry: (entry: DailyEntry) => void;
  onMemoryUpsert: (memory: MemoryItem) => void;
  onMemoryDelete: (memoryId: string) => void;
  onTimeline?: (entry: TimelineEntry) => void;
  onLetter?: (letter: LetterItem) => void;
  onMemoryJar?: (entry: MemoryJarEntry) => void;
  onVoiceMessage?: (voice: VoiceMessageItem) => void;
  onVoiceDelete?: (voiceId: string) => void;
  onWishUpsert?: (wish: WishBoardItem) => void;
  onWishDelete?: (wishId: string) => void;
  onEventUpsert?: (eventItem: SpecialEventItem) => void;
  onEventDelete?: (eventId: string) => void;
  onPetUpdated?: (pet: VirtualPetState) => void;
  onAchievement?: (achievement: AchievementRecord) => void;
  onSurprise?: (surprise: SurpriseDelivery) => void;
  onMediaSession?: (media: SharedMediaSession) => void;
}

export interface RoomChannelHandle {
  broadcastPlayerState: (state: PlayerRealtimeState) => void;
  updatePresence: (presence: Omit<PresenceInfo, 'lastSeen'>) => void;
  broadcastEmote: (event: BroadcastEmoteEvent) => void;
  broadcastConsumeAnim: (event: BroadcastConsumeEvent) => void;
  unsubscribe: () => void;
}

export interface CafeBackend {
  readonly mode: 'supabase' | 'local';

  // Auth & Profile
  getSession(): Promise<AuthSession | null>;
  signUp(params: {
    email: string;
    password: string;
    displayName: string;
    city: string;
  }): Promise<{ session: AuthSession; profile: UserProfile }>;
  signIn(params: { email: string; password: string }): Promise<{ session: AuthSession; profile: UserProfile }>;
  signOut(): Promise<void>;
  getProfile(userId: string): Promise<UserProfile | null>;
  updateProfile(
    userId: string,
    patch: Partial<
      Pick<UserProfile, 'displayName' | 'city' | 'timezone' | 'avatar' | 'unlockedItems' | 'cozyBeans' | 'mood' | 'lastSeenAt'>
    >
  ): Promise<UserProfile>;

  // Private Rooms (Max 2 members)
  listMyRooms(userId: string): Promise<Room[]>;
  createPrivateRoom(userId: string, name: string): Promise<Room>;
  joinRoomByCode(userId: string, code: string): Promise<Room>;
  getRoomSnapshot(roomId: string, viewerId: string): Promise<RoomSnapshot>;
  updateRoomConfig(roomId: string, config: CafeConfig): Promise<Room>;
  updateRoomProgress(
    roomId: string,
    patch: Partial<Pick<Room, 'unlockedRooms' | 'unlockedRecipes' | 'fishCollection' | 'plushies' | 'mapConfig'>>
  ): Promise<Room>;
  awardBeans(userId: string, delta: number): Promise<UserProfile>;

  // Communication
  sendMessage(params: {
    roomId: string;
    senderId: string;
    type: ChatMessageType;
    content: string;
    metadata?: Record<string, unknown>;
  }): Promise<ChatMessage>;
  toggleReaction(roomId: string, messageId: string, emoji: string, userId: string): Promise<ChatMessage>;

  // Drinks
  orderDrink(params: {
    roomId: string;
    orderedBy: string;
    recipientId: string;
    drinkType: DrinkType;
    note?: string;
    customization?: DrinkCustomization;
  }): Promise<DrinkOrder>;
  updateDrinkOrder(
    roomId: string,
    orderId: string,
    patch: Partial<Pick<DrinkOrder, 'status' | 'deliveredAt' | 'tableId' | 'sipsRemaining' | 'finishedAt'>>
  ): Promise<DrinkOrder>;

  // Mini-games
  createGameInvite(params: {
    roomId: string;
    invitedBy: string;
    partnerId: string;
    gameType: MiniGameType;
    initialState: Record<string, unknown>;
    scores?: Record<string, number>;
  }): Promise<GameSession>;
  updateGameSession(
    roomId: string,
    gameId: string,
    patch: Partial<Pick<GameSession, 'status' | 'currentTurn' | 'state' | 'winnerId' | 'scores'>>
  ): Promise<GameSession>;
  addTriviaQuestion(params: {
    roomId: string;
    createdBy: string;
    question: string;
    options: string[];
    correctIndex: number | null;
    category: string;
  }): Promise<TriviaQuestion>;

  // Daily Moments
  saveDailyResponse(params: {
    roomId: string;
    userId: string;
    entryDate: string;
    promptIndex: number;
    memberIds: string[];
    patch: Partial<DailyResponseEntry>;
    markCompleted?: boolean;
  }): Promise<{ entry: DailyEntry; room: Room }>;

  // Memories Wall & Timeline
  uploadMemory(params: {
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
  }): Promise<MemoryItem>;
  updateMemoryPosition(roomId: string, memoryId: string, posX: number, posY: number, rotation: number): Promise<MemoryItem>;
  deleteMemory(roomId: string, memoryId: string, imagePath: string): Promise<void>;
  addTimelineEntry(params: {
    roomId: string;
    authorId: string;
    title: string;
    description: string;
    eventDate: string;
    category: TimelineEntry['category'];
  }): Promise<TimelineEntry>;

  // Open When Letters & Memory Jar
  sendLetter(params: {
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
  }): Promise<LetterItem>;
  markLetterOpened(roomId: string, letterId: string): Promise<LetterItem>;
  addMemoryJarEntry(params: {
    roomId: string;
    authorId: string;
    content: string;
    monthKey?: string;
  }): Promise<MemoryJarEntry>;

  // Voice Cassettes
  uploadVoiceMessage(params: {
    roomId: string;
    senderId: string;
    title: string;
    audioBlob: Blob;
    durationSeconds: number;
    cassetteColor: string;
  }): Promise<VoiceMessageItem>;
  deleteVoiceMessage(roomId: string, voiceId: string, audioPath: string): Promise<void>;

  // Wish Board
  createWishItem(params: {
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
  }): Promise<WishBoardItem>;
  updateWishItem(
    roomId: string,
    wishId: string,
    patch: Partial<Pick<WishBoardItem, 'title' | 'category' | 'notes' | 'pinned' | 'completed' | 'posX' | 'posY' | 'color'>>
  ): Promise<WishBoardItem>;
  deleteWishItem(roomId: string, wishId: string): Promise<void>;

  // Special Events
  addSpecialEvent(params: {
    roomId: string;
    createdBy: string;
    title: string;
    eventType: SpecialEventItem['eventType'];
    eventDate: string;
    message: string;
  }): Promise<SpecialEventItem>;
  deleteSpecialEvent(roomId: string, eventId: string): Promise<void>;

  // Virtual Pet
  adoptOrUpdatePet(params: {
    roomId: string;
    name: string;
    breed: PetBreed;
    accessory?: PetAccessory;
    bedStyle?: string;
  }): Promise<VirtualPetState>;
  performPetAction(roomId: string, userId: string, action: PetAction): Promise<VirtualPetState>;

  // Achievements & Surprises
  unlockAchievement(roomId: string, userId: string, achievementId: string): Promise<AchievementRecord | null>;
  sendSurpriseDelivery(params: {
    roomId: string;
    senderId: string;
    recipientId: string;
    kind: SurpriseKind;
    title: string;
    message: string;
  }): Promise<SurpriseDelivery>;
  markSurpriseOpened(roomId: string, surpriseId: string): Promise<SurpriseDelivery>;

  // Shared Media Session (Movie Room & Music Queue)
  updateMediaSession(
    roomId: string,
    userId: string,
    patch: Partial<Omit<SharedMediaSession, 'roomId' | 'updatedAt' | 'updatedBy'>>
  ): Promise<SharedMediaSession>;

  // Real-time Subscription
  subscribeRoom(roomId: string, userId: string, handlers: RoomSubscriptionHandlers): RoomChannelHandle;

  // Quick emote helper
  emitEmoteAction(roomId: string, fromUserId: string, toUserId: string, action: EmoteAction, channel: RoomChannelHandle | null): Promise<void>;
}
