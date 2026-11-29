import type {
  PetAction,
  Room,
  RoomMapConfig,
  SharedMediaSession,
  VirtualPetState,
} from '../../types/cafe';

export const DEFAULT_MAP_CONFIG: RoomMapConfig = {
  nextMeetingDate: null,
  plannedVisits: [],
  wishlistPlaces: ['Sinhagad Fort Sunset', 'Kaas Plateau Blooms', 'FC Road Late Ice Cream'],
  trainTripsCompleted: 0,
};

export const DEFAULT_UNLOCKED_ROOMS = ['main_cafe'];
export const DEFAULT_UNLOCKED_RECIPES = ['pizza', 'pasta', 'pancakes'];

/**
 * Ensures newly added optional world progression fields on Room have deterministic defaults.
 */
export function normalizeRoom(room: Room): Room {
  return {
    ...room,
    unlockedRooms: room.unlockedRooms && room.unlockedRooms.length > 0 ? room.unlockedRooms : [...DEFAULT_UNLOCKED_ROOMS],
    unlockedRecipes:
      room.unlockedRecipes && room.unlockedRecipes.length > 0 ? room.unlockedRecipes : [...DEFAULT_UNLOCKED_RECIPES],
    fishCollection: room.fishCollection ?? [],
    plushies: room.plushies ?? [],
    mapConfig: room.mapConfig ?? { ...DEFAULT_MAP_CONFIG },
    cafeConfig: {
      ...room.cafeConfig,
      wallpaper: room.cafeConfig.wallpaper ?? 'warm_wood',
      floorStyle: room.cafeConfig.floorStyle ?? 'classic_oak',
      weather: room.cafeConfig.weather ?? 'gentle_rain',
      timeOfDay: room.cafeConfig.timeOfDay ?? 'midnight',
      timeAuto: room.cafeConfig.timeAuto ?? false,
    },
  };
}

export function createDefaultMediaSession(roomId: string): SharedMediaSession {
  return {
    roomId,
    movieUrl: '',
    movieTitle: 'Midnight Starlight Cinema',
    moviePlaying: false,
    movieTimeSec: 0,
    musicQueue: ['track_midnight', 'track_waltz', 'track_terrace'],
    musicIndex: 0,
    musicPlaying: true,
    updatedBy: null,
    updatedAt: new Date().toISOString(),
  };
}

function clampStat(val: number): number {
  return Math.max(0, Math.min(100, Math.round(val)));
}

/**
 * Applies a care action (feed, play, pet, sleep) to a VirtualPetState and derives its new mood.
 */
export function computePetActionState(
  current: VirtualPetState,
  action: PetAction,
  nowIso: string
): VirtualPetState {
  let hunger = current.hunger;
  let happiness = current.happiness;
  let energy = current.energy;
  let mood: VirtualPetState['mood'] = current.mood;

  if (action === 'feed') {
    hunger = clampStat(hunger + 28);
    happiness = clampStat(happiness + 10);
    energy = clampStat(energy + 8);
    mood = 'purring';
  } else if (action === 'play') {
    happiness = clampStat(happiness + 24);
    energy = clampStat(energy - 14);
    hunger = clampStat(hunger - 8);
    mood = energy < 25 ? 'sleepy' : 'playful';
  } else if (action === 'pet') {
    happiness = clampStat(happiness + 18);
    mood = 'purring';
  } else if (action === 'sleep') {
    energy = clampStat(energy + 35);
    hunger = clampStat(hunger - 6);
    mood = 'sleepy';
  }

  return {
    ...current,
    hunger,
    happiness,
    energy,
    mood,
    lastInteractionAt: nowIso,
  };
}

export async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(reader.error ?? new Error('Failed to encode media blob'));
    reader.readAsDataURL(blob);
  });
}
