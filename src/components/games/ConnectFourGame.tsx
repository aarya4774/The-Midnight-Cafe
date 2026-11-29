import { motion } from 'framer-motion';
import { RotateCcw, Trophy } from 'lucide-react';
import {
  C4_COLS,
  createConnectFourState,
  dropConnectFourToken,
  evaluateConnectFour,
  type ConnectFourState,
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

export function ConnectFourGame({ session, me, partner, onUpdate, onWinBeans }: Props) {
  const state = session.state as unknown as ConnectFourState;
  const mySlot = state.playerSlots?.[me.id] ?? 1;
  const isMyTurn = session.status === 'active' && session.currentTurn === me.id;
  const finished = session.status === 'finished';

  const handleDrop = async (col: number) => {
    if (!isMyTurn) return;
    const drop = dropConnectFourToken(state.grid, col, mySlot);
    if (!drop) return;
    soundManager.playClick();

    const evalRes = evaluateConnectFour(drop.nextGrid);
    const nextState: ConnectFourState = {
      ...state,
      grid: drop.nextGrid,
      winCells: evalRes.winCells,
      isDraw: evalRes.isDraw,
      lastMove: [drop.row, col],
    };

    const nextScores = { ...session.scores };
    let winnerId: string | null = null;
    let status = session.status;

    if (evalRes.winnerSlot) {
      winnerId = me.id;
      status = 'finished';
      nextScores[me.id] = (nextScores[me.id] ?? 0) + 1;
      soundManager.playGameWin();
      onWinBeans(15);
    } else if (evalRes.isDraw) {
      status = 'finished';
      soundManager.playChime();
      onWinBeans(6);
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
    const fresh = createConnectFourState(me.id, partner.id);
    await onUpdate({
      state: fresh as unknown as Record<string, unknown>,
      status: 'active',
      winnerId: null,
      currentTurn: partner.id,
    });
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex items-center gap-4 text-xs">
        <span className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded-full bg-[#e08e45] inline-block" />
          {me.displayName} {mySlot === 1 ? '(Caramel)' : '(Espresso)'}
        </span>
        <span className="text-[#8c5c44]">vs</span>
        <span className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded-full bg-[#f5e8da] inline-block" />
          {partner.displayName}
        </span>
      </div>

      {finished ? (
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#3a231a] border border-[#f2a65a] text-sm text-[#ffd875]"
        >
          <Trophy className="w-4 h-4" />
          {state.isDraw
            ? 'Board full — Draw!'
            : session.winnerId === me.id
              ? 'Four in a row! You win! (+15 🫘)'
              : `${partner.displayName} connected four!`}
        </motion.div>
      ) : (
        <p className="font-pixel text-xs text-[#f2a65a]">
          {isMyTurn ? 'Drop your token in a column' : `Waiting for ${partner.displayName}...`}
        </p>
      )}

      {/* Column Drop Buttons + Board */}
      <div className="p-3 rounded-2xl bg-[#3a231a] border-2 border-[#8c5c44] shadow-xl">
        <div className="grid grid-cols-7 gap-1.5 mb-2">
          {Array.from({ length: C4_COLS }).map((_, col) => {
            const colOpen = state.grid[0][col] === 0;
            return (
              <button
                key={col}
                type="button"
                disabled={!isMyTurn || !colOpen}
                onClick={() => handleDrop(col)}
                className="h-7 rounded-md bg-[#261712] hover:bg-[#c86d3b] hover:text-[#1a100c] text-[#d9b99b] text-[10px] font-pixel transition disabled:opacity-35"
              >
                ▼
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-7 gap-1.5 bg-[#261712] p-2 rounded-xl border border-[#543426]">
          {state.grid.map((rowArr, r) =>
            rowArr.map((cell, c) => {
              const isWin = state.winCells?.some(([wr, wc]) => wr === r && wc === c);
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  disabled={!isMyTurn || state.grid[0][c] !== 0}
                  onClick={() => handleDrop(c)}
                  className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center transition ${
                    isWin ? 'ring-2 ring-[#ffd875] bg-[#19100c]' : 'bg-[#120b08]'
                  }`}
                >
                  {cell !== 0 && (
                    <motion.div
                      initial={{ y: -24, scale: 0.7 }}
                      animate={{ y: 0, scale: 1 }}
                      className={`w-7 h-7 sm:w-9 sm:h-9 rounded-full shadow-inner ${
                        cell === mySlot
                          ? 'bg-gradient-to-br from-[#f2a65a] to-[#c86d3b]'
                          : 'bg-gradient-to-br from-[#f5e8da] to-[#b5977c]'
                      }`}
                    />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      {finished && (
        <button
          type="button"
          onClick={handleRematch}
          className="cafe-btn-primary rounded-lg px-4 py-2 text-xs font-pixel flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Rematch
        </button>
      )}
    </div>
  );
}
