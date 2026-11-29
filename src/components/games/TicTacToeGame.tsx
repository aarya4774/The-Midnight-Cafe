import { motion } from 'framer-motion';
import { RotateCcw, Trophy } from 'lucide-react';
import {
  createTicTacToeState,
  evaluateTicTacToe,
  type TicTacToeState,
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

export function TicTacToeGame({ session, me, partner, onUpdate, onWinBeans }: Props) {
  const state = session.state as unknown as TicTacToeState;
  const mySymbol = state.symbols?.[me.id] ?? 'X';
  const isMyTurn = session.status === 'active' && session.currentTurn === me.id;
  const finished = session.status === 'finished';

  const handleCellClick = async (idx: number) => {
    if (!isMyTurn || state.board[idx] !== null) return;
    soundManager.playClick();

    const nextBoard = [...state.board];
    nextBoard[idx] = mySymbol;
    const evalRes = evaluateTicTacToe(nextBoard);
    const nextState: TicTacToeState = {
      ...state,
      board: nextBoard,
      winLine: evalRes.winLine,
      isDraw: evalRes.isDraw,
    };

    const nextScores = { ...session.scores };
    let winnerId: string | null = null;
    let status = session.status;

    if (evalRes.winnerSymbol) {
      winnerId = me.id;
      status = 'finished';
      nextScores[me.id] = (nextScores[me.id] ?? 0) + 1;
      soundManager.playGameWin();
      onWinBeans(10);
    } else if (evalRes.isDraw) {
      status = 'finished';
      soundManager.playChime();
      onWinBeans(5);
    }

    await onUpdate({
      state: nextState as unknown as Record<string, unknown>,
      currentTurn: status === 'finished' ? null : partner.id,
      status,
      winnerId,
      scores: nextScores,
    });
  };

  const handleRematch = async () => {
    soundManager.playClick();
    const fresh = createTicTacToeState(me.id, partner.id);
    await onUpdate({
      state: fresh as unknown as Record<string, unknown>,
      status: 'active',
      winnerId: null,
      currentTurn: partner.id,
    });
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="text-center">
        {finished ? (
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#3a231a] border border-[#f2a65a] text-sm text-[#ffd875]"
          >
            <Trophy className="w-4 h-4" />
            {state.isDraw
              ? 'Cozy Draw! Well played.'
              : session.winnerId === me.id
                ? 'You won this round! (+10 🫘)'
                : `${partner.displayName} won this round!`}
          </motion.div>
        ) : (
          <p className="font-pixel text-xs text-[#f2a65a]">
            {isMyTurn ? `Your Turn (${mySymbol})` : `Waiting for ${partner.displayName}...`}
          </p>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2.5 p-3 rounded-2xl bg-[#180f0b] border-2 border-[#754a36]">
        {state.board.map((cell, idx) => {
          const isWinCell = state.winLine?.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              disabled={!isMyTurn || cell !== null}
              onClick={() => handleCellClick(idx)}
              className={`w-20 h-20 sm:w-24 sm:h-24 rounded-xl flex items-center justify-center font-pixel text-2xl transition border-2 ${
                isWinCell
                  ? 'bg-[#c86d3b]/40 border-[#ffd875] shadow-[0_0_16px_rgba(255,216,117,0.35)]'
                  : 'bg-[#261712] border-[#543426] hover:border-[#e08e45]'
              } disabled:cursor-default`}
            >
              {cell && (
                <motion.span
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className={cell === 'X' ? 'text-[#f2a65a]' : 'text-[#ebd7c3]'}
                >
                  {cell === 'X' ? '☕' : '🌙'}
                </motion.span>
              )}
            </button>
          );
        })}
      </div>

      {finished && (
        <button
          type="button"
          onClick={handleRematch}
          className="cafe-btn-primary rounded-lg px-4 py-2 text-xs font-pixel flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Play Again
        </button>
      )}
    </div>
  );
}
