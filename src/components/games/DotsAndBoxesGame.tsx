import { useEffect } from 'react';
import { RotateCcw, Trophy } from 'lucide-react';
import {
  applyDotsAndBoxesMove,
  createDotsAndBoxesState,
  isBotPlayer,
  type DotsAndBoxesState,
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

export function DotsAndBoxesGame({ session, me, partner, onUpdate, onWinBeans }: Props) {
  const raw = session.state as unknown as Partial<DotsAndBoxesState>;
  const state: DotsAndBoxesState = {
    gridBoxes: 4,
    hEdges: raw.hEdges ?? Array(20).fill(null),
    vEdges: raw.vEdges ?? Array(20).fill(null),
    boxes: raw.boxes ?? Array(16).fill(null),
    boxCounts: raw.boxCounts ?? { [me.id]: 0, [partner.id]: 0 },
    finished: Boolean(raw.finished),
  };

  const isMyTurn = session.status === 'active' && session.currentTurn === me.id && !state.finished;

  const commitEdge = async (kind: 'h' | 'v', row: number, col: number, playerId: string, opponentId: string) => {
    const res = applyDotsAndBoxesMove(state, kind, row, col, playerId);
    if (!res.valid) return;

    if (res.closedCount > 0) soundManager.playChime();
    else soundManager.playClick();

    const s1 = res.nextState.boxCounts[me.id] ?? 0;
    const s2 = res.nextState.boxCounts[partner.id] ?? 0;
    let winnerId: string | null = null;
    if (res.nextState.finished) {
      winnerId = s1 > s2 ? me.id : s2 > s1 ? partner.id : null;
      if (winnerId === me.id) {
        soundManager.playGameWin();
        onWinBeans(15);
      } else {
        onWinBeans(8);
      }
    }

    const nextTurn = res.nextState.finished
      ? null
      : res.closedCount > 0
        ? playerId
        : opponentId;

    await onUpdate({
      state: res.nextState as unknown as Record<string, unknown>,
      currentTurn: nextTurn,
      status: res.nextState.finished ? 'finished' : 'active',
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
        const candidates: Array<{ kind: 'h' | 'v'; r: number; c: number }> = [];
        for (let r = 0; r <= 4; r++) {
          for (let c = 0; c < 4; c++) {
            if (state.hEdges[r * 4 + c] === null) candidates.push({ kind: 'h', r, c });
          }
        }
        for (let r = 0; r < 4; r++) {
          for (let c = 0; c <= 4; c++) {
            if (state.vEdges[r * 5 + c] === null) candidates.push({ kind: 'v', r, c });
          }
        }
        if (candidates.length === 0) return;
        // Prefer any move that closes a box immediately
        const winningMove =
          candidates.find((m) => applyDotsAndBoxesMove(state, m.kind, m.r, m.c, partner.id).closedCount > 0) ??
          candidates[Math.floor(Math.random() * candidates.length)];
        void commitEdge(winningMove.kind, winningMove.r, winningMove.c, partner.id, me.id);
      }, 650);
      return () => window.clearTimeout(t);
    }
    return undefined;
  });

  const handleRematch = async () => {
    const fresh = createDotsAndBoxesState(me.id, partner.id);
    await onUpdate({
      state: fresh as unknown as Record<string, unknown>,
      status: 'active',
      winnerId: null,
      currentTurn: me.id,
      scores: { [me.id]: 0, [partner.id]: 0 },
    });
  };

  const myBoxes = state.boxCounts[me.id] ?? 0;
  const partnerBoxes = state.boxCounts[partner.id] ?? 0;

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="text-center">
        {state.finished ? (
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#3a231a] border border-[#f2a65a] text-xs text-[#ffd875]">
            <Trophy className="w-4 h-4" />
            {session.winnerId === me.id
              ? `You claimed ${myBoxes}–${partnerBoxes}! (+15 🪙)`
              : session.winnerId === partner.id
                ? `${partner.displayName} won ${partnerBoxes}–${myBoxes}!`
                : `Even 8–8 Draw! (+8 🪙)`}
          </div>
        ) : (
          <p className="font-pixel text-xs text-[#f2a65a]">
            {isMyTurn ? 'Your Turn · Claim an edge (☕)' : `${partner.displayName} is thinking... (🌙)`}
          </p>
        )}
      </div>

      {/* 5x5 Dot Matrix Board */}
      <div className="p-4 rounded-2xl bg-[#180f0b] border-2 border-[#754a36] select-none">
        {[0, 1, 2, 3, 4].map((r) => (
          <div key={`r-${r}`}>
            {/* Dot + Horizontal Edge Row */}
            <div className="flex items-center">
              {[0, 1, 2, 3, 4].map((c) => (
                <div key={`dot-${r}-${c}`} className="flex items-center">
                  <div className="w-3 h-3 rounded-full bg-[#ffd875] shadow" />
                  {c < 4 && (
                    <button
                      type="button"
                      disabled={!isMyTurn || state.hEdges[r * 4 + c] !== null}
                      onClick={() => void commitEdge('h', r, c, me.id, partner.id)}
                      className={`w-11 sm:w-12 h-3 mx-0.5 rounded-full transition cursor-pointer ${
                        state.hEdges[r * 4 + c] === me.id
                          ? 'bg-[#f2a65a]'
                          : state.hEdges[r * 4 + c] === partner.id
                            ? 'bg-[#85b3e8]'
                            : 'bg-[#352017] hover:bg-[#a66642]/70'
                      }`}
                    />
                  )}
                </div>
              ))}
            </div>

            {/* Vertical Edges + Box Interiors Row */}
            {r < 4 && (
              <div className="flex items-center">
                {[0, 1, 2, 3, 4].map((c) => (
                  <div key={`vr-${r}-${c}`} className="flex items-center">
                    <button
                      type="button"
                      disabled={!isMyTurn || state.vEdges[r * 5 + c] !== null}
                      onClick={() => void commitEdge('v', r, c, me.id, partner.id)}
                      className={`w-3 h-11 sm:h-12 my-0.5 rounded-full transition cursor-pointer ${
                        state.vEdges[r * 5 + c] === me.id
                          ? 'bg-[#f2a65a]'
                          : state.vEdges[r * 5 + c] === partner.id
                            ? 'bg-[#85b3e8]'
                            : 'bg-[#352017] hover:bg-[#a66642]/70'
                      }`}
                    />
                    {c < 4 && (
                      <div
                        className={`w-11 sm:w-12 h-11 sm:h-12 mx-0.5 rounded-lg flex items-center justify-center text-lg ${
                          state.boxes[r * 4 + c] === me.id
                            ? 'bg-[#f2a65a]/25'
                            : state.boxes[r * 4 + c] === partner.id
                              ? 'bg-[#85b3e8]/25'
                              : ''
                        }`}
                      >
                        {state.boxes[r * 4 + c] === me.id
                          ? '☕'
                          : state.boxes[r * 4 + c] === partner.id
                            ? '🌙'
                            : ''}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex gap-4 text-xs text-[#e3cbb1]">
        <span>☕ You: <strong className="text-[#ffd875]">{myBoxes}</strong></span>
        <span>🌙 {partner.displayName}: <strong className="text-[#85b3e8]">{partnerBoxes}</strong></span>
      </div>

      {state.finished && (
        <button
          type="button"
          onClick={() => void handleRematch()}
          className="px-4 py-2 rounded-xl bg-[#f2a65a] text-[#1a100c] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Play Again
        </button>
      )}
    </div>
  );
}
