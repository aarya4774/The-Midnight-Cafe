import { describe, it, expect, beforeEach } from 'vitest';
import { LocalBackend } from '../src/lib/backend/localBackend';
import { createInitialGameState } from '../src/lib/games/engines';

function makeMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k),
    clear: () => store.clear(),
  };
}

describe('LocalBackend Private Room & Full Feature Persistence', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', { value: makeMemoryStorage(), configurable: true });
    Object.defineProperty(globalThis, 'sessionStorage', { value: makeMemoryStorage(), configurable: true });
  });

  it('enforces 2-guest maximum privacy on rooms and persists chat/daily/drinks/games/memories', async () => {
    const backend = new LocalBackend();

    const p1 = await backend.signUp({ email: 'maya@example.com', password: 'secret123', displayName: 'Maya', city: 'Seattle' });
    const room = await backend.createPrivateRoom(p1.session.userId, 'Our Rainy Hideout');
    expect(room.inviteCode).toMatch(/^CAFE-[A-Z0-9]{4}$/);

    const p2 = await backend.signUp({ email: 'liam@example.com', password: 'secret123', displayName: 'Liam', city: 'Tokyo' });
    const joined = await backend.joinRoomByCode(p2.session.userId, room.inviteCode);
    expect(joined.id).toBe(room.id);

    // 3rd person must be rejected!
    const p3 = await backend.signUp({ email: 'stranger@example.com', password: 'secret123', displayName: 'Intruder', city: 'Paris' });
    await expect(backend.joinRoomByCode(p3.session.userId, room.inviteCode)).rejects.toThrow(/already has two guests/i);

    // Non-member cannot read room snapshot!
    await expect(backend.getRoomSnapshot(room.id, p3.session.userId)).rejects.toThrow(/do not have access/i);

    // Chat & Reactions persist cleanly
    const msg = await backend.sendMessage({
      roomId: room.id,
      senderId: p1.session.userId,
      type: 'text',
      content: 'Look at the terrace stars!',
    });
    const reacted = await backend.toggleReaction(room.id, msg.id, '❤️', p2.session.userId);
    expect(reacted.reactions['❤️']).toContain(p2.session.userId);

    // Drinks ordering persists
    await backend.orderDrink({
      roomId: room.id,
      orderedBy: p1.session.userId,
      recipientId: p2.session.userId,
      drinkType: 'cappuccino',
      note: 'Stay warm!',
    });

    // Daily Moments & Shared Streak increments when both complete
    await backend.saveDailyResponse({
      roomId: room.id,
      userId: p1.session.userId,
      entryDate: '2026-11-29',
      promptIndex: 0,
      memberIds: [p1.session.userId, p2.session.userId],
      patch: { questionAnswer: 'Talking with you', challengeDone: true },
      markCompleted: true,
    });
    const daily2 = await backend.saveDailyResponse({
      roomId: room.id,
      userId: p2.session.userId,
      entryDate: '2026-11-29',
      promptIndex: 0,
      memberIds: [p1.session.userId, p2.session.userId],
      patch: { questionAnswer: 'Your laugh', challengeDone: true },
      markCompleted: true,
    });
    expect(daily2.room.streakCount).toBe(1);
    expect(daily2.entry.completedBy).toHaveLength(2);

    // Mini-game invite + accept + custom trivia question
    const game = await backend.createGameInvite({
      roomId: room.id,
      invitedBy: p1.session.userId,
      partnerId: p2.session.userId,
      gameType: 'tic_tac_toe',
      initialState: createInitialGameState('tic_tac_toe', p1.session.userId, p2.session.userId),
    });
    expect(game.status).toBe('invited');
    const accepted = await backend.updateGameSession(room.id, game.id, { status: 'active' });
    expect(accepted.status).toBe('active');
    await backend.addTriviaQuestion({
      roomId: room.id,
      createdBy: p2.session.userId,
      question: 'Where did we meet?',
      options: ['Coffee shop', 'University', 'Online'],
      correctIndex: 0,
      category: 'Custom',
    });

    // Café personalization persists
    const updatedRoom = await backend.updateRoomConfig(room.id, {
      ...room.cafeConfig,
      fireplaceCat: true,
      fairyLights: true,
    });
    expect(updatedRoom.cafeConfig.fireplaceCat).toBe(true);

    // Snapshot recovers everything after refresh
    const snap = await backend.getRoomSnapshot(room.id, p2.session.userId);
    expect(snap.messages).toHaveLength(1);
    expect(snap.drinks).toHaveLength(1);
    expect(snap.games).toHaveLength(1);
    expect(snap.triviaQuestions.some((q) => q.question === 'Where did we meet?')).toBe(true);
    expect(snap.dailyEntries).toHaveLength(1);
    expect(snap.room.streakCount).toBe(1);
    expect(snap.room.cafeConfig.fairyLights).toBe(true);
  });
});
