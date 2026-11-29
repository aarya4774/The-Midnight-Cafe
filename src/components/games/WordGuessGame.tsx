import { useState } from 'react';
import { RotateCcw, Sparkles, Lock } from 'lucide-react';
import {
  applyWordLetterGuess,
  createWordGuessState,
  type WordGuessState,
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

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export function WordGuessGame({ session, me, partner, onUpdate, onWinBeans }: Props) {
  const state = session.state as unknown as WordGuessState;
  const [customOpen, setCustomOpen] = useState(false);
  const [secretInput, setSecretInput] = useState('');
  const [hintInput, setHintInput] = useState('');

  const isSetter = state.setterId === me.id;
  const finished = state.outcome !== 'playing';

  const handleGuess = async (letter: string) => {
    if (finished || isSetter || state.guessedLetters.includes(letter)) return;
    soundManager.playClick();
    const next = applyWordLetterGuess(state, letter, me.id);
    const nextScores = { ...session.scores };
    let status = session.status;

    if (next.outcome === 'won') {
      status = 'finished';
      nextScores[me.id] = (nextScores[me.id] ?? 0) + 1;
      nextScores[partner.id] = (nextScores[partner.id] ?? 0) + 1;
      soundManager.playGameWin();
      onWinBeans(15);
    } else if (next.outcome === 'lost') {
      status = 'finished';
    }

    await onUpdate({
      state: next as unknown as Record<string, unknown>,
      status,
      winnerId: next.outcome === 'won' ? me.id : null,
      scores: nextScores,
    });
  };

  const handleRandomRestart = async () => {
    soundManager.playClick();
    const fresh = createWordGuessState(Math.floor(Math.random() * 100));
    await onUpdate({
      state: fresh as unknown as Record<string, unknown>,
      status: 'active',
      winnerId: null,
    });
  };

  const handleSetCustomWord = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = secretInput.toUpperCase().replace(/[^A-Z]/g, '');
    if (cleaned.length < 3) return;
    soundManager.playChime();
    const fresh = createWordGuessState(0, {
      word: cleaned,
      hint: hintInput.trim() || `A secret word from ${me.displayName}`,
      setterId: me.id,
    });
    await onUpdate({
      state: fresh as unknown as Record<string, unknown>,
      status: 'active',
      winnerId: null,
    });
    setSecretInput('');
    setHintInput('');
    setCustomOpen(false);
  };

  return (
    <div className="flex flex-col items-center gap-4 max-w-lg mx-auto">
      <div className="text-center space-y-1">
        <p className="text-xs text-[#d9b99b]">
          Hint: <span className="text-[#f2a65a] font-semibold">{state.hint}</span>
        </p>
        <p className="font-pixel text-[10px] text-[#ebd7c3]">
          Mistakes: {state.wrongLetters.length} / {state.maxMistakes}
        </p>
      </div>

      {/* Letter Slots */}
      <div className="flex flex-wrap justify-center gap-1.5 py-2">
        {state.secretWord.split('').map((ch, idx) => {
          const revealed = state.guessedLetters.includes(ch) || state.outcome !== 'playing' || isSetter;
          return (
            <div
              key={idx}
              className={`w-9 h-11 rounded-lg border-2 flex items-center justify-center font-pixel text-base ${
                revealed
                  ? state.outcome === 'lost' && !state.guessedLetters.includes(ch)
                    ? 'bg-[#5e2328]/60 border-[#e57c85] text-[#ffd7db]'
                    : 'bg-[#3a231a] border-[#f2a65a] text-[#f5e8da]'
                  : 'bg-[#180f0b] border-[#543426] text-transparent'
              }`}
            >
              {revealed ? ch : '_'}
            </div>
          );
        })}
      </div>

      {isSetter && !finished && (
        <div className="rounded-xl bg-[#180f0b] border border-[#f2a65a]/50 px-4 py-2 text-xs text-[#f2a65a] flex items-center gap-2">
          <Lock className="w-3.5 h-3.5" />
          You set this secret word! Watch {partner.displayName} try to solve it.
        </div>
      )}

      {finished && (
        <div className="rounded-xl bg-[#3a231a] border border-[#f2a65a] px-4 py-2 text-sm text-[#ffd875] flex items-center gap-2">
          <Sparkles className="w-4 h-4" />
          {state.outcome === 'won'
            ? `Solved "${state.secretWord}"! (+15 🫘)`
            : `Out of guesses! The word was "${state.secretWord}".`}
        </div>
      )}

      {/* Alphabet Keyboard */}
      <div className="grid grid-cols-7 sm:grid-cols-9 gap-1.5 w-full">
        {ALPHABET.map((letter) => {
          const used = state.guessedLetters.includes(letter);
          const hit = used && state.secretWord.includes(letter);
          return (
            <button
              key={letter}
              type="button"
              disabled={used || finished || isSetter}
              onClick={() => handleGuess(letter)}
              className={`py-2 rounded-lg font-pixel text-xs border transition ${
                used
                  ? hit
                    ? 'bg-[#35664c] border-[#7eb088] text-[#f5e8da]'
                    : 'bg-[#180f0b] border-[#3d241b] text-[#7d685c] opacity-55'
                  : 'bg-[#261712] border-[#543426] hover:border-[#f2a65a] text-[#f5e8da]'
              }`}
            >
              {letter}
            </button>
          );
        })}
      </div>

      {/* Controls: New Co-op Word or Set Secret Word for Partner */}
      <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
        <button
          type="button"
          onClick={handleRandomRestart}
          className="cafe-btn rounded-lg px-3 py-1.5 text-xs font-pixel flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          New Co-op Word
        </button>
        <button
          type="button"
          onClick={() => setCustomOpen((v) => !v)}
          className="cafe-btn-primary rounded-lg px-3 py-1.5 text-xs font-pixel"
        >
          Set Word for {partner.displayName}
        </button>
      </div>

      {customOpen && (
        <form onSubmit={handleSetCustomWord} className="w-full rounded-xl bg-[#180f0b] border border-[#754a36] p-3 space-y-2">
          <input
            type="text"
            required
            value={secretInput}
            onChange={(e) => setSecretInput(e.target.value)}
            placeholder="Secret word (letters A-Z only, min 3)"
            className="w-full rounded-lg bg-[#120b08] border border-[#543426] px-3 py-1.5 text-xs text-[#f5e8da]"
          />
          <input
            type="text"
            value={hintInput}
            onChange={(e) => setHintInput(e.target.value)}
            placeholder="Cozy hint for your partner"
            className="w-full rounded-lg bg-[#120b08] border border-[#543426] px-3 py-1.5 text-xs text-[#f5e8da]"
          />
          <button type="submit" className="w-full cafe-btn-primary rounded-lg py-1.5 text-xs font-pixel">
            Start Secret Word Round
          </button>
        </form>
      )}
    </div>
  );
}
