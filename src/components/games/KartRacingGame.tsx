import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Trophy, Zap } from 'lucide-react';
import { createKartRacingState, isBotPlayer, type KartRacingState, type KartResult } from '../../lib/games/engines';
import { soundManager } from '../../lib/audio/soundManager';
import type { GameSession, UserProfile } from '../../types/cafe';

interface Props {
  session: GameSession;
  me: UserProfile;
  partner: UserProfile;
  onUpdate: (patch: Partial<Pick<GameSession, 'status' | 'currentTurn' | 'state' | 'winnerId' | 'scores'>>) => Promise<void>;
  onWinBeans: (beans: number) => void;
}

interface TrackItem {
  id: number;
  lane: 0 | 1 | 2;
  yPct: number;
  kind: 'boost' | 'cone';
}

export function KartRacingGame({ session, me, partner, onUpdate, onWinBeans }: Props) {
  const raw = session.state as unknown as Partial<KartRacingState>;
  const results = raw.results ?? {};
  const myRes: KartResult = results[me.id] ?? { finishMs: 0, boostsHit: 0, finished: false };
  const partnerRes: KartResult = results[partner.id] ?? { finishMs: 0, boostsHit: 0, finished: false };

  const [racing, setRacing] = useState(false);
  const [lane, setLane] = useState<0 | 1 | 2>(1);
  const [distancePct, setDistancePct] = useState(0); // 0..300 for 3 laps
  const [items, setItems] = useState<TrackItem[]>([]);
  const [boostsHit, setBoostsHit] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);

  const laneRef = useRef<0 | 1 | 2>(1);
  laneRef.current = lane;
  const speedRef = useRef(0.7);
  const startRef = useRef(0);
  const boostsRef = useRef(0);

  const finishRace = useCallback(
    async (totalMs: number, boosts: number) => {
      setRacing(false);
      const isBot = isBotPlayer(partner.id);
      const nextMe: KartResult = { finishMs: Math.round(totalMs), boostsHit: boosts, finished: true };
      const nextPartner: KartResult =
        isBot && !partnerRes.finished
          ? { finishMs: 12200 + Math.round(Math.random() * 2600), boostsHit: 4, finished: true }
          : partnerRes;

      const nextResults = {
        ...results,
        [me.id]: nextMe,
        [partner.id]: nextPartner,
      };
      const bothDone = nextResults[me.id].finished && nextResults[partner.id].finished;
      let winnerId: string | null = null;
      if (bothDone) {
        winnerId =
          nextResults[me.id].finishMs < nextResults[partner.id].finishMs
            ? me.id
            : nextResults[partner.id].finishMs < nextResults[me.id].finishMs
              ? partner.id
              : null;
        if (winnerId === me.id) {
          soundManager.playGameWin();
          onWinBeans(20);
        } else {
          soundManager.playChime();
          onWinBeans(10);
        }
      }

      await onUpdate({
        state: { laps: 3, results: nextResults } satisfies KartRacingState as unknown as Record<string, unknown>,
        status: bothDone ? 'finished' : 'active',
        winnerId,
        currentTurn: null,
        scores: {
          [me.id]: nextMe.finished ? Math.max(0, 30000 - nextMe.finishMs) : 0,
          [partner.id]: nextPartner.finished ? Math.max(0, 30000 - nextPartner.finishMs) : 0,
        },
      });
    },
    [me.id, onUpdate, onWinBeans, partner.id, partnerRes, results]
  );

  useEffect(() => {
    if (!racing) return;
    let nextId = 1;
    let dist = 0;
    let currentItems: TrackItem[] = [];
    const timer = window.setInterval(() => {
      const nowMs = performance.now() - startRef.current;
      setElapsedMs(nowMs);

      if (Math.random() < 0.16) {
        currentItems.push({
          id: nextId++,
          lane: Math.floor(Math.random() * 3) as 0 | 1 | 2,
          yPct: -8,
          kind: Math.random() < 0.55 ? 'boost' : 'cone',
        });
      }

      const nextList: TrackItem[] = [];
      for (const item of currentItems) {
        const ny = item.yPct + speedRef.current * 4.2;
        if (ny >= 74 && ny <= 88 && item.lane === laneRef.current) {
          if (item.kind === 'boost') {
            soundManager.playChime();
            speedRef.current = Math.min(1.55, speedRef.current + 0.35);
            boostsRef.current += 1;
            setBoostsHit(boostsRef.current);
          } else {
            speedRef.current = Math.max(0.42, speedRef.current - 0.25);
          }
          continue;
        }
        if (ny <= 105) nextList.push({ ...item, yPct: ny });
      }
      currentItems = nextList;
      setItems(nextList);

      speedRef.current = speedRef.current + (0.85 - speedRef.current) * 0.04;
      dist += speedRef.current * 1.45;
      setDistancePct(Math.min(300, dist));

      if (dist >= 300) {
        window.clearInterval(timer);
        void finishRace(nowMs, boostsRef.current);
      }
    }, 50);

    return () => window.clearInterval(timer);
  }, [finishRace, racing]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!racing) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        setLane((l) => Math.max(0, l - 1) as 0 | 1 | 2);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        setLane((l) => Math.min(2, l + 1) as 0 | 1 | 2);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [racing]);

  const startRace = () => {
    soundManager.playClick();
    speedRef.current = 0.85;
    boostsRef.current = 0;
    setBoostsHit(0);
    setDistancePct(0);
    setItems([]);
    startRef.current = performance.now();
    setRacing(true);
  };

  const handleRematch = async () => {
    const fresh = createKartRacingState(me.id, partner.id);
    await onUpdate({
      state: fresh as unknown as Record<string, unknown>,
      status: 'active',
      winnerId: null,
      scores: { [me.id]: 0, [partner.id]: 0 },
    });
  };

  const lap = Math.min(3, Math.floor(distancePct / 100) + 1);

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-md">
      {session.status === 'finished' ? (
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#3a231a] border border-[#f2a65a] text-xs text-[#ffd875]">
          <Trophy className="w-4 h-4" />
          {session.winnerId === me.id
            ? `Checkered Flag Victory! (${(myRes.finishMs / 1000).toFixed(2)}s) +20 🪙`
            : `${partner.displayName} crossed fastest! (${(partnerRes.finishMs / 1000).toFixed(2)}s)`}
        </div>
      ) : (
        <div className="flex items-center gap-4 text-xs text-[#f5e8da]">
          <span>Lap {lap}/3</span>
          <span className="text-[#ffd875]">{(elapsedMs / 1000).toFixed(1)}s</span>
          <span className="text-[#7eb088] flex items-center gap-1">
            <Zap className="w-3.5 h-3.5" /> {boostsHit}
          </span>
        </div>
      )}

      {/* 3-Lane Rooftop Track */}
      <div className="w-full h-64 rounded-2xl bg-[#181622] border-2 border-[#754a36] relative overflow-hidden grid grid-cols-3">
        {[0, 1, 2].map((col) => (
          <button
            key={col}
            type="button"
            onClick={() => racing && setLane(col as 0 | 1 | 2)}
            className="relative border-r last:border-r-0 border-dashed border-[#4b3e5c]/50 cursor-pointer"
          >
            {items
              .filter((it) => it.lane === col)
              .map((it) => (
                <div
                  key={it.id}
                  style={{ top: `${it.yPct}%` }}
                  className="absolute left-1/2 -translate-x-1/2 text-xl"
                >
                  {it.kind === 'boost' ? '⚡' : '🚧'}
                </div>
              ))}
            {lane === col && (
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 text-2xl drop-shadow">🏎️</div>
            )}
          </button>
        ))}
      </div>

      {/* Lap Progress */}
      <div className="w-full h-2.5 rounded-full bg-[#24150f] border border-[#4b2e21] overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-[#f2a65a] to-[#ffd875]"
          style={{ width: `${Math.min(100, distancePct / 3)}%` }}
        />
      </div>

      {!myRes.finished && !racing && (
        <button
          type="button"
          onClick={startRace}
          className="px-5 py-2.5 rounded-xl bg-[#f2a65a] text-[#1a100c] font-bold text-xs flex items-center gap-2 cursor-pointer"
        >
          <Play className="w-4 h-4" /> Start 3-Lap Rooftop Sprint (←/→ or Tap Lane)
        </button>
      )}

      <div className="w-full grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-xl bg-[#24150f] border border-[#4b2e21] p-2.5">
          <p className="font-semibold text-[#f5e8da]">{me.displayName}</p>
          <p className="text-[#ffd875]">{myRes.finished ? `${(myRes.finishMs / 1000).toFixed(2)}s` : 'At Start Line'}</p>
        </div>
        <div className="rounded-xl bg-[#24150f] border border-[#4b2e21] p-2.5">
          <p className="font-semibold text-[#f5e8da]">{partner.displayName}</p>
          <p className="text-[#ffd875]">{partnerRes.finished ? `${(partnerRes.finishMs / 1000).toFixed(2)}s` : 'Pending...'}</p>
        </div>
      </div>

      {session.status === 'finished' && (
        <button
          type="button"
          onClick={handleRematch}
          className="px-4 py-2 rounded-xl bg-[#f2a65a] text-[#1a100c] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Race Again
        </button>
      )}
    </div>
  );
}
