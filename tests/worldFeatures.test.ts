import { describe, it, expect, beforeEach } from 'vitest';
import { LocalBackend } from '../src/lib/backend/localBackend';
import { detectZoneFromPosition, TILE_SIZE } from '../src/game/cafeLayout';
import { computePetActionState } from '../src/lib/backend/worldHelpers';

// Polyfill browser Web Storage APIs cleanly for Vitest Node test environment if absent
function ensureWebStoragePolyfill() {
  const createMemStorage = () => {
    const store = new Map<string, string>();
    return {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
      clear: () => store.clear(),
    };
  };
  if (typeof globalThis.localStorage === 'undefined') {
    (globalThis as unknown as { localStorage: ReturnType<typeof createMemStorage> }).localStorage = createMemStorage();
  }
  if (typeof globalThis.sessionStorage === 'undefined') {
    (globalThis as unknown as { sessionStorage: ReturnType<typeof createMemStorage> }).sessionStorage = createMemStorage();
  }
}

describe('Midnight Café Relationship, World Extensions & Progression', () => {
  beforeEach(() => {
    ensureWebStoragePolyfill();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('detects expanded zones including Secret Library, Secret Garden, and Private Movie Room', () => {
    expect(detectZoneFromPosition(48 * TILE_SIZE, 11 * TILE_SIZE)).toBe('secret_library');
    expect(detectZoneFromPosition(8 * TILE_SIZE, 28 * TILE_SIZE)).toBe('secret_garden');
    expect(detectZoneFromPosition(46 * TILE_SIZE, 28 * TILE_SIZE)).toBe('movie_room');
    expect(detectZoneFromPosition(21 * TILE_SIZE, 23 * TILE_SIZE)).toBe('terrace');
  });

  it('persists Open When letters, Memory Jar, Timeline, Wish Board, Pet care, Surprises, Achievements & Map progression', async () => {
    const backend = new LocalBackend();
    const u1 = await backend.signUp({
      email: 'sangli@cafe.dev',
      password: 'password123',
      displayName: 'Aarav',
      city: 'Sangli, Maharashtra',
    });
    const u2 = await backend.signUp({
      email: 'pune@cafe.dev',
      password: 'password123',
      displayName: 'Meera',
      city: 'Pune, Maharashtra',
    });

    const room = await backend.createPrivateRoom(u1.session.userId, 'Sangli x Pune Cafe');
    await backend.joinRoomByCode(u2.session.userId, room.inviteCode);

    // Mood & Drink customization
    const moodProfile = await backend.updateProfile(u1.session.userId, { mood: 'missing_you' });
    expect(moodProfile.mood).toBe('missing_you');

    const drink = await backend.orderDrink({
      roomId: room.id,
      orderedBy: u1.session.userId,
      recipientId: u2.session.userId,
      drinkType: 'vanilla_latte',
      customization: { size: 'large', milk: 'oat', sweetness: 'classic', topping: 'cinnamon' },
    });
    expect(drink.customization?.milk).toBe('oat');

    // Open When Letters & Memory Jar & Timeline
    const letter = await backend.sendLetter({
      roomId: room.id,
      senderId: u1.session.userId,
      recipientId: u2.session.userId,
      title: 'When Pune rain misses Sangli',
      body: 'Drink something warm and think of us.',
      category: 'miss_me',
      stationery: 'starlight',
      waxColor: '#b8434a',
      letterDate: '2026-11-30',
    });
    expect(letter.openedAt).toBeNull();
    const opened = await backend.markLetterOpened(room.id, letter.id);
    expect(opened.openedAt).toBeTruthy();

    await backend.addMemoryJarEntry({ roomId: room.id, authorId: u1.session.userId, content: 'Midnight chai call', monthKey: '2026-11' });
    await backend.addTimelineEntry({
      roomId: room.id,
      authorId: u1.session.userId,
      title: 'First Sahyadri Train Trip',
      description: 'Sangli to Pune express together',
      eventDate: '2026-11-29',
      category: 'trip',
    });

    // Wish Board
    const wish = await backend.createWishItem({
      roomId: room.id,
      authorId: u2.session.userId,
      title: 'Kaas Plateau Sunset',
      category: 'places',
      notes: 'Bring hot coffee in a thermos',
    });
    const completedWish = await backend.updateWishItem(room.id, wish.id, { completed: true, pinned: true });
    expect(completedWish.completed).toBe(true);

    // Virtual Pet
    const pet = await backend.adoptOrUpdatePet({
      roomId: room.id,
      name: 'Mochi',
      breed: 'ginger_tabby',
      accessory: 'tiny_bell',
    });
    const afterPlay = computePetActionState(pet, 'play', new Date().toISOString());
    expect(afterPlay.mood).toBe('playful');
    const persistedPet = await backend.performPetAction(room.id, u2.session.userId, 'feed');
    expect(persistedPet.mood).toBe('purring');

    // Achievements idempotency & Surprise delivery & Room Progression & Media Sync
    const a1 = await backend.unlockAchievement(room.id, u1.session.userId, 'first_letter');
    const a2 = await backend.unlockAchievement(room.id, u2.session.userId, 'first_letter');
    expect(a1?.id).toBe(a2?.id);

    const surprise = await backend.sendSurpriseDelivery({
      roomId: room.id,
      senderId: u1.session.userId,
      recipientId: u2.session.userId,
      kind: 'flower',
      title: 'Roses from Sangli',
      message: 'Happy evening!',
    });
    const openedSurprise = await backend.markSurpriseOpened(room.id, surprise.id);
    expect(openedSurprise.openedAt).toBeTruthy();

    const updatedRoom = await backend.updateRoomProgress(room.id, {
      unlockedRooms: ['secret_library', 'movie_room'],
      fishCollection: ['golden_koi'],
      plushies: ['mochi_kitty'],
      mapConfig: {
        nextMeetingDate: '2026-12-25',
        plannedVisits: [{ id: 'v1', title: 'Winter Meet', date: '2026-12-25' }],
        wishlistPlaces: ['Mahabaleshwar'],
        trainTripsCompleted: 2,
      },
    });
    expect(updatedRoom.unlockedRooms).toContain('secret_library');
    expect(updatedRoom.mapConfig?.trainTripsCompleted).toBe(2);

    const media = await backend.updateMediaSession(room.id, u1.session.userId, {
      movieTitle: 'Midnight Cinema',
      moviePlaying: true,
      movieTimeSec: 42,
    });
    expect(media.moviePlaying).toBe(true);

    const snap = await backend.getRoomSnapshot(room.id, u2.session.userId);
    expect(snap.letters).toHaveLength(1);
    expect(snap.memoryJar).toHaveLength(1);
    expect(snap.timelineEntries).toHaveLength(1);
    expect(snap.wishItems).toHaveLength(1);
    expect(snap.pet?.name).toBe('Mochi');
    expect(snap.achievements).toHaveLength(1);
    expect(snap.surprises).toHaveLength(1);
    expect(snap.mediaSession?.movieTimeSec).toBe(42);
  });
});
