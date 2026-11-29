import { motion } from 'framer-motion';
import { RotateCcw, Trophy } from 'lucide-react';
import {
  createRpsState,
  resolveRpsRound,
  type RpsChoice,
  type RpsState,
} from '../../lib/games/engines';
import { soundManager } from '../../lib/audio/soundManager';
import type { GameSession, UserProfile } from '../../types/cafe';

interface Props {
  session: GameSession;
  me: UserProfile;
  partner: UserProfile;
  onUpdate: (patch: Partial<Pick<GameSession, 'status' | 'currentTurn' | 'state' | 'winnerId' | 'scores'>>) => Promise<void>;
  onWinBeans: (beans: number) => void;
}

const CHOICES: Array<{ id: RpsChoice; label: string; emoji: string }> = [
  { id: 'rock', label: 'Rock', emoji: '🪨' },
  { id: 'paper', label: 'Paper', emoji: '📜' },
  { id: 'scissors', label: 'Scissors', emoji: '✂️' },
];

export function RockPaperScissorsGame({ session, me, partner, onUpdate, onWinBeans }: Props) {
  const state = session.state as unknown as RpsState;
  const myChoice = state.choices?.[me.id] ?? null;
  const partnerChoice = state.choices?.[partner.id] ?? null;
  const finished = session.status === 'finished';

  const handlePick = async (choice: RpsChoice) => {
    if (finished || myChoice) return;
    soundManager.playClick();

    const nextChoices = { ...(state.choices ?? {}), [me.id]: choice };
    const pChoice = nextChoices[partner.id];

    if (pChoice) {
      // Both players have locked in! Resolve round immediately
      const roundWinner = resolveRpsRound(me.id, choice, partner.id, pChoice);
      const nextMatchScores = { ...(state.matchScores ?? {}) };
      if (roundWinner !== 'draw') {
        nextMatchScores[roundWinner] = (nextMatchScores[roundWinner] ?? 0) + 1;
      }

      const myWins = nextMatchScores[me.id] ?? 0;
      const partnerWins = nextMatchScores[partner.id] ?? 0;
      const matchOver = myWins >= state.targetWins || partnerWins >= state.targetWins;
      const matchWinnerId = myWins >= state.targetWins ? me.id : partnerWins >= state.targetWins ? partner.id : null;

      const nextScores = { ...session.scores };
      if (matchWinnerId) {
        nextScores[matchWinnerId] = (nextScores[matchWinnerId] ?? 0) + 1;
        soundManager.playGameWin();
        if (matchWinnerId === me.id) onWinBeans(10);
      } else {
        soundManager.playChime();
      }

      const nextState: RpsState = {
        ...state,
        round: matchOver ? state.round : state.round + 1,
        choices: matchOver ? nextChoices : { [me.id]: null, [partner.id]: null },
        roundWinners: [
          ...state.roundWinners,
          { round: state.round, winnerId: roundWinner, choices: { [me.id]: choice, [partner.id]: pChoice } },
        ],
        matchScores: nextMatchScores,
      };

      await onUpdate({
        state: nextState as unknown as Record<string, unknown>,
        status: matchOver ? 'finished' : 'active',
        winnerId: matchWinnerId,
        scores: nextScores,
      });
    } else {
      await onUpdate({
        state: { ...state, choices: nextChoices } as unknown as Record<string, unknown>,
      });
    }
  };

  const handleRematch = async () => {
    soundManager.playClick();
    const fresh = createRpsState(me.id, partner.id);
    await onUpdate({
      state: fresh as unknown as Record<string, unknown>,
      status: 'active',
      winnerId: null,
    });
  };

  const latestRound = state.roundWinners[state.roundWinners.length - 1];

  return (
    <div className="flex flex-col items-center gap-5 max-w-md mx-auto">
      <div className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#180f0b] border border-[#543426] text-xs">
        <span>
          {me.displayName}: <strong className="text-[#f2a65a]">{state.matchScores?.[me.id] ?? 0}</strong>
        </span>
        <span className="font-pixel text-[10px] text-[#d9b99b]">
          First to {state.targetWins} • Round {state.round}
        </span>
        <span>
          {partner.displayName}: <strong className="text-[#ebd7c3]">{state.matchScores?.[partner.id] ?? 0}</strong>
        </span>
      </div>

      {finished ? (
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#3a231a] border border-[#f2a65a] text-sm text-[#ffd875]"
        >
          <Trophy className="w-4 h-4" />
          {session.winnerId === me.id ? 'You won the match! (+10 🫘)' : `${partner.displayName} won the match!`}
        </motion.div>
      ) : (
        <p className="font-pixel text-xs text-[#f2a65a] text-center">
          {myChoice
            ? `Locked in ${CHOICES.find((c) => c.id === myChoice)?.emoji} — waiting for ${partner.displayName}...`
            : partnerChoice
              ? `${partner.displayName} is ready! Make your secret pick:`
              : 'Pick secretly at the same time:'}
        </p>
      )}

      <div className="grid grid-cols-3 gap-3 w-full">
        {CHOICES.map((c) => {
          const picked = myChoice === c.id;
          return (
            <button
              key={c.id}
              type="button"
              disabled={finished || Boolean(myChoice)}
              onClick={() => handlePick(c.id)}
              className={`rounded-2xl p-4 border-2 flex flex-col items-center gap-2 transition ${
                picked
                  ? 'bg-[#c86d3b]/30 border-[#f2a65a] scale-105'
                  : 'bg-[#261712] border-[#543426] hover:border-[#e08e45]'
              } disabled:opacity-75`}
            >
              <span className="text-3xl">{c.emoji}</span>
              <span className="font-pixel text-[11px] text-[#f5e8da]">{c.label}</span>
            </button>
          );
        })}
      </div>

      {/* Latest Round Reveal */}
      {latestRound && (
        <motion.div
          key={latestRound.round}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full rounded-xl bg-[#180f0b] border border-[#543426] p-3 text-center text-xs space-y-1"
        >
          <p className="text-[#d9b99b]">
            Round {latestRound.round}:{' '}
            {CHOICES.find((c) => c.id === latestRound.choices[me.id])?.emoji} vs{' '}
            {CHOICES.find((c) => c.id === latestRound.choices[partner.id])?.emoji}
          </p>
          <p className="font-semibold text-[#f2a65a]">
            {latestRound.winnerId === 'draw'
              ? 'Tie Round!'
              : latestRound.winnerId === me.id
                ? 'You took that round!'
                : `${partner.displayName} took that round!`}
          </p>
        </motion.div>
      )}

      {finished && (
        <button
          type="button"
          onClick={handleRematch}
          className="cafe-btn-primary rounded-lg px-4 py-2 text-xs font-pixel flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          New Match
        </button>
      )}
    </div>
  );
}
