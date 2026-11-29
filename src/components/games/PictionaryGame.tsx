import { useEffect, useRef, useState } from 'react';
import { Eraser, Lightbulb, Palette, RotateCcw, Send, Trophy } from 'lucide-react';
import {
  createPictionaryState,
  isBotPlayer,
  PICTIONARY_PROMPTS,
  type PictionaryState,
  type PictionaryStroke,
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

const COLORS = ['#f5e8da', '#f2a65a', '#e57c85', '#7eb088', '#85b3e8'];

export function PictionaryGame({ session, me, partner, onUpdate, onWinBeans }: Props) {
  const raw = session.state as unknown as Partial<PictionaryState>;
  const state: PictionaryState = {
    round: raw.round ?? 1,
    maxRounds: raw.maxRounds ?? 4,
    drawerId: raw.drawerId ?? me.id,
    word: raw.word ?? 'CAPPUCCINO',
    strokes: raw.strokes ?? [],
    guesses: raw.guesses ?? [],
    revealedLetters: raw.revealedLetters ?? 1,
    finished: Boolean(raw.finished),
  };

  const isDrawer = state.drawerId === me.id;
  const [brushColor, setBrushColor] = useState(COLORS[0]);
  const [brushSize, setBrushSize] = useState(4);
  const [guessInput, setGuessInput] = useState('');
  const [activePoints, setActivePoints] = useState<Array<{ x: number; y: number }>>([]);
  const drawingRef = useRef(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const getRelativePoint = (clientX: number, clientY: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: Math.max(0, Math.min(360, Math.round(((clientX - rect.left) / rect.width) * 360))),
      y: Math.max(0, Math.min(220, Math.round(((clientY - rect.top) / rect.height) * 220))),
    };
  };

  const commitStroke = async (pts: Array<{ x: number; y: number }>) => {
    if (pts.length < 2) return;
    const stroke: PictionaryStroke = { color: brushColor, size: brushSize, points: pts };
    await onUpdate({
      state: {
        ...state,
        strokes: [...state.strokes, stroke],
      } satisfies PictionaryState as unknown as Record<string, unknown>,
    });
  };

  const handleClearCanvas = async () => {
    if (!isDrawer || state.finished) return;
    soundManager.playClick();
    await onUpdate({
      state: { ...state, strokes: [] } satisfies PictionaryState as unknown as Record<string, unknown>,
    });
  };

  const handleRevealHint = async () => {
    if (!isDrawer || state.finished) return;
    soundManager.playClick();
    await onUpdate({
      state: {
        ...state,
        revealedLetters: Math.min(state.word.length - 1, state.revealedLetters + 1),
      } satisfies PictionaryState as unknown as Record<string, unknown>,
    });
  };

  const handleGuessSubmit = async (guesserId: string, rawText: string) => {
    const cleaned = rawText.trim().toUpperCase();
    if (!cleaned || state.finished) return;
    const correct = cleaned === state.word;
    const nextGuesses = [...state.guesses, { by: guesserId, text: cleaned, correct }].slice(-12);

    if (!correct) {
      soundManager.playClick();
      await onUpdate({
        state: { ...state, guesses: nextGuesses } satisfies PictionaryState as unknown as Record<string, unknown>,
      });
      return;
    }

    soundManager.playChime();
    const nextScores = {
      ...session.scores,
      [me.id]: (session.scores[me.id] ?? 0) + 15,
      [partner.id]: (session.scores[partner.id] ?? 0) + 15,
    };

    const done = state.round >= state.maxRounds;
    if (done) {
      soundManager.playGameWin();
      onWinBeans(18);
    }

    const nextRound = done ? state.round : state.round + 1;
    const nextDrawer =
      isBotPlayer(partner.id)
        ? state.drawerId === me.id
          ? partner.id
          : me.id
        : state.drawerId === me.id
          ? partner.id
          : me.id;
    const nextWord = PICTIONARY_PROMPTS[(PICTIONARY_PROMPTS.indexOf(state.word) + 1 + nextRound) % PICTIONARY_PROMPTS.length];

    await onUpdate({
      state: {
        ...state,
        round: nextRound,
        drawerId: nextDrawer,
        word: done ? state.word : nextWord,
        strokes: done ? state.strokes : [],
        guesses: done ? nextGuesses : [],
        revealedLetters: 1,
        finished: done,
      } satisfies PictionaryState as unknown as Record<string, unknown>,
      status: done ? 'finished' : 'active',
      winnerId: done ? me.id : null,
      scores: nextScores,
    });
  };

  // Solo practice bot auto-guesses if user drew >= 2 strokes, or auto-draws if bot is drawer
  useEffect(() => {
    if (session.status !== 'active' || !isBotPlayer(partner.id) || state.finished) return;
    if (isDrawer && state.strokes.length >= 2) {
      const t = window.setTimeout(() => {
        void handleGuessSubmit(partner.id, state.word);
      }, 1500);
      return () => window.clearTimeout(t);
    }
    if (!isDrawer && state.strokes.length === 0) {
      const t = window.setTimeout(() => {
        const doodle: PictionaryStroke[] = [
          {
            color: '#f2a65a',
            size: 4,
            points: [
              { x: 120, y: 150 },
              { x: 150, y: 70 },
              { x: 210, y: 70 },
              { x: 240, y: 150 },
              { x: 120, y: 150 },
            ],
          },
          {
            color: '#f5e8da',
            size: 3,
            points: [
              { x: 155, y: 55 },
              { x: 180, y: 35 },
              { x: 205, y: 55 },
            ],
          },
        ];
        void onUpdate({
          state: { ...state, strokes: doodle } satisfies PictionaryState as unknown as Record<string, unknown>,
        });
      }, 800);
      return () => window.clearTimeout(t);
    }
    return undefined;
  });

  const maskedWord = state.word
    .split('')
    .map((ch, idx) => (idx < state.revealedLetters ? ch : '_'))
    .join(' ');

  const handleRematch = async () => {
    const fresh = createPictionaryState(me.id, partner.id, Math.floor(Math.random() * 100));
    await onUpdate({
      state: fresh as unknown as Record<string, unknown>,
      status: 'active',
      winnerId: null,
      scores: { [me.id]: 0, [partner.id]: 0 },
    });
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-lg">
      <div className="w-full flex items-center justify-between text-xs">
        <span className="text-[#f2a65a] font-pixel">
          Round {state.round}/{state.maxRounds}
        </span>
        {state.finished ? (
          <span className="text-[#ffd875] flex items-center gap-1 font-semibold">
            <Trophy className="w-4 h-4" /> Studio Complete! (+18 🪙)
          </span>
        ) : isDrawer ? (
          <span className="px-3 py-1 rounded-full bg-[#3a231a] border border-[#ffd875] text-[#ffd875] font-semibold">
            Draw: {state.word}
          </span>
        ) : (
          <span className="px-3 py-1 rounded-full bg-[#24150f] border border-[#543426] text-[#f5e8da] tracking-widest font-pixel">
            Hint: {maskedWord}
          </span>
        )}
      </div>

      {/* Synced SVG Sketchpad */}
      <div className="w-full rounded-2xl bg-[#18100d] border-2 border-[#754a36] overflow-hidden touch-none">
        <svg
          ref={svgRef}
          viewBox="0 0 360 220"
          className="w-full h-52 cursor-crosshair select-none"
          onPointerDown={(e) => {
            if (!isDrawer || state.finished) return;
            drawingRef.current = true;
            setActivePoints([getRelativePoint(e.clientX, e.clientY)]);
          }}
          onPointerMove={(e) => {
            if (!drawingRef.current || !isDrawer) return;
            const pt = getRelativePoint(e.clientX, e.clientY);
            setActivePoints((prev) => [...prev, pt]);
          }}
          onPointerUp={() => {
            if (!drawingRef.current) return;
            drawingRef.current = false;
            const pts = [...activePoints];
            setActivePoints([]);
            void commitStroke(pts);
          }}
        >
          {state.strokes.map((st, idx) => (
            <polyline
              key={idx}
              fill="none"
              stroke={st.color}
              strokeWidth={st.size}
              strokeLinecap="round"
              strokeLinejoin="round"
              points={st.points.map((p) => `${p.x},${p.y}`).join(' ')}
            />
          ))}
          {activePoints.length > 1 && (
            <polyline
              fill="none"
              stroke={brushColor}
              strokeWidth={brushSize}
              strokeLinecap="round"
              strokeLinejoin="round"
              points={activePoints.map((p) => `${p.x},${p.y}`).join(' ')}
            />
          )}
        </svg>
      </div>

      {/* Drawer Controls */}
      {isDrawer && !state.finished && (
        <div className="w-full flex flex-wrap items-center justify-between gap-2 bg-[#24150f] border border-[#4b2e21] rounded-xl px-3 py-2">
          <div className="flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5 text-[#f2a65a]" />
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setBrushColor(c)}
                style={{ backgroundColor: c }}
                className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                  brushColor === c ? 'border-white scale-110' : 'border-transparent'
                }`}
              />
            ))}
            <button
              type="button"
              onClick={() => setBrushSize((s) => (s === 4 ? 8 : 4))}
              className="ml-1 px-2 py-0.5 rounded bg-[#382319] text-[10px] text-[#e3cbb1] cursor-pointer"
            >
              {brushSize}px
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleRevealHint()}
              className="px-2 py-1 rounded bg-[#382319] text-[#ffd875] text-[11px] flex items-center gap-1 cursor-pointer"
            >
              <Lightbulb className="w-3 h-3" /> Hint
            </button>
            <button
              type="button"
              onClick={() => void handleClearCanvas()}
              className="px-2 py-1 rounded bg-[#382319] text-[#e3cbb1] text-[11px] flex items-center gap-1 cursor-pointer"
            >
              <Eraser className="w-3 h-3" /> Clear
            </button>
          </div>
        </div>
      )}

      {/* Guesser Input */}
      {!isDrawer && !state.finished && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const val = guessInput;
            setGuessInput('');
            void handleGuessSubmit(me.id, val);
          }}
          className="w-full flex gap-2"
        >
          <input
            value={guessInput}
            onChange={(e) => setGuessInput(e.target.value)}
            placeholder={`Guess what ${partner.displayName} is drawing...`}
            className="flex-1 px-3 py-2 rounded-xl bg-[#180f0b] border border-[#543426] text-xs text-[#f5e8da]"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#f2a65a] text-[#1a100c] font-bold text-xs flex items-center gap-1 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" /> Guess
          </button>
        </form>
      )}

      {state.guesses.length > 0 && (
        <div className="w-full flex flex-wrap gap-1.5 text-[11px]">
          {state.guesses.map((g, i) => (
            <span
              key={i}
              className={`px-2 py-0.5 rounded-full border ${
                g.correct
                  ? 'bg-[#2b4030] border-[#7eb088] text-[#b4e0bc]'
                  : 'bg-[#24150f] border-[#4b2e21] text-[#d6bba2]'
              }`}
            >
              {g.text}
            </span>
          ))}
        </div>
      )}

      {state.finished && (
        <button
          type="button"
          onClick={() => void handleRematch()}
          className="px-4 py-2 rounded-xl bg-[#f2a65a] text-[#1a100c] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Play New Rounds
        </button>
      )}
    </div>
  );
}
