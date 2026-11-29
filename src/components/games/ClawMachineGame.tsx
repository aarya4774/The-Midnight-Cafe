import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, Sparkles, Trophy } from 'lucide-react';
import {
  createClawMachineState,
  evaluateClawGrab,
  isBotPlayer,
  PLUSHIES_CATALOG,
  type ClawMachineState,
} from '../../lib/games/engines';
import { soundManager } from '../../lib/audio/soundManager';
import type { GameSession, UserProfile } from '../../types/cafe';

interface Props {
  session: GameSession;
  me: UserProfile;
  partner: UserProfile;
  onWinPlushie?: (plushieId: string) => Promise<void>;
  onUpdate: (patch: Partial<Pick<GameSession, 'status' | 'currentTurn' | 'state' | 'winnerId' | 'scores'>>) => Promise<void>;
  onWinBeans: (beans: number) => void;
}

export function ClawMachineGame({ session, me, partner, onWinPlushie, onUpdate, onWinBeans }: Props) {
  const raw = session.state as unknown as Partial<ClawMachineState>;
  const state: ClawMachineState = {
    maxAttemptsEach: raw.maxAttemptsEach ?? 3,
    attemptsUsed: raw.attemptsUsed ?? { [me.id]: 0, [partner.id]: 0 },
    wonPlushies: raw.wonPlushies ?? { [me.id]: [], [partner.id]: [] },
    claimedIds: raw.claimedIds ?? [],
    finished: Boolean(raw.finished),
  };

  const [clawX, setClawX] = useState(50);
  const [dropping, setDropping] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const myAttempts = state.attemptsUsed[me.id] ?? 0;
  const isMyTurn =
    session.status === 'active' &&
    session.currentTurn === me.id &&
    !state.finished &&
    myAttempts < state.maxAttemptsEach;

  useEffect(() => {
    if (!isMyTurn || dropping) return;
    let dir = 1;
    const id = window.setInterval(() => {
      setClawX((x) => {
        const nx = x + dir * 2.4;
        if (nx >= 92) dir = -1;
        else if (nx <= 8) dir = 1;
        return Math.max(8, Math.min(92, nx));
      });
    }, 40);
    return () => window.clearInterval(id);
  }, [isMyTurn, dropping]);

  const executeGrab = async (grabberId: string, opponentId: string, dropX: number) => {
    const caught = evaluateClawGrab(dropX, state.claimedIds);
    const nextAttempts = {
      ...state.attemptsUsed,
      [grabberId]: (state.attemptsUsed[grabberId] ?? 0) + 1,
    };
    const nextWon = {
      ...state.wonPlushies,
      [grabberId]: caught ? [...(state.wonPlushies[grabberId] ?? []), caught.id] : [...(state.wonPlushies[grabberId] ?? [])],
    };
    const nextClaimed = caught ? [...state.claimedIds, caught.id] : [...state.claimedIds];

    if (caught) {
      soundManager.playChime();
      setToast(`${grabberId === me.id ? 'You' : partner.displayName} grabbed ${caught.emoji} ${caught.name}!`);
      if (grabberId === me.id && onWinPlushie) {
        await onWinPlushie(caught.id);
      }
    } else {
      setToast(`${grabberId === me.id ? 'Your' : `${partner.displayName}'s`} claw slipped!`);
    }

    const s1 = (nextWon[me.id] ?? []).length;
    const s2 = (nextWon[partner.id] ?? []).length;
    const bothDone =
      nextAttempts[me.id] >= state.maxAttemptsEach && nextAttempts[partner.id] >= state.maxAttemptsEach;

    let winnerId: string | null = null;
    if (bothDone) {
      winnerId = s1 > s2 ? me.id : s2 > s1 ? partner.id : null;
      if (winnerId === me.id) {
        soundManager.playGameWin();
        onWinBeans(15);
      } else {
        onWinBeans(8);
      }
    }

    const nextTurn = nextAttempts[opponentId] < state.maxAttemptsEach ? opponentId : grabberId;

    await onUpdate({
      state: {
        maxAttemptsEach: state.maxAttemptsEach,
        attemptsUsed: nextAttempts,
        wonPlushies: nextWon,
        claimedIds: nextClaimed,
        finished: bothDone,
      } satisfies ClawMachineState as unknown as Record<string, unknown>,
      currentTurn: bothDone ? null : nextTurn,
      status: bothDone ? 'finished' : 'active',
      winnerId,
      scores: { [me.id]: s1, [partner.id]: s2 },
    });
  };

  useEffect(() => {
    if (
      session.status === 'active' &&
      session.currentTurn === partner.id &&
      isBotPlayer(partner.id) &&
      !state.finished
    ) {
      const t = window.setTimeout(() => {
        const available = PLUSHIES_CATALOG.filter((p) => !state.claimedIds.includes(p.id));
        const target = available[0];
        const botX = target ? target.xPct + (Math.random() - 0.5) * 12 : 50;
        void executeGrab(partner.id, me.id, botX);
      }, 900);
      return () => window.clearTimeout(t);
    }
    return undefined;
  });

  const handleDrop = async () => {
    if (!isMyTurn || dropping) return;
    soundManager.playClick();
    setDropping(true);
    await new Promise((r) => setTimeout(r, 480));
    await executeGrab(me.id, partner.id, clawX);
    setDropping(false);
  };

  const handleRematch = async () => {
    const fresh = createClawMachineState(me.id, partner.id);
    await onUpdate({
      state: fresh as unknown as Record<string, unknown>,
      status: 'active',
      winnerId: null,
      currentTurn: me.id,
      scores: { [me.id]: 0, [partner.id]: 0 },
    });
    setToast(null);
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-md">
      <div className="text-center">
        {state.finished ? (
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#3a231a] border border-[#f2a65a] text-xs text-[#ffd875]">
            <Trophy className="w-4 h-4" />
            {session.winnerId === me.id
              ? `Plushie Champion! (+15 🪙)`
              : `${partner.displayName} scooped the most plushies! (+8 🪙)`}
          </div>
        ) : (
          <p className="font-pixel text-xs text-[#f28ca6]">
            {isMyTurn
              ? `Your Drop (${myAttempts + 1}/${state.maxAttemptsEach})`
              : `${partner.displayName} is aiming the claw...`}
          </p>
        )}
      </div>

      {/* Glass Plushie Machine */}
      <div className="w-full h-56 rounded-2xl bg-gradient-to-b from-[#2b1724] to-[#170e15] border-2 border-[#c86d3b] relative overflow-hidden p-3">
        <div className="text-[10px] text-[#e3cbb1] flex justify-between">
          <span>🧸 Cozy Plushie Crane</span>
          <span>Align claw directly above a plushie!</span>
        </div>

        {/* Overhead Crane + Descending Claw */}
        <motion.div
          animate={{ left: `${clawX}%`, height: dropping ? 132 : 42 }}
          transition={{ duration: dropping ? 0.35 : 0.04 }}
          className="absolute top-8 -translate-x-1/2 w-1 bg-[#d6bba2] flex flex-col items-center justify-end"
        >
          <span className="text-xl translate-y-4">🪝</span>
        </motion.div>

        {/* Plushies Shelf */}
        <div className="absolute bottom-3 left-0 right-0 h-14">
          {PLUSHIES_CATALOG.map((plushie) => {
            const won = state.claimedIds.includes(plushie.id);
            return (
              <div
                key={plushie.id}
                style={{ left: `${plushie.xPct}%` }}
                title={plushie.name}
                className={`absolute bottom-1 -translate-x-1/2 text-2xl transition ${
                  won ? 'opacity-15 scale-75' : 'drop-shadow'
                }`}
              >
                {plushie.emoji}
              </div>
            );
          })}
        </div>
      </div>

      {toast && (
        <p className="text-xs text-[#ffd875] flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5" /> {toast}
        </p>
      )}

      {!state.finished && (
        <button
          type="button"
          disabled={!isMyTurn || dropping}
          onClick={() => void handleDrop()}
          className="w-full py-2.5 rounded-xl bg-[#f28ca6] hover:bg-[#f7a4ba] text-[#1a100c] font-bold text-xs disabled:opacity-40 cursor-pointer"
        >
          {dropping ? 'Descending Claw...' : 'DROP CLAW NOW! 🪝'}
        </button>
      )}

      <div className="w-full grid grid-cols-2 gap-2 text-xs">
        {[me, partner].map((player) => {
          const ids = state.wonPlushies[player.id] ?? [];
          return (
            <div key={player.id} className="rounded-xl bg-[#24150f] border border-[#4b2e21] p-2.5">
              <div className="flex justify-between text-[#f5e8da] font-medium mb-1">
                <span>{player.displayName}</span>
                <span className="text-[#ffd875]">{ids.length} won</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {ids.map((pid, idx) => {
                  const def = PLUSHIES_CATALOG.find((p) => p.id === pid);
                  return (
                    <span key={idx} title={def?.name} className="text-base">
                      {def?.emoji ?? '🧸'}
                    </span>
                  );
                })}
                {ids.length === 0 && <span className="text-[#8e745e]">Shelf empty</span>}
              </div>
            </div>
          );
        })}
      </div>

      {state.finished && (
        <button
          type="button"
          onClick={() => void handleRematch()}
          className="px-4 py-2 rounded-xl bg-[#f2a65a] text-[#1a100c] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Play Machine Again
        </button>
      )}
    </div>
  );
}
