import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, Trophy } from 'lucide-react';
import {
  calculateBowlingRollPins,
  createBowlingState,
  isBotPlayer,
  type BowlingState,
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

export function BowlingGame({ session, me, partner, onUpdate, onWinBeans }: Props) {
  const raw = session.state as unknown as Partial<BowlingState>;
  const state: BowlingState = {
    frames: raw.frames ?? { [me.id]: [], [partner.id]: [] },
    standingPins: raw.standingPins ?? Array(10).fill(true),
    currentFrame: raw.currentFrame ?? 0,
    ballInFrame: raw.ballInFrame ?? 1,
    finished: Boolean(raw.finished),
  };

  const [aim, setAim] = useState(0); // -1..1
  const [power, setPower] = useState(72);
  const [rolling, setRolling] = useState(false);
  const [lastRollText, setLastRollText] = useState<string | null>(null);

  const isMyTurn = session.status === 'active' && session.currentTurn === me.id && !state.finished;

  // Sweep power indicator gently when ready to roll
  useEffect(() => {
    if (!isMyTurn || rolling) return;
    let dir = 1;
    const id = window.setInterval(() => {
      setPower((p) => {
        const next = p + dir * 3;
        if (next >= 100) dir = -1;
        else if (next <= 40) dir = 1;
        return Math.max(40, Math.min(100, next));
      });
    }, 55);
    return () => window.clearInterval(id);
  }, [isMyTurn, rolling]);

  const myFrames = state.frames[me.id] ?? [];
  const partnerFrames = state.frames[partner.id] ?? [];
  const myTotal = myFrames.reduce((acc, f) => acc + f.score, 0);
  const partnerTotal = partnerFrames.reduce((acc, f) => acc + f.score, 0);

  const submitRoll = async (rollerId: string, opponentId: string, aimVal: number, powerVal: number) => {
    const { nextStanding, knocked } = calculateBowlingRollPins(state.standingPins, aimVal, powerVal / 100);
    const rollerFrames = [...(state.frames[rollerId] ?? [])];
    const currentIdx = rollerFrames.length;

    let nextBall: 1 | 2 = state.ballInFrame;
    let standingAfter = nextStanding;
    let advanceTurn = false;

    if (state.ballInFrame === 1) {
      if (knocked === 10) {
        // Strike!
        rollerFrames.push({ rolls: [10], score: 15 });
        standingAfter = Array(10).fill(true);
        nextBall = 1;
        advanceTurn = true;
        setLastRollText('STRIKE! All 10 pins down! (+15 pts)');
      } else {
        rollerFrames.push({ rolls: [knocked], score: knocked });
        nextBall = 2;
        setLastRollText(`Knockdown: ${knocked} pins! Throw ball 2 to clear spare.`);
      }
    } else {
      const prevFrame = rollerFrames[currentIdx - 1] ?? { rolls: [0], score: 0 };
      const firstRoll = prevFrame.rolls[0] ?? 0;
      const spare = firstRoll + knocked >= 10;
      rollerFrames[currentIdx - 1] = {
        rolls: [firstRoll, knocked],
        score: spare ? 12 : firstRoll + knocked,
      };
      standingAfter = Array(10).fill(true);
      nextBall = 1;
      advanceTurn = true;
      setLastRollText(spare ? `SPARE! (+12 pts)` : `Frame finished: ${firstRoll + knocked} pins.`);
    }

    const nextFrames = {
      ...state.frames,
      [rollerId]: rollerFrames,
    };

    const nextScores = {
      ...session.scores,
      [rollerId]: rollerFrames.reduce((sum, f) => sum + f.score, 0),
    };

    const rollerDoneCount = rollerFrames.length;
    const oppDoneCount = (nextFrames[opponentId] ?? []).length;
    const maxFrames = 5;
    const bothFinished =
      advanceTurn &&
      rollerDoneCount >= maxFrames &&
      oppDoneCount >= maxFrames;

    let nextFrameIdx = state.currentFrame;
    if (advanceTurn) {
      nextFrameIdx = Math.min(maxFrames - 1, Math.min(rollerDoneCount, oppDoneCount));
    }

    let winnerId: string | null = null;
    if (bothFinished) {
      const s1 = nextScores[me.id] ?? 0;
      const s2 = nextScores[partner.id] ?? 0;
      winnerId = s1 > s2 ? me.id : s2 > s1 ? partner.id : null;
      if (winnerId === me.id) {
        soundManager.playGameWin();
        onWinBeans(18);
      } else {
        soundManager.playChime();
        onWinBeans(8);
      }
    }

    await onUpdate({
      state: {
        frames: nextFrames,
        standingPins: standingAfter,
        currentFrame: nextFrameIdx,
        ballInFrame: nextBall,
        finished: bothFinished,
      } satisfies BowlingState as unknown as Record<string, unknown>,
      currentTurn: bothFinished ? null : advanceTurn ? opponentId : rollerId,
      status: bothFinished ? 'finished' : 'active',
      winnerId,
      scores: nextScores,
    });
  };

  // Solo practice Barista Bot auto-roll
  useEffect(() => {
    if (
      session.status === 'active' &&
      session.currentTurn === partner.id &&
      isBotPlayer(partner.id) &&
      !state.finished
    ) {
      const timer = window.setTimeout(() => {
        const botAim = (Math.random() - 0.5) * 0.7;
        const botPower = 65 + Math.random() * 32;
        void submitRoll(partner.id, me.id, botAim, botPower);
      }, 900);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  });

  const handleRoll = async () => {
    if (!isMyTurn || rolling) return;
    soundManager.playClick();
    setRolling(true);
    await new Promise((r) => setTimeout(r, 420));
    await submitRoll(me.id, partner.id, aim, power);
    setRolling(false);
  };

  const handleRematch = async () => {
    soundManager.playClick();
    const fresh = createBowlingState(me.id, partner.id);
    await onUpdate({
      state: fresh as unknown as Record<string, unknown>,
      status: 'active',
      winnerId: null,
      currentTurn: isBotPlayer(partner.id) ? me.id : partner.id,
      scores: { [me.id]: 0, [partner.id]: 0 },
    });
    setLastRollText(null);
  };

  const pinRows = [
    [6, 7, 8, 9],
    [3, 4, 5],
    [1, 2],
    [0],
  ];

  return (
    <div className="flex flex-col items-center gap-4 w-full max-w-md">
      <div className="text-center">
        {state.finished ? (
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#3a231a] border border-[#f2a65a] text-xs text-[#ffd875]">
            <Trophy className="w-4 h-4" />
            {session.winnerId === me.id
              ? `You bowled a victory! (${myTotal} - ${partnerTotal}) +18 🪙`
              : session.winnerId === partner.id
                ? `${partner.displayName} won! (${partnerTotal} - ${myTotal})`
                : `Tie Game (${myTotal} - ${partnerTotal})! +8 🪙`}
          </div>
        ) : (
          <p className="font-pixel text-xs text-[#f2a65a]">
            {isMyTurn
              ? `Your Turn · Frame ${state.currentFrame + 1}/5 (Ball ${state.ballInFrame})`
              : `${partner.displayName} is lining up...`}
          </p>
        )}
      </div>

      {/* Candlelit Oak Alley */}
      <div className="w-full rounded-2xl bg-gradient-to-b from-[#1a100c] via-[#4a2b1d] to-[#6a3f29] border-2 border-[#754a36] p-4 flex flex-col items-center gap-3 relative overflow-hidden">
        <div className="flex flex-col items-center gap-1.5 py-2">
          {pinRows.map((row, rIdx) => (
            <div key={rIdx} className="flex items-center gap-3">
              {row.map((pinIdx) => {
                const up = state.standingPins[pinIdx];
                return (
                  <motion.div
                    key={pinIdx}
                    animate={{ opacity: up ? 1 : 0.18, scale: up ? 1 : 0.75, rotate: up ? 0 : 42 }}
                    className={`w-5 h-7 rounded-full border flex items-center justify-center text-xs ${
                      up
                        ? 'bg-[#f5e8da] border-[#c86d3b] text-[#1a100c] shadow'
                        : 'bg-[#2a1811] border-[#4b2e21] text-[#6d4b3a]'
                    }`}
                  >
                    🎳
                  </motion.div>
                );
              })}
            </div>
          ))}
        </div>

        {/* Lane Track & Rolling Ball */}
        <div className="w-full h-16 border-t border-b border-[#8d583d]/50 relative flex items-end justify-center">
          <motion.div
            animate={
              rolling
                ? { y: -70, x: aim * 58, scale: 0.72 }
                : { y: 0, x: aim * 72, scale: 1 }
            }
            transition={{ duration: 0.35 }}
            className="w-8 h-8 rounded-full bg-[#191622] border-2 border-[#f2a65a] shadow-lg flex items-center justify-center text-sm"
          >
            ⚫
          </motion.div>
        </div>

        {lastRollText && <p className="text-xs text-[#ffd875] font-medium">{lastRollText}</p>}

        {/* Aim & Power Controls */}
        {!state.finished && (
          <div className="w-full space-y-2 bg-[#160d09]/80 rounded-xl p-3 border border-[#4b2e21]">
            <div>
              <div className="flex justify-between text-[11px] text-[#d6bba2] mb-1">
                <span>Aim Lane Offset</span>
                <span>{aim === 0 ? 'Center Pocket' : aim < 0 ? 'Left' : 'Right'}</span>
              </div>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.05}
                value={aim}
                disabled={!isMyTurn || rolling}
                onChange={(e) => setAim(Number(e.target.value))}
                className="w-full accent-[#f2a65a]"
              />
            </div>
            <div>
              <div className="flex justify-between text-[11px] text-[#d6bba2] mb-1">
                <span>Throw Power Gauge</span>
                <span>{Math.round(power)}%</span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-[#2c1a13] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#7eb088] via-[#f2a65a] to-[#e57c85] transition-all duration-75"
                  style={{ width: `${power}%` }}
                />
              </div>
            </div>
            <button
              type="button"
              disabled={!isMyTurn || rolling}
              onClick={handleRoll}
              className="w-full py-2 rounded-xl bg-[#f2a65a] hover:bg-[#f7b774] text-[#1a100c] font-bold text-xs disabled:opacity-40 cursor-pointer"
            >
              {rolling ? 'Rolling...' : 'Bowl Now! 🎳'}
            </button>
          </div>
        )}
      </div>

      {/* Scorecards */}
      <div className="w-full grid grid-cols-2 gap-2 text-xs">
        {[
          { label: `${me.displayName} (You)`, frames: myFrames, total: myTotal },
          { label: partner.displayName, frames: partnerFrames, total: partnerTotal },
        ].map((card) => (
          <div key={card.label} className="rounded-xl bg-[#24150f] border border-[#4b2e21] p-2.5">
            <div className="flex justify-between font-medium text-[#f5e8da] mb-1.5">
              <span className="truncate">{card.label}</span>
              <span className="text-[#ffd875]">{card.total} pts</span>
            </div>
            <div className="grid grid-cols-5 gap-1">
              {[0, 1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="h-7 rounded bg-[#160d09] border border-[#3d251b] flex items-center justify-center text-[10px] text-[#d6bba2]"
                >
                  {card.frames[idx] ? card.frames[idx].score : '–'}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {state.finished && (
        <button
          type="button"
          onClick={handleRematch}
          className="px-4 py-2 rounded-xl bg-[#f2a65a] text-[#1a100c] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Bowl Again
        </button>
      )}
    </div>
  );
}
