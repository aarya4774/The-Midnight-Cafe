export type NavSection =
  | 'cafe'
  | 'arcade'
  | 'daily'
  | 'memories'
  | 'letters'
  | 'wishboard'
  | 'map'
  | 'settings';

export type CafeZone =
  | 'main_seating'
  | 'coffee_counter'
  | 'window_seating'
  | 'terrace'
  | 'fireplace'
  | 'memories_wall'
  | 'game_nook'
  | 'secret_library'
  | 'secret_garden'
  | 'movie_room';

export type HairStyle =
  | 'soft_waves'
  | 'short_crop'
  | 'messy_bun'
  | 'bob_cut'
  | 'curly_fluff'
  | 'long_straight'
  | 'side_part'
  | 'twin_tails'
  | 'ponytail';

export type OutfitStyle =
  | 'knit_sweater'
  | 'cardigan'
  | 'hoodie'
  | 'barista_apron'
  | 'turtleneck'
  | 'denim_jacket'
  | 'flannel'
  | 'blazer_vest';

export type AccessoryStyle =
  | 'none'
  | 'glasses'
  | 'sunglasses'
  | 'beret'
  | 'beanie'
  | 'scarf'
  | 'cat_ears'
  | 'headphones'
  | 'hair_bow'
  | 'crown';

export type EyeStyle = 'bright' | 'sleepy' | 'sparkle' | 'wink';
export type CheekStyle = 'rosy' | 'freckles' | 'none';

export type MoodType =
  | 'happy'
  | 'tired'
  | 'stressed'
  | 'excited'
  | 'missing_you'
  | 'relaxed'
  | 'need_company'
  | 'not_great';

export interface AvatarConfig {
  skinTone: string;
  hairStyle: HairStyle;
  hairColor: string;
  outfitStyle: OutfitStyle;
  outfitColor: string;
  bottomColor: string;
  accessory: AccessoryStyle;
  eyeColor?: string;
  eyeStyle?: EyeStyle;
  cheekStyle?: CheekStyle;
  accessoryColor?: string;
}

export interface UserProfile {
  id: string;
  displayName: string;
  city: string;
  timezone: string;
  avatar: AvatarConfig;
  unlockedItems: string[];
  cozyBeans: number; // Café Coins
  mood?: MoodType;
  lastSeenAt?: string;
}

export type MusicTrackId = 'track_midnight' | 'track_waltz' | 'track_terrace';

export type WeatherType = 'gentle_rain' | 'thunderstorm' | 'snowfall' | 'starry_clear' | 'cozy_fog' | 'wind';

export type TimeOfDay = 'sunrise' | 'morning' | 'afternoon' | 'sunset' | 'evening' | 'midnight';

export interface CafeConfig {
  wallDecor: string[];
  tableDecor: string;
  wallpaper?: string;
  floorStyle?: string;
  activeTrack: MusicTrackId;
  fireplaceCat: boolean;
  fairyLights: boolean;
  extraPlants: boolean;
  spotifyUrl?: string | null;
  spotifyTitle?: string | null;
  weather?: WeatherType;
  weatherAuto?: boolean;
  timeOfDay?: TimeOfDay;
  timeAuto?: boolean;
  celebrationPreview?: boolean;
}

export interface RoomMapConfig {
  nextMeetingDate: string | null;
  plannedVisits: Array<{ id: string; title: string; date: string }>;
  wishlistPlaces: string[];
  trainTripsCompleted: number;
}

export interface Room {
  id: string;
  name: string;
  inviteCode: string;
  createdBy: string;
  cafeConfig: CafeConfig;
  unlockedRooms?: string[];
  unlockedRecipes?: string[];
  fishCollection?: string[];
  plushies?: string[];
  mapConfig?: RoomMapConfig;
  streakCount: number;
  lastStreakDate: string | null;
  createdAt: string;
}

export interface RoomMember {
  roomId: string;
  userId: string;
  role: 'host' | 'guest';
  joinedAt: string;
  profile?: UserProfile;
}

export type Direction = 'down' | 'up' | 'left' | 'right';

export type DrinkType =
  | 'cappuccino'
  | 'latte'
  | 'americano'
  | 'vanilla_latte'
  | 'hot_chocolate'
  | 'espresso'
  | 'caramel_macchiato'
  | 'matcha_latte'
  | 'lavender_tea'
  | 'strawberry_milkshake'
  | 'iced_coffee'
  | 'butter_croissant'
  | 'cinnamon_roll'
  | 'strawberry_shortcake';

export interface DrinkCustomization {
  size: 'regular' | 'large';
  milk: 'whole' | 'oat' | 'almond';
  sweetness: 'unsweetened' | 'classic' | 'extra';
  topping: 'none' | 'cinnamon' | 'whipped_cream' | 'cocoa';
}

export type OrderStatus = 'preparing' | 'ready_for_table' | 'delivering' | 'served' | 'finished';

export type EmoteAction =
  | 'hug'
  | 'hold_hands'
  | 'kiss'
  | 'wave'
  | 'dance'
  | 'high_five'
  | 'sit_together'
  | 'shoulder_to_shoulder'
  | 'blow_kiss'
  | 'laugh'
  | 'cry'
  | 'sleep'
  | 'coffee'
  | 'heart';

export interface PlayerRealtimeState {
  userId: string;
  x: number;
  y: number;
  direction: Direction;
  isMoving: boolean;
  sittingSeatId: string | null;
  zone: CafeZone;
  heldDrink: DrinkType | null;
  isTyping: boolean;
  activityLabel?: string;
  mood?: MoodType;
  away?: boolean;
  updatedAt: number;
}

export interface PresenceInfo {
  userId: string;
  online: boolean;
  away?: boolean;
  zone: CafeZone;
  sittingSeatId: string | null;
  activityLabel?: string;
  mood?: MoodType;
  lastSeen: string;
}

export type ChatMessageType = 'text' | 'quick' | 'gift' | 'system' | 'action';

export interface ChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  type: ChatMessageType;
  content: string;
  metadata: Record<string, unknown>;
  reactions: Record<string, string[]>;
  createdAt: string;
}

export interface DrinkOrder {
  id: string;
  roomId: string;
  orderedBy: string;
  recipientId: string;
  drinkType: DrinkType;
  note?: string;
  customization?: DrinkCustomization;
  prepSeconds: number;
  status: OrderStatus;
  readyAt: string;
  deliveredAt?: string | null;
  tableId?: string | null;
  sipsRemaining?: number;
  finishedAt?: string | null;
  createdAt: string;
}

export type MiniGameType =
  | 'tic_tac_toe'
  | 'connect_four'
  | 'rock_paper_scissors'
  | 'word_guess'
  | 'memory_match'
  | 'couple_trivia'
  | 'bowling'
  | 'rhythm_battle'
  | 'cook_together'
  | 'fishing'
  | 'kart_racing'
  | 'claw_machine'
  | 'pictionary'
  | 'dots_and_boxes'
  | 'battleship';

export type GameStatus = 'invited' | 'active' | 'finished' | 'declined';

export interface GameSession {
  id: string;
  roomId: string;
  gameType: MiniGameType;
  status: GameStatus;
  invitedBy: string;
  currentTurn: string | null;
  state: Record<string, unknown>;
  winnerId: string | null;
  scores: Record<string, number>;
  createdAt: string;
  updatedAt: string;
}

export interface TriviaQuestion {
  id: string;
  roomId: string;
  createdBy: string;
  question: string;
  options: string[];
  correctIndex: number | null;
  category: string;
  createdAt: string;
}

export interface DailyResponseEntry {
  questionAnswer?: string;
  challengeNote?: string;
  challengeDone?: boolean;
  starterNote?: string;
  starterDone?: boolean;
  answeredAt?: string;
}

export interface DailyEntry {
  id: string;
  roomId: string;
  entryDate: string;
  promptIndex: number;
  responses: Record<string, DailyResponseEntry>;
  completedBy: string[];
  updatedAt: string;
}

export interface MemoryItem {
  id: string;
  roomId: string;
  uploadedBy: string;
  imageUrl: string;
  imagePath: string;
  caption: string;
  location?: string;
  description?: string;
  memoryDate: string;
  posX: number;
  posY: number;
  rotation: number;
  createdAt: string;
}

export interface TimelineEntry {
  id: string;
  roomId: string;
  authorId: string;
  title: string;
  description: string;
  eventDate: string;
  category: 'milestone' | 'date' | 'trip' | 'note';
  createdAt: string;
}

export type OpenWhenCategory =
  | 'miss_me'
  | 'sad'
  | 'cant_sleep'
  | 'bad_day'
  | 'motivation'
  | 'happy'
  | 'birthday'
  | 'meet_again';

export interface LetterItem {
  id: string;
  roomId: string;
  senderId: string;
  recipientId: string;
  title: string;
  body: string;
  category: OpenWhenCategory;
  stationery: 'parchment' | 'starlight' | 'rose' | 'espresso';
  waxColor: string;
  photoUrl?: string | null;
  unlockAt?: string | null;
  openedAt?: string | null;
  letterDate: string;
  createdAt: string;
}

export interface MemoryJarEntry {
  id: string;
  roomId: string;
  authorId: string;
  content: string;
  monthKey: string; // YYYY-MM
  createdAt: string;
}

export interface VoiceMessageItem {
  id: string;
  roomId: string;
  senderId: string;
  title: string;
  audioUrl: string;
  audioPath: string;
  durationSeconds: number;
  cassetteColor: string;
  createdAt: string;
}

export type WishCategory = 'places' | 'restaurants' | 'buy' | 'activities' | 'dates' | 'travel' | 'goals';

export interface WishBoardItem {
  id: string;
  roomId: string;
  authorId: string;
  title: string;
  category: WishCategory;
  notes: string;
  photoUrl?: string | null;
  pinned: boolean;
  completed: boolean;
  posX: number;
  posY: number;
  color: string;
  createdAt: string;
}

export interface SpecialEventItem {
  id: string;
  roomId: string;
  createdBy: string;
  title: string;
  eventType: 'birthday' | 'anniversary' | 'first_meeting' | 'visit' | 'milestone';
  eventDate: string;
  message: string;
  createdAt: string;
}

export type PetBreed = 'ginger_tabby' | 'tuxedo' | 'calico' | 'snow_ragdoll' | 'midnight_void';
export type PetAccessory = 'none' | 'red_ribbon' | 'tiny_bell' | 'knit_scarf' | 'flower_crown';
export type PetAction = 'feed' | 'play' | 'pet' | 'sleep';

export interface VirtualPetState {
  id: string;
  roomId: string;
  name: string;
  breed: PetBreed;
  accessory: PetAccessory;
  bedStyle: string;
  hunger: number;
  happiness: number;
  energy: number;
  mood: 'cozy' | 'playful' | 'sleepy' | 'purring';
  lastInteractionAt: string;
}

export interface AchievementRecord {
  id: string;
  roomId: string;
  achievementId: string;
  unlockedBy: string;
  unlockedAt: string;
}

export type SurpriseKind = 'gift' | 'letter' | 'coffee' | 'flower' | 'voice';

export interface SurpriseDelivery {
  id: string;
  roomId: string;
  senderId: string;
  recipientId: string;
  kind: SurpriseKind;
  title: string;
  message: string;
  openedAt?: string | null;
  createdAt: string;
}

export interface SharedMediaSession {
  roomId: string;
  movieUrl: string;
  movieTitle: string;
  moviePlaying: boolean;
  movieTimeSec: number;
  musicQueue: string[];
  musicIndex: number;
  musicPlaying: boolean;
  updatedBy?: string | null;
  updatedAt: string;
}

export interface AudioVolumes {
  muted: boolean;
  master: number;
  music: number;
  rain: number;
  fireplace: number;
  chatter: number;
  sfx: number;
}

export interface BroadcastEmoteEvent {
  id: string;
  fromUserId: string;
  toUserId: string;
  action: EmoteAction;
  createdAt: number;
}

export interface BroadcastConsumeEvent {
  id: string;
  userId: string;
  drinkType: DrinkType;
  sipsRemaining: number;
  isFinal: boolean;
  createdAt: number;
}

export interface AuthSession {
  userId: string;
  email: string;
}

export interface ProjectedNameplate {
  id: string;
  name: string;
  x: number;
  y: number;
  visible: boolean;
  variant: 'self' | 'partner' | 'barista' | 'pet';
  sublabel?: string;
}

export interface CafeNotification {
  id: string;
  kind: 'partner' | 'gift' | 'letter' | 'voice' | 'daily' | 'event' | 'achievement' | 'upgrade';
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
}
