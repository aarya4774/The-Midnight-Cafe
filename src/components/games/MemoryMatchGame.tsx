import { motion } from 'framer-motion';
import { RotateCcw, Trophy } from 'lucide-react';
import { createMemoryMatchState, type MemoryMatchState } from '../../lib/games/engines';
import { soundManager } from '../../lib/audio/soundManager';
import type { GameSession, UserProfile } from '../../types/cafe';

interface Props {
  session: GameSession;
  me: UserProfile;
  partner: UserProfile;
  onUpdate: (patch: Partial<Pick<GameSession, 'status' | 'currentTurn' | 'state' | 'winnerId' | 'scores'>>) => Promise<void>;
  onWinBeans: (beans: number) => void;
}

export function MemoryMatchGame({ session, me, partner, onUpdate, onWinBeans }: Props) {
  const state = session.state as unknown as MemoryMatchState;
  const isMyTurn = session.status === 'active' && session.currentTurn === me.id;
  const finished = session.status === 'finished';

  const handleCardFlip = async (cardIndex: number) => {
    if (!isMyTurn || state.mismatchPending) return;
    const card = state.cards[cardIndex];
    if (!card || card.matchedBy || state.flippedIndices.includes(cardIndex)) return;

    soundManager.playClick();
    const nextFlipped = [...state.flippedIndices, cardIndex];

    if (nextFlipped.length < 2) {
      await onUpdate({
        state: { ...state, flippedIndices: nextFlipped } as unknown as Record<string, unknown>,
      });
      return;
    }

    const [idxA, idxB] = nextFlipped;
    const cardA = state.cards[idxA];
    const cardB = state.cards[idxB];

    if (cardA.symbolId === cardB.symbolId) {
      // Match found! Same player keeps turn!
      const nextCards = state.cards.map((c) =>
        c.index === idxA || c.index === idxB ? { ...c, matchedBy: me.id } : c
      );
      const nextPairs = {
        ...state.pairCounts,
        [me.id]: (state.pairCounts[me.id] ?? 0) + 1,
      };
      const allMatched = nextCards.every((c) => c.matchedBy !== null);
      const nextScores = { ...session.scores };
      let winnerId: string | null = null;

      if (allMatched) {
        const myP = nextPairs[me.id] ?? 0;
        const pP = nextPairs[partner.id] ?? 0;
        if (myP > pP) {
          winnerId = me.id;
          nextScores[me.id] = (nextScores[me.id] ?? 0) + 1;
        } else if (pP > myP) {
          winnerId = partner.id;
          nextScores[partner.id] = (nextScores[partner.id] ?? 0) + 1;
        }
        soundManager.playGameWin();
        onWinBeans(15);
      } else {
        soundManager.playChime();
      }

      await onUpdate({
        state: {
          ...state,
          cards: nextCards,
          flippedIndices: [],
          pairCounts: nextPairs,
          mismatchPending: false,
        } as unknown as Record<string, unknown>,
        status: allMatched ? 'finished' : 'active',
        winnerId,
        currentTurn: allMatched ? null : me.id,
        scores: nextScores,
      });
    } else {
      // Mismatch: show both briefly, then clear and pass turn to partner
      await onUpdate({
        state: {
          ...state,
          flippedIndices: nextFlipped,
          mismatchPending: true,
        } as unknown as Record<string, unknown>,
      });

      window.setTimeout(async () => {
        await onUpdate({
          state: {
            ...state,
            flippedIndices: [],
            mismatchPending: false,
          } as unknown as Record<string, unknown>,
          currentTurn: partner.id,
        });
      }, 950);
    }
  };

  const handleRestart = async () => {
    soundManager.playClick();
    const fresh = createMemoryMatchState(me.id, partner.id, Date.now());
    await onUpdate({
      state: fresh as unknown as Record<string, unknown>,
      status: 'active',
      winnerId: null,
      currentTurn: partner.id,
    });
  };

  return (
    <div className="flex flex-col items-center gap-4 max-w-md mx-auto">
      <div className="w-full flex items-center justify-between px-4 py-2 rounded-xl bg-[#180f0b] border border-[#543426] text-xs">
        <span>
          {me.displayName}: <strong className="text-[#f2a65a]">{state.pairCounts?.[me.id] ?? 0} pairs</strong>
        </span>
        <span>
          {partner.displayName}: <strong className="text-[#ebd7c3]">{state.pairCounts?.[partner.id] ?? 0} pairs</strong>
        </span>
      </div>

      {finished ? (
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#3a231a] border border-[#f2a65a] text-sm text-[#ffd875]">
          <Trophy className="w-4 h-4" />
          {session.winnerId === null
            ? 'Tied memory match! (+15 🫘)'
            : session.winnerId === me.id
              ? 'You matched the most pairs! (+15 🫘)'
              : `${partner.displayName} won this round! (+15 🫘)`}
        </div>
      ) : (
        <p className="font-pixel text-xs text-[#f2a65a]">
          {isMyTurn ? 'Flip two matching café cards' : `${partner.displayName}'s turn to flip...`}
        </p>
      )}

      <div className="grid grid-cols-4 gap-2.5">
        {state.cards.map((card) => {
          const isOpen = card.matchedBy !== null || state.flippedIndices.includes(card.index);
          return (
            <motion.button
              key={card.index}
              type="button"
              whileTap={{ scale: 0.95 }}
              disabled={!isMyTurn || isOpen || state.mismatchPending}
              onClick={() => handleCardFlip(card.index)}
              className={`w-16 h-20 sm:w-20 sm:h-24 rounded-xl border-2 flex items-center justify-center text-2xl transition ${
                card.matchedBy
                  ? 'bg-[#35664c]/35 border-[#7eb088]'
                  : isOpen
                    ? 'bg-[#3d251b] border-[#f2a65a]'
                    : 'bg-[#261712] border-[#543426] hover:border-[#e08e45]'
              }`}
            >
              {isOpen ? (
                <motion.span initial={{ scale: 0.5 }} animate={{ scale: 1 }}>
                  {card.emoji}
                </motion.span>
              ) : (
                <span className="font-pixel text-xs text-[#8c5c44]">☕</span>
              )}
            </motion.button>
          );
        })}
      </div>

      {finished && (
        <button
          type="button"
          onClick={handleRestart}
          className="cafe-btn-primary rounded-lg px-4 py-2 text-xs font-pixel flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Shuffle New Deck
        </button>
      )}
    </div>
  );
}
