import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, Trophy } from 'lucide-react';
import {
  createFishingState,
  FISH_CATALOG,
  isBotPlayer,
  rollFishCatch,
  type FishingGameState,
} from '../../lib/games/engines';
import { soundManager } from '../../lib/audio/soundManager';
import type { GameSession, UserProfile } from '../../types/cafe';

interface Props {
  session: GameSession;
  me: UserProfile;
  partner: UserProfile;
  onCatchFish?: (fishId: string) => Promise<void>;
  onUpdate: (patch: Partial<Pick<GameSession, 'status' | 'currentTurn' | 'state' | 'winnerId' | 'scores'>>) => Promise<void>;
  onWinBeans: (beans: number) => void;
}

export function FishingGame({ session, me, partner, onCatchFish, onUpdate, onWinBeans }: Props) {
  const raw = session.state as unknown as Partial<FishingGameState>;
  const state: FishingGameState = {
    maxCastsEach: raw.maxCastsEach ?? 4,
    catches: raw.catches ?? { [me.id]: [], [partner.id]: [] },
    castsDone: raw.castsDone ?? { [me.id]: 0, [partner.id]: 0 },
    finished: Boolean(raw.finished),
  };

  const [castingPhase, setCastingPhase] = useState<'idle' | 'waiting' | 'bite'>('idle');
  const [tension, setTension] = useState(50);
  const [lastCatchMsg, setLastCatchMsg] = useState<string | null>(null);

  const myCasts = state.castsDone[me.id] ?? 0;
  const isMyTurn =
    session.status === 'active' &&
    session.currentTurn === me.id &&
    !state.finished &&
    myCasts < state.maxCastsEach;

  useEffect(() => {
    if (castingPhase !== 'bite') return;
    let dir = 1;
    const id = window.setInterval(() => {
      setTension((t) => {
        const next = t + dir * 6;
        if (next >= 98) dir = -1;
        else if (next <= 8) dir = 1;
        return next;
      });
    }, 45);
    return () => window.clearInterval(id);
  }, [castingPhase]);

  const recordCatch = async (fisherId: string, opponentId: string, precision: number) => {
    const caught = rollFishCatch(precision, Date.now());
    const nextCatches = {
      ...state.catches,
      [fisherId]: [...(state.catches[fisherId] ?? []), caught],
    };
    const nextCastsDone = {
      ...state.castsDone,
      [fisherId]: (state.castsDone[fisherId] ?? 0) + 1,
    };

    const s1 = (nextCatches[me.id] ?? []).reduce((a, c) => a + c.points, 0);
    const s2 = (nextCatches[partner.id] ?? []).reduce((a, c) => a + c.points, 0);
    const bothDone =
      nextCastsDone[me.id] >= state.maxCastsEach && nextCastsDone[partner.id] >= state.maxCastsEach;

    let winnerId: string | null = null;
    if (bothDone) {
      winnerId = s1 > s2 ? me.id : s2 > s1 ? partner.id : null;
      if (winnerId === me.id) {
        soundManager.playGameWin();
        onWinBeans(18);
      } else {
        soundManager.playChime();
        onWinBeans(9);
      }
    }

    if (fisherId === me.id && onCatchFish) {
      await onCatchFish(caught.fishId);
    }

    setLastCatchMsg(
      `${fisherId === me.id ? 'You' : partner.displayName} reeled in ${caught.emoji} ${caught.fishName} (${caught.weightKg}kg · +${caught.points}pts)!`
    );

    const nextFisher =
      nextCastsDone[opponentId] < state.maxCastsEach ? opponentId : fisherId;

    await onUpdate({
      state: {
        maxCastsEach: state.maxCastsEach,
        catches: nextCatches,
        castsDone: nextCastsDone,
        finished: bothDone,
      } satisfies FishingGameState as unknown as Record<string, unknown>,
      currentTurn: bothDone ? null : nextFisher,
      status: bothDone ? 'finished' : 'active',
      winnerId,
      scores: { [me.id]: s1, [partner.id]: s2 },
    });
  };

  // Bot auto-fish when practicing solo
  useEffect(() => {
    if (
      session.status === 'active' &&
      session.currentTurn === partner.id &&
      isBotPlayer(partner.id) &&
      !state.finished
    ) {
      const t = window.setTimeout(() => {
        void recordCatch(partner.id, me.id, 0.35 + Math.random() * 0.58);
      }, 950);
      return () => window.clearTimeout(t);
    }
    return undefined;
  });

  const handleCast = () => {
    if (!isMyTurn || castingPhase !== 'idle') return;
    soundManager.playClick();
    setCastingPhase('waiting');
    const delay = 800 + Math.round(Math.random() * 900);
    window.setTimeout(() => {
      soundManager.playChime();
      setCastingPhase('bite');
    }, delay);
  };

  const handleReel = async () => {
    if (castingPhase !== 'bite') return;
    const sweet = 1 - Math.abs(tension - 62) / 62;
    const precision = Math.max(0.15, Math.min(1, sweet));
    setCastingPhase('idle');
    await recordCatch(me.id, partner.id, precision);
  };

  const handleRematch = async () => {
    soundManager.playClick();
    const fresh = createFishingState(me.id, partner.id);
    await onUpdate({
      state: fresh as unknown as Record<string, unknown>,
      status: 'active',
      winnerId: null,
      currentTurn: me.id,
      scores: { [me.id]: 0, [partner.id]: 0 },
    });
    setLastCatchMsg(null);
  };

  const myCatches = state.catches[me.id] ?? [];
  const partnerCatches = state.catches[partner.id] ?? [];

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-md">
      <div className="text-center">
        {state.finished ? (
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#3a231a] border border-[#f2a65a] text-xs text-[#ffd875]">
            <Trophy className="w-4 h-4" />
            {session.winnerId === me.id
              ? 'Master Moonlight Angler! (+18 🪙)'
              : `${partner.displayName} led the pond catch! (+9 🪙)`}
          </div>
        ) : (
          <p className="font-pixel text-xs text-[#85b3e8]">
            {isMyTurn
              ? `Your Cast (${myCasts + 1}/${state.maxCastsEach})`
              : `${partner.displayName} is watching the ripples...`}
          </p>
        )}
      </div>

      {/* Moonlit Garden Pond */}
      <div className="w-full rounded-2xl bg-gradient-to-b from-[#0d1828] via-[#13263d] to-[#102033] border-2 border-[#466385] p-4 flex flex-col items-center gap-3 relative overflow-hidden">
        <div className="flex items-center justify-between w-full text-xs text-[#b7cde8]">
          <span>🌙 Moonlit Garden Pond</span>
          <span>Rare species at 62% sweet tension!</span>
        </div>

        <motion.div
          animate={
            castingPhase === 'bite'
              ? { y: [0, -8, 4, -6, 0] }
              : castingPhase === 'waiting'
                ? { y: [0, -3, 0] }
                : {}
          }
          transition={{ repeat: Infinity, duration: castingPhase === 'bite' ? 0.35 : 1.5 }}
          className="w-20 h-20 rounded-full bg-[#193554] border-2 border-[#6e9cc9]/50 flex items-center justify-center text-3xl shadow-inner my-2"
        >
          {castingPhase === 'bite' ? '🐟💦' : castingPhase === 'waiting' ? '🎣' : '🪷'}
        </motion.div>

        {lastCatchMsg && <p className="text-xs text-[#ffd875] text-center">{lastCatchMsg}</p>}

        {!state.finished && (
          <div className="w-full space-y-2">
            {castingPhase === 'bite' && (
              <div>
                <div className="flex justify-between text-[11px] text-[#dbe8f7] mb-1">
                  <span>Reel Tension (Aim for 62%)</span>
                  <span>{Math.round(tension)}%</span>
                </div>
                <div className="w-full h-3 rounded-full bg-[#0a131f] overflow-hidden relative border border-[#3e5b7d]">
                  <div className="absolute left-[48%] w-[28%] h-full bg-[#7eb088]/40" />
                  <div className="h-full bg-[#f2a65a] transition-all duration-75" style={{ width: `${tension}%` }} />
                </div>
              </div>
            )}

            {castingPhase === 'idle' && (
              <button
                type="button"
                disabled={!isMyTurn}
                onClick={handleCast}
                className="w-full py-2.5 rounded-xl bg-[#7eb088] hover:bg-[#95c99f] text-[#0c1810] font-bold text-xs disabled:opacity-40 cursor-pointer"
              >
                Cast Line Into Pond 🎣
              </button>
            )}
            {castingPhase === 'waiting' && (
              <div className="w-full py-2.5 rounded-xl bg-[#1a2f4a] text-[#b7cde8] text-center text-xs">
                Waiting for a midnight nibble...
              </div>
            )}
            {castingPhase === 'bite' && (
              <button
                type="button"
                onClick={() => void handleReel()}
                className="w-full py-2.5 rounded-xl bg-[#ffd875] text-[#1a100c] font-bold text-xs animate-pulse cursor-pointer"
              >
                REEL IN NOW! ✨
              </button>
            )}
          </div>
        )}
      </div>

      {/* Catches Summary */}
      <div className="w-full grid grid-cols-2 gap-2 text-xs">
        {[
          { label: me.displayName, list: myCatches, pts: session.scores[me.id] ?? 0 },
          { label: partner.displayName, list: partnerCatches, pts: session.scores[partner.id] ?? 0 },
        ].map((box) => (
          <div key={box.label} className="rounded-xl bg-[#24150f] border border-[#4b2e21] p-2.5">
            <div className="flex justify-between font-medium text-[#f5e8da] mb-1">
              <span>{box.label}</span>
              <span className="text-[#ffd875]">{box.pts} pts</span>
            </div>
            <div className="flex flex-wrap gap-1 min-h-6">
              {box.list.map((c, idx) => (
                <span key={idx} title={`${c.fishName} (${c.weightKg}kg)`} className="text-base">
                  {c.emoji}
                </span>
              ))}
              {box.list.length === 0 && <span className="text-[#8e745e]">No catches yet</span>}
            </div>
          </div>
        ))}
      </div>

      <p className="text-[10px] text-[#9b826c] text-center">
        Pond species ({FISH_CATALOG.length}): {FISH_CATALOG.map((f) => `${f.emoji} ${f.name}`).join(' · ')}
      </p>

      {state.finished && (
        <button
          type="button"
          onClick={handleRematch}
          className="px-4 py-2 rounded-xl bg-[#f2a65a] text-[#1a100c] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Fish Again
        </button>
      )}
    </div>
  );
}
