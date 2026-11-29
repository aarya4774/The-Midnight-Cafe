import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Music2, Play, RotateCcw, Trophy } from 'lucide-react';
import {
  createRhythmBattleState,
  isBotPlayer,
  type RhythmBattleState,
  type RhythmPlayerResult,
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

const LANE_KEYS = ['D', 'F', 'J', 'K'];
const LANE_COLORS = ['#f2a65a', '#e57c85', '#7eb088', '#85b3e8'];
const WINDOW_MS = 1600; // travel time top -> hit line

export function RhythmBattleGame({ session, me, partner, onUpdate, onWinBeans }: Props) {
  const raw = session.state as unknown as Partial<RhythmBattleState>;
  const notes = raw.notes ?? [];
  const results = raw.results ?? {};

  const myResult: RhythmPlayerResult = results[me.id] ?? {
    score: 0,
    maxCombo: 0,
    perfects: 0,
    goods: 0,
    misses: 0,
    finished: false,
  };
  const partnerResult: RhythmPlayerResult = results[partner.id] ?? {
    score: 0,
    maxCombo: 0,
    perfects: 0,
    goods: 0,
    misses: 0,
    finished: false,
  };

  const [playing, setPlaying] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [perfects, setPerfects] = useState(0);
  const [goods, setGoods] = useState(0);
  const [judgment, setJudgment] = useState<string | null>(null);
  const hitIdsRef = useRef<Set<number>>(new Set());
  const startTimeRef = useRef<number>(0);

  const totalDurationMs = (notes[notes.length - 1]?.beatMs ?? 12000) + 1200;

  const finalizeRun = useCallback(
    async (finalScore: number, bestCombo: number, perf: number, good: number) => {
      setPlaying(false);
      const misses = Math.max(0, notes.length - perf - good);
      const updatedMe: RhythmPlayerResult = {
        score: finalScore,
        maxCombo: bestCombo,
        perfects: perf,
        goods: good,
        misses,
        finished: true,
      };
      const isBot = isBotPlayer(partner.id);
      const finalPartner: RhythmPlayerResult =
        isBot && !partnerResult.finished
          ? {
              score: Math.round(notes.length * 72 + Math.random() * 260),
              maxCombo: 9,
              perfects: 12,
              goods: 7,
              misses: 5,
              finished: true,
            }
          : partnerResult;

      const nextResults = {
        ...results,
        [me.id]: updatedMe,
        [partner.id]: finalPartner,
      };
      const bothDone = nextResults[me.id].finished && nextResults[partner.id].finished;
      let winnerId: string | null = null;
      if (bothDone) {
        winnerId =
          nextResults[me.id].score > nextResults[partner.id].score
            ? me.id
            : nextResults[partner.id].score > nextResults[me.id].score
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
        state: { notes, results: nextResults } as unknown as Record<string, unknown>,
        status: bothDone ? 'finished' : 'active',
        winnerId,
        currentTurn: null,
        scores: {
          [me.id]: updatedMe.score,
          [partner.id]: finalPartner.score,
        },
      });
    },
    [me.id, notes, onUpdate, onWinBeans, partner.id, partnerResult, results]
  );

  // Game loop for falling beats
  useEffect(() => {
    if (!playing) return;
    let frameId = 0;
    const step = () => {
      const nowElapsed = performance.now() - startTimeRef.current;
      setElapsedMs(nowElapsed);
      if (nowElapsed >= totalDurationMs) {
        void finalizeRun(score, maxCombo, perfects, goods);
        return;
      }
      frameId = requestAnimationFrame(step);
    };
    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [finalizeRun, goods, maxCombo, perfects, playing, score, totalDurationMs]);

  const handleHitLane = useCallback(
    (lane: number) => {
      if (!playing) return;
      const nowElapsed = performance.now() - startTimeRef.current;
      const candidate = notes.find(
        (n) => n.lane === lane && !hitIdsRef.current.has(n.id) && Math.abs(n.beatMs - nowElapsed) <= 210
      );
      if (!candidate) {
        setCombo(0);
        setJudgment('MISS');
        return;
      }
      hitIdsRef.current.add(candidate.id);
      const diff = Math.abs(candidate.beatMs - nowElapsed);
      if (diff <= 95) {
        soundManager.playClick();
        const nextCombo = combo + 1;
        setCombo(nextCombo);
        setMaxCombo((m) => Math.max(m, nextCombo));
        setPerfects((p) => p + 1);
        setScore((s) => s + 100 + nextCombo * 5);
        setJudgment('PERFECT! ✨');
      } else {
        soundManager.playClick();
        const nextCombo = combo + 1;
        setCombo(nextCombo);
        setMaxCombo((m) => Math.max(m, nextCombo));
        setGoods((g) => g + 1);
        setScore((s) => s + 60 + nextCombo * 2);
        setJudgment('GOOD');
      }
    },
    [combo, notes, playing]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!playing) return;
      const idx = LANE_KEYS.indexOf(e.key.toUpperCase());
      if (idx !== -1) {
        e.preventDefault();
        handleHitLane(idx);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleHitLane, playing]);

  const startChart = () => {
    soundManager.playChime();
    hitIdsRef.current.clear();
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setPerfects(0);
    setGoods(0);
    setElapsedMs(0);
    setJudgment(null);
    startTimeRef.current = performance.now();
    setPlaying(true);
  };

  const handleRematch = async () => {
    const fresh = createRhythmBattleState(me.id, partner.id, Math.floor(Math.random() * 9999));
    await onUpdate({
      state: fresh as unknown as Record<string, unknown>,
      status: 'active',
      winnerId: null,
      scores: { [me.id]: 0, [partner.id]: 0 },
    });
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-md">
      {session.status === 'finished' ? (
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#3a231a] border border-[#f2a65a] text-xs text-[#ffd875]">
          <Trophy className="w-4 h-4" />
          {session.winnerId === me.id
            ? `You topped the beat! (${myResult.score} vs ${partnerResult.score}) +20 🪙`
            : session.winnerId === partner.id
              ? `${partner.displayName} won (${partnerResult.score} vs ${myResult.score})`
              : `Tie Beat Battle! +10 🪙`}
        </div>
      ) : (
        <div className="flex items-center gap-4 text-xs">
          <span className="text-[#f2a65a] font-pixel">SCORE: {playing ? score : myResult.score}</span>
          <span className="text-[#ffd875]">COMBO ×{combo}</span>
          {judgment && <span className="text-[#f5e8da] font-bold">{judgment}</span>}
        </div>
      )}

      {/* 4-Lane Rhythm Track */}
      <div className="w-full h-64 rounded-2xl bg-[#120b09] border-2 border-[#754a36] relative overflow-hidden grid grid-cols-4">
        {[0, 1, 2, 3].map((lane) => (
          <div key={lane} className="relative border-r last:border-r-0 border-[#382319]">
            {playing &&
              notes
                .filter((n) => n.lane === lane && !hitIdsRef.current.has(n.id))
                .map((note) => {
                  const timeLeft = note.beatMs - elapsedMs;
                  if (timeLeft > WINDOW_MS || timeLeft < -240) return null;
                  const topPct = ((WINDOW_MS - timeLeft) / WINDOW_MS) * 86;
                  return (
                    <div
                      key={note.id}
                      style={{ top: `${topPct}%`, backgroundColor: LANE_COLORS[lane] }}
                      className="absolute left-2 right-2 h-4 rounded-full shadow-md border border-white/30"
                    />
                  );
                })}

            {/* Hit target zone */}
            <button
              type="button"
              onMouseDown={() => handleHitLane(lane)}
              onTouchStart={(e) => {
                e.preventDefault();
                handleHitLane(lane);
              }}
              style={{ borderColor: LANE_COLORS[lane] }}
              className="absolute bottom-2 left-1.5 right-1.5 h-10 rounded-xl bg-[#271812]/90 border-2 flex flex-col items-center justify-center text-xs font-bold text-[#f5e8da] active:scale-95 cursor-pointer"
            >
              <span>{LANE_KEYS[lane]}</span>
            </button>
          </div>
        ))}
      </div>

      {/* Controls */}
      {!myResult.finished && !playing && (
        <button
          type="button"
          onClick={startChart}
          className="px-5 py-2.5 rounded-xl bg-[#f2a65a] hover:bg-[#f7b774] text-[#1a100c] font-bold text-xs flex items-center gap-2 cursor-pointer"
        >
          <Play className="w-4 h-4" />
          Start Midnight Beat (Keys D · F · J · K or Tap)
        </button>
      )}

      {myResult.finished && session.status !== 'finished' && (
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-[#d6bba2] flex items-center gap-1.5">
          <Music2 className="w-3.5 h-3.5 text-[#f2a65a]" />
          You finished with {myResult.score} pts ({myResult.perfects} Perfect). Waiting for {partner.displayName}...
        </motion.p>
      )}

      <div className="w-full grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-xl bg-[#24150f] border border-[#4b2e21] p-2.5">
          <p className="font-semibold text-[#f5e8da]">{me.displayName}</p>
          <p className="text-[#ffd875]">{myResult.finished ? `${myResult.score} pts · Max ${myResult.maxCombo}x` : 'Ready'}</p>
        </div>
        <div className="rounded-xl bg-[#24150f] border border-[#4b2e21] p-2.5">
          <p className="font-semibold text-[#f5e8da]">{partner.displayName}</p>
          <p className="text-[#ffd875]">{partnerResult.finished ? `${partnerResult.score} pts` : 'Pending...'}</p>
        </div>
      </div>

      {session.status === 'finished' && (
        <button
          type="button"
          onClick={handleRematch}
          className="px-4 py-2 rounded-xl bg-[#f2a65a] text-[#1a100c] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Play Another Chart
        </button>
      )}
    </div>
  );
}
