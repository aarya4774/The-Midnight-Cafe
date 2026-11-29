import { useEffect, useState } from 'react';
import { Anchor, Crosshair, RotateCcw, Shuffle, Trophy } from 'lucide-react';
import {
  autoPlaceBattleshipFleet,
  createBattleshipState,
  isBotPlayer,
  type BattleshipState,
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

export function BattleshipGame({ session, me, partner, onUpdate, onWinBeans }: Props) {
  const raw = session.state as unknown as Partial<BattleshipState>;
  const state: BattleshipState = {
    gridSize: 6,
    phase: raw.phase ?? 'setup',
    ships: raw.ships ?? { [me.id]: [], [partner.id]: [] },
    ready: raw.ready ?? { [me.id]: false, [partner.id]: false },
    shotsBy: raw.shotsBy ?? { [me.id]: [], [partner.id]: [] },
    hitsOn: raw.hitsOn ?? { [me.id]: [], [partner.id]: [] },
  };

  const [draftShips, setDraftShips] = useState<number[]>(() =>
    (state.ships[me.id]?.length ?? 0) === 7 ? state.ships[me.id] : autoPlaceBattleshipFleet(Date.now())
  );

  const iAmReady = Boolean(state.ready[me.id]);
  const myShots = state.shotsBy[me.id] ?? [];
  const enemyShotsOnMe = state.shotsBy[partner.id] ?? [];
  const enemyShips = state.ships[partner.id] ?? [];
  const myShips = state.ships[me.id] ?? [];
  const isMyTurn = session.status === 'active' && state.phase === 'battle' && session.currentTurn === me.id;

  const toggleDraftCell = (idx: number) => {
    if (iAmReady || state.phase !== 'setup') return;
    soundManager.playClick();
    setDraftShips((prev) => {
      if (prev.includes(idx)) return prev.filter((c) => c !== idx);
      if (prev.length >= 7) return prev;
      return [...prev, idx];
    });
  };

  const lockInFleet = async () => {
    if (draftShips.length !== 7) return;
    soundManager.playChime();
    const isBot = isBotPlayer(partner.id);
    const partnerFleet =
      (state.ships[partner.id]?.length ?? 0) === 7
        ? state.ships[partner.id]
        : autoPlaceBattleshipFleet(Date.now() + 99);
    const nextReady = {
      ...state.ready,
      [me.id]: true,
      ...(isBot ? { [partner.id]: true } : {}),
    };
    const nextShips = {
      ...state.ships,
      [me.id]: draftShips,
      ...(isBot ? { [partner.id]: partnerFleet } : {}),
    };
    const bothReady = Boolean(nextReady[me.id] && nextReady[partner.id]);

    await onUpdate({
      state: {
        ...state,
        ships: nextShips,
        ready: nextReady,
        phase: bothReady ? 'battle' : 'setup',
      } satisfies BattleshipState as unknown as Record<string, unknown>,
      currentTurn: bothReady ? me.id : session.currentTurn,
    });
  };

  const fireShot = async (shooterId: string, targetId: string, cellIdx: number) => {
    const shooterShots = state.shotsBy[shooterId] ?? [];
    if (shooterShots.includes(cellIdx)) return;

    const targetFleet = state.ships[targetId] ?? [];
    const hit = targetFleet.includes(cellIdx);
    if (hit) soundManager.playChime();
    else soundManager.playClick();

    const nextShotsBy = {
      ...state.shotsBy,
      [shooterId]: [...shooterShots, cellIdx],
    };
    const nextHitsOn = {
      ...state.hitsOn,
      [targetId]: hit ? [...(state.hitsOn[targetId] ?? []), cellIdx] : [...(state.hitsOn[targetId] ?? [])],
    };

    const sunkAll = targetFleet.length > 0 && targetFleet.every((c) => nextHitsOn[targetId].includes(c));
    let winnerId: string | null = null;
    if (sunkAll) {
      winnerId = shooterId;
      if (shooterId === me.id) {
        soundManager.playGameWin();
        onWinBeans(20);
      } else {
        onWinBeans(8);
      }
    }

    await onUpdate({
      state: {
        ...state,
        phase: sunkAll ? 'finished' : 'battle',
        shotsBy: nextShotsBy,
        hitsOn: nextHitsOn,
      } satisfies BattleshipState as unknown as Record<string, unknown>,
      currentTurn: sunkAll ? null : hit ? shooterId : targetId,
      status: sunkAll ? 'finished' : 'active',
      winnerId,
      scores: {
        [me.id]: (nextHitsOn[partner.id] ?? []).length,
        [partner.id]: (nextHitsOn[me.id] ?? []).length,
      },
    });
  };

  // Bot fires back when it's bot's turn
  useEffect(() => {
    if (
      session.status === 'active' &&
      state.phase === 'battle' &&
      session.currentTurn === partner.id &&
      isBotPlayer(partner.id)
    ) {
      const t = window.setTimeout(() => {
        const tried = new Set(state.shotsBy[partner.id] ?? []);
        const available = Array.from({ length: 36 }, (_, i) => i).filter((i) => !tried.has(i));
        if (available.length === 0) return;
        const pick = available[Math.floor(Math.random() * available.length)];
        void fireShot(partner.id, me.id, pick);
      }, 650);
      return () => window.clearTimeout(t);
    }
    return undefined;
  });

  const handleRematch = async () => {
    const fresh = createBattleshipState(me.id, partner.id);
    setDraftShips(autoPlaceBattleshipFleet(Date.now()));
    await onUpdate({
      state: fresh as unknown as Record<string, unknown>,
      status: 'active',
      winnerId: null,
      currentTurn: me.id,
      scores: { [me.id]: 0, [partner.id]: 0 },
    });
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-xl">
      {state.phase === 'finished' ? (
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#3a231a] border border-[#f2a65a] text-xs text-[#ffd875]">
          <Trophy className="w-4 h-4" />
          {session.winnerId === me.id
            ? `Fleet Commander Victory! (+20 🪙)`
            : `${partner.displayName} sank your starlight fleet! (+8 🪙)`}
        </div>
      ) : state.phase === 'setup' ? (
        <p className="font-pixel text-xs text-[#85b3e8]">
          {iAmReady ? `Fleet Locked · Waiting for ${partner.displayName}...` : `Deploy 7 Hull Tiles (${draftShips.length}/7)`}
        </p>
      ) : (
        <p className="font-pixel text-xs text-[#f2a65a]">
          {isMyTurn ? 'Your Salvo · Fire on Enemy Sea' : `${partner.displayName} is aiming cannon...`}
        </p>
      )}

      {state.phase === 'setup' ? (
        <div className="flex flex-col items-center gap-3 bg-[#101c2d] border-2 border-[#466385] rounded-2xl p-4">
          <div className="grid grid-cols-6 gap-1.5">
            {Array.from({ length: 36 }, (_, idx) => {
              const hasShip = draftShips.includes(idx);
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={iAmReady}
                  onClick={() => toggleDraftCell(idx)}
                  className={`w-9 h-9 rounded-lg border text-sm flex items-center justify-center transition cursor-pointer ${
                    hasShip
                      ? 'bg-[#c86d3b] border-[#ffd875] text-[#1a100c]'
                      : 'bg-[#172840] border-[#324f73] hover:border-[#85b3e8]'
                  }`}
                >
                  {hasShip ? '🚢' : ''}
                </button>
              );
            })}
          </div>
          {!iAmReady && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDraftShips(autoPlaceBattleshipFleet(Math.floor(Math.random() * 10000)))}
                className="px-3 py-1.5 rounded-lg bg-[#243957] text-[#dbe8f7] text-xs flex items-center gap-1 cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" /> Shuffle Fleet
              </button>
              <button
                type="button"
                disabled={draftShips.length !== 7}
                onClick={() => void lockInFleet()}
                className="px-4 py-1.5 rounded-lg bg-[#f2a65a] text-[#1a100c] font-bold text-xs flex items-center gap-1 disabled:opacity-40 cursor-pointer"
              >
                <Anchor className="w-3.5 h-3.5" /> Launch Fleet
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
          {/* Radar: Target Partner Sea */}
          <div className="bg-[#101c2d] border-2 border-[#466385] rounded-2xl p-3 flex flex-col items-center">
            <p className="text-xs font-semibold text-[#ffd875] mb-2 flex items-center gap-1">
              <Crosshair className="w-3.5 h-3.5" /> {partner.displayName}&apos;s Waters
            </p>
            <div className="grid grid-cols-6 gap-1">
              {Array.from({ length: 36 }, (_, idx) => {
                const shot = myShots.includes(idx);
                const hit = shot && enemyShips.includes(idx);
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={!isMyTurn || shot}
                    onClick={() => void fireShot(me.id, partner.id, idx)}
                    className={`w-8 h-8 rounded border text-xs flex items-center justify-center transition cursor-pointer ${
                      hit
                        ? 'bg-[#b8434a] border-[#ffd875]'
                        : shot
                          ? 'bg-[#1a2e47] border-[#2d486b] opacity-60'
                          : 'bg-[#172840] border-[#385780] hover:border-[#f2a65a]'
                    }`}
                  >
                    {hit ? '💥' : shot ? '•' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Home Sea */}
          <div className="bg-[#18100d] border-2 border-[#5c3929] rounded-2xl p-3 flex flex-col items-center">
            <p className="text-xs font-semibold text-[#d6bba2] mb-2">Your Fleet ({7 - (state.hitsOn[me.id]?.length ?? 0)}/7 left)</p>
            <div className="grid grid-cols-6 gap-1">
              {Array.from({ length: 36 }, (_, idx) => {
                const hasShip = myShips.includes(idx);
                const shot = enemyShotsOnMe.includes(idx);
                return (
                  <div
                    key={idx}
                    className={`w-8 h-8 rounded border text-xs flex items-center justify-center ${
                      hasShip && shot
                        ? 'bg-[#b8434a] border-[#ffd875]'
                        : hasShip
                          ? 'bg-[#c86d3b]/70 border-[#f2a65a]'
                          : shot
                            ? 'bg-[#1a2433] border-[#334257]'
                            : 'bg-[#1e1410] border-[#422a1e]'
                    }`}
                  >
                    {hasShip && shot ? '💥' : hasShip ? '🚢' : shot ? '🌊' : ''}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {state.phase === 'finished' && (
        <button
          type="button"
          onClick={() => void handleRematch()}
          className="px-4 py-2 rounded-xl bg-[#f2a65a] text-[#1a100c] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Battle Again
        </button>
      )}
    </div>
  );
}
