import { useEffect, useState } from 'react';
import { Gamepad2, ArrowLeft, Check, X, Trophy, Send, Bot } from 'lucide-react';
import { DEFAULT_AVATAR, MINI_GAMES_META } from '../../data/catalog';
import {
  C4_COLS,
  createInitialGameState,
  dropConnectFourToken,
  evaluateConnectFour,
  evaluateTicTacToe,
  resolveRpsRound,
  type ConnectFourState,
  type MemoryMatchState,
  type RpsChoice,
  type RpsState,
  type TicTacToeState,
} from '../../lib/games/engines';
import { soundManager } from '../../lib/audio/soundManager';
import type { GameSession, MiniGameType, TriviaQuestion, UserProfile } from '../../types/cafe';
import { TicTacToeGame } from './TicTacToeGame';
import { ConnectFourGame } from './ConnectFourGame';
import { RockPaperScissorsGame } from './RockPaperScissorsGame';
import { WordGuessGame } from './WordGuessGame';
import { MemoryMatchGame } from './MemoryMatchGame';
import { CoupleTriviaGame } from './CoupleTriviaGame';
import { BowlingGame } from './BowlingGame';
import { RhythmBattleGame } from './RhythmBattleGame';
import { CookTogetherGame } from './CookTogetherGame';
import { FishingGame } from './FishingGame';
import { KartRacingGame } from './KartRacingGame';
import { ClawMachineGame } from './ClawMachineGame';
import { PictionaryGame } from './PictionaryGame';
import { DotsAndBoxesGame } from './DotsAndBoxesGame';
import { BattleshipGame } from './BattleshipGame';

const BARISTA_BOT_PROFILE: UserProfile = {
  id: 'barista_bot',
  displayName: 'Barista Bot',
  city: 'The Midnight Café',
  timezone: 'UTC',
  avatar: DEFAULT_AVATAR,
  unlockedItems: [],
  cozyBeans: 0,
};

interface GamesHubProps {
  me: UserProfile;
  partner: UserProfile | null;
  games: GameSession[];
  activeGameId: string | null;
  triviaQuestions: TriviaQuestion[];
  unlockedRecipes?: string[];
  fishCollection?: string[];
  plushies?: string[];
  onUnlockRecipe?: (recipeId: string, cost: number) => Promise<void>;
  onCatchFish?: (fishId: string) => Promise<void>;
  onWinPlushie?: (plushieId: string) => Promise<void>;
  onSelectGame: (gameId: string | null) => void;
  onCreateInvite: (gameType: MiniGameType, initialState: Record<string, unknown>) => Promise<GameSession>;
  onUpdateGame: (
    gameId: string,
    patch: Partial<Pick<GameSession, 'status' | 'currentTurn' | 'state' | 'winnerId' | 'scores'>>
  ) => Promise<void>;
  onAddTriviaQuestion: (q: { question: string; options: string[]; category: string }) => Promise<void>;
  onWinBeans: (beans: number) => void;
}

export function GamesHub({
  me,
  partner,
  games,
  activeGameId,
  triviaQuestions,
  unlockedRecipes,
  fishCollection,
  plushies,
  onUnlockRecipe,
  onCatchFish,
  onWinPlushie,
  onSelectGame,
  onCreateInvite,
  onUpdateGame,
  onAddTriviaQuestion,
  onWinBeans,
}: GamesHubProps) {
  const [invitingType, setInvitingType] = useState<MiniGameType | null>(null);
  const [soloSession, setSoloSession] = useState<GameSession | null>(null);

  const remoteSession =
    games.find((g) => g.id === activeGameId) ??
    games.find((g) => g.status === 'active') ??
    null;

  const currentSession = soloSession ?? remoteSession;
  const isSolo = Boolean(soloSession);
  const opponent: UserProfile | null = isSolo ? BARISTA_BOT_PROFILE : partner;

  const incomingInvites = games.filter((g) => g.status === 'invited' && g.invitedBy !== me.id);
  const outgoingInvites = games.filter((g) => g.status === 'invited' && g.invitedBy === me.id);

  // Cumulative room wins per player across finished sessions
  const totalWins = games.reduce(
    (acc, g) => {
      if (g.winnerId === me.id) acc.me += 1;
      else if (partner && g.winnerId === partner.id) acc.partner += 1;
      return acc;
    },
    { me: 0, partner: 0 }
  );

  // Automatic Barista Bot turn handler when playing Solo Practice
  useEffect(() => {
    if (!soloSession || soloSession.status !== 'active') return;
    const botId = BARISTA_BOT_PROFILE.id;

    // 1. Tic-Tac-Toe bot move
    if (soloSession.gameType === 'tic_tac_toe' && soloSession.currentTurn === botId) {
      const timer = window.setTimeout(() => {
        const st = soloSession.state as unknown as TicTacToeState;
        const empty = st.board.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);
        if (empty.length === 0) return;
        const pick = empty.includes(4) ? 4 : empty[Math.floor(Math.random() * empty.length)];
        const nextBoard = [...st.board];
        nextBoard[pick] = st.symbols[botId] ?? 'O';
        const evalRes = evaluateTicTacToe(nextBoard);
        const nextScores = { ...soloSession.scores };
        let winnerId: string | null = null;
        let status: GameSession['status'] = 'active';
        if (evalRes.winnerSymbol) {
          winnerId = botId;
          status = 'finished';
          nextScores[botId] = (nextScores[botId] ?? 0) + 1;
        } else if (evalRes.isDraw) {
          status = 'finished';
        }
        setSoloSession({
          ...soloSession,
          status,
          winnerId,
          currentTurn: status === 'finished' ? null : me.id,
          scores: nextScores,
          state: {
            ...st,
            board: nextBoard,
            winLine: evalRes.winLine,
            isDraw: evalRes.isDraw,
          } as unknown as Record<string, unknown>,
        });
      }, 450);
      return () => window.clearTimeout(timer);
    }

    // 2. Connect Four bot move
    if (soloSession.gameType === 'connect_four' && soloSession.currentTurn === botId) {
      const timer = window.setTimeout(() => {
        const st = soloSession.state as unknown as ConnectFourState;
        const openCols = Array.from({ length: C4_COLS }, (_, c) => c).filter((c) => st.grid[0][c] === 0);
        if (openCols.length === 0) return;
        const col = openCols[Math.floor(Math.random() * openCols.length)];
        const drop = dropConnectFourToken(st.grid, col, 2);
        if (!drop) return;
        const evalRes = evaluateConnectFour(drop.nextGrid);
        const nextScores = { ...soloSession.scores };
        let winnerId: string | null = null;
        let status: GameSession['status'] = 'active';
        if (evalRes.winnerSlot === 2) {
          winnerId = botId;
          status = 'finished';
          nextScores[botId] = (nextScores[botId] ?? 0) + 1;
        } else if (evalRes.isDraw) {
          status = 'finished';
        }
        setSoloSession({
          ...soloSession,
          status,
          winnerId,
          currentTurn: status === 'finished' ? null : me.id,
          scores: nextScores,
          state: {
            ...st,
            grid: drop.nextGrid,
            winCells: evalRes.winCells,
            isDraw: evalRes.isDraw,
            lastMove: [drop.row, col],
          } as unknown as Record<string, unknown>,
        });
      }, 480);
      return () => window.clearTimeout(timer);
    }

    // 3. Rock Paper Scissors bot response
    if (soloSession.gameType === 'rock_paper_scissors') {
      const st = soloSession.state as unknown as RpsState;
      const myPick = st.choices?.[me.id];
      const botPick = st.choices?.[botId];
      if (myPick && !botPick) {
        const timer = window.setTimeout(() => {
          const opts: RpsChoice[] = ['rock', 'paper', 'scissors'];
          const bPick = opts[Math.floor(Math.random() * opts.length)];
          const roundWinner = resolveRpsRound(me.id, myPick, botId, bPick);
          const nextMatchScores = { ...(st.matchScores ?? {}) };
          if (roundWinner !== 'draw') {
            nextMatchScores[roundWinner] = (nextMatchScores[roundWinner] ?? 0) + 1;
          }
          const myW = nextMatchScores[me.id] ?? 0;
          const bW = nextMatchScores[botId] ?? 0;
          const over = myW >= st.targetWins || bW >= st.targetWins;
          const winnerId = myW >= st.targetWins ? me.id : bW >= st.targetWins ? botId : null;
          if (winnerId === me.id) {
            soundManager.playGameWin();
            onWinBeans(10);
          } else {
            soundManager.playChime();
          }
          setSoloSession({
            ...soloSession,
            status: over ? 'finished' : 'active',
            winnerId,
            state: {
              ...st,
              round: over ? st.round : st.round + 1,
              choices: over ? { [me.id]: myPick, [botId]: bPick } : { [me.id]: null, [botId]: null },
              roundWinners: [
                ...st.roundWinners,
                { round: st.round, winnerId: roundWinner, choices: { [me.id]: myPick, [botId]: bPick } },
              ],
              matchScores: nextMatchScores,
            } as unknown as Record<string, unknown>,
          });
        }, 350);
        return () => window.clearTimeout(timer);
      }
    }

    // 4. Memory Match bot move
    if (soloSession.gameType === 'memory_match' && soloSession.currentTurn === botId) {
      const st = soloSession.state as unknown as MemoryMatchState;
      if (st.mismatchPending) return;
      const timer = window.setTimeout(() => {
        const avail = st.cards.filter((c) => !c.matchedBy && !st.flippedIndices.includes(c.index));
        if (avail.length < 2) return;
        const c1 = avail[Math.floor(Math.random() * avail.length)];
        const remaining = avail.filter((c) => c.index !== c1.index);
        const c2 = remaining[Math.floor(Math.random() * remaining.length)];
        if (c1.symbolId === c2.symbolId) {
          const nextCards = st.cards.map((c) =>
            c.index === c1.index || c.index === c2.index ? { ...c, matchedBy: botId } : c
          );
          const nextPairs = { ...st.pairCounts, [botId]: (st.pairCounts[botId] ?? 0) + 1 };
          const allMatched = nextCards.every((c) => c.matchedBy !== null);
          const myP = nextPairs[me.id] ?? 0;
          const bP = nextPairs[botId] ?? 0;
          setSoloSession({
            ...soloSession,
            status: allMatched ? 'finished' : 'active',
            winnerId: allMatched ? (myP > bP ? me.id : bP > myP ? botId : null) : null,
            currentTurn: allMatched ? null : botId,
            state: { ...st, cards: nextCards, flippedIndices: [], pairCounts: nextPairs } as unknown as Record<string, unknown>,
          });
        } else {
          setSoloSession({
            ...soloSession,
            currentTurn: me.id,
            state: { ...st, flippedIndices: [] } as unknown as Record<string, unknown>,
          });
        }
      }, 750);
      return () => window.clearTimeout(timer);
    }

    // 5. Couple Trivia bot answers alongside you in Solo Practice
    if (soloSession.gameType === 'couple_trivia') {
      const st = soloSession.state as unknown as {
        questionIds: string[];
        currentIndex: number;
        answers: Record<string, Record<number, number>>;
        matchCount: number;
        totalQuestions: number;
        finished: boolean;
      };
      const myAns = st.answers?.[me.id]?.[st.currentIndex];
      const botAns = st.answers?.[botId]?.[st.currentIndex];
      if (myAns !== undefined && botAns === undefined) {
        const qId = st.questionIds[st.currentIndex];
        const q = triviaQuestions.find((x) => x.id === qId);
        const optCount = Math.max(2, q?.options.length ?? 4);
        const pick = Math.floor(Math.random() * optCount);
        const nextAnswers = {
          ...st.answers,
          [botId]: { ...(st.answers?.[botId] ?? {}), [st.currentIndex]: pick },
        };
        setSoloSession({
          ...soloSession,
          state: {
            ...st,
            answers: nextAnswers,
            matchCount: pick === myAns ? st.matchCount + 1 : st.matchCount,
          } as unknown as Record<string, unknown>,
        });
      }
    }
  }, [soloSession, me.id, onWinBeans, triviaQuestions]);

  const handleStartSolo = (gameType: MiniGameType) => {
    soundManager.playClick();
    const initialState = createInitialGameState(gameType, me.id, BARISTA_BOT_PROFILE.id, {
      triviaQuestionIds: triviaQuestions.map((q) => q.id),
      seed: Date.now(),
    });
    const now = new Date().toISOString();
    setSoloSession({
      id: `solo-${Date.now()}`,
      roomId: 'solo',
      gameType,
      status: 'active',
      invitedBy: me.id,
      currentTurn: me.id,
      state: initialState,
      winnerId: null,
      scores: { [me.id]: 0, [BARISTA_BOT_PROFILE.id]: 0 },
      createdAt: now,
      updatedAt: now,
    });
  };

  const handleUpdateSoloOrRemote = async (
    patch: Partial<Pick<GameSession, 'status' | 'currentTurn' | 'state' | 'winnerId' | 'scores'>>
  ) => {
    if (soloSession) {
      setSoloSession((prev) => (prev ? { ...prev, ...patch, updatedAt: new Date().toISOString() } : null));
      return;
    }
    if (remoteSession) {
      await onUpdateGame(remoteSession.id, patch);
    }
  };

  const handleInvite = async (gameType: MiniGameType) => {
    if (!partner) return;
    soundManager.playClick();
    setInvitingType(gameType);
    try {
      const initialState = createInitialGameState(gameType, me.id, partner.id, {
        triviaQuestionIds: triviaQuestions.map((q) => q.id),
      });
      const created = await onCreateInvite(gameType, initialState);
      onSelectGame(created.id);
    } finally {
      setInvitingType(null);
    }
  };

  // Show active game board (Solo Practice OR 2P Live)
  if (currentSession && opponent && (currentSession.status === 'active' || currentSession.status === 'finished')) {
    const meta = MINI_GAMES_META.find((m) => m.id === currentSession.gameType);
    return (
      <div className="h-full w-full overflow-y-auto pt-20 pb-10 px-4 bg-[#0b1021]/95">
        <div className="max-w-3xl mx-auto cafe-panel rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#543426]">
            <button
              type="button"
              onClick={() => {
                setSoloSession(null);
                onSelectGame(null);
              }}
              className="cafe-btn rounded-lg px-3 py-1.5 text-xs flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              All Games
            </button>
            <div className="text-center">
              <h2 className="font-pixel text-sm text-[#f5e8da]">
                {meta?.emoji} {meta?.title}
              </h2>
              {isSolo && (
                <p className="text-[10px] text-[#f2a65a] font-pixel mt-0.5">Practice Mode vs Barista Bot</p>
              )}
            </div>
            <div className="text-xs text-[#d9b99b] flex items-center gap-2">
              <span className="text-[#f2a65a]">
                {me.displayName}: {currentSession.scores?.[me.id] ?? 0}
              </span>
              <span>•</span>
              <span>
                {opponent.displayName}: {currentSession.scores?.[opponent.id] ?? 0}
              </span>
            </div>
          </div>

          {currentSession.gameType === 'tic_tac_toe' && (
            <TicTacToeGame
              session={currentSession}
              me={me}
              partner={opponent}
              onUpdate={handleUpdateSoloOrRemote}
              onWinBeans={onWinBeans}
            />
          )}
          {currentSession.gameType === 'connect_four' && (
            <ConnectFourGame
              session={currentSession}
              me={me}
              partner={opponent}
              onUpdate={handleUpdateSoloOrRemote}
              onWinBeans={onWinBeans}
            />
          )}
          {currentSession.gameType === 'rock_paper_scissors' && (
            <RockPaperScissorsGame
              session={currentSession}
              me={me}
              partner={opponent}
              onUpdate={handleUpdateSoloOrRemote}
              onWinBeans={onWinBeans}
            />
          )}
          {currentSession.gameType === 'word_guess' && (
            <WordGuessGame
              session={currentSession}
              me={me}
              partner={opponent}
              onUpdate={handleUpdateSoloOrRemote}
              onWinBeans={onWinBeans}
            />
          )}
          {currentSession.gameType === 'memory_match' && (
            <MemoryMatchGame
              session={currentSession}
              me={me}
              partner={opponent}
              onUpdate={handleUpdateSoloOrRemote}
              onWinBeans={onWinBeans}
            />
          )}
          {currentSession.gameType === 'couple_trivia' && (
            <CoupleTriviaGame
              session={currentSession}
              me={me}
              partner={opponent}
              questions={triviaQuestions}
              onUpdate={handleUpdateSoloOrRemote}
              onAddCustomQuestion={onAddTriviaQuestion}
              onWinBeans={onWinBeans}
            />
          )}
          {currentSession.gameType === 'bowling' && (
            <BowlingGame
              session={currentSession}
              me={me}
              partner={opponent}
              onUpdate={handleUpdateSoloOrRemote}
              onWinBeans={onWinBeans}
            />
          )}
          {currentSession.gameType === 'rhythm_battle' && (
            <RhythmBattleGame
              session={currentSession}
              me={me}
              partner={opponent}
              onUpdate={handleUpdateSoloOrRemote}
              onWinBeans={onWinBeans}
            />
          )}
          {currentSession.gameType === 'cook_together' && (
            <CookTogetherGame
              session={currentSession}
              me={me}
              partner={opponent}
              unlockedRecipes={unlockedRecipes}
              onUnlockRecipe={onUnlockRecipe}
              onUpdate={handleUpdateSoloOrRemote}
              onWinBeans={onWinBeans}
            />
          )}
          {currentSession.gameType === 'fishing' && (
            <FishingGame
              session={currentSession}
              me={me}
              partner={opponent}
              onCatchFish={onCatchFish}
              onUpdate={handleUpdateSoloOrRemote}
              onWinBeans={onWinBeans}
            />
          )}
          {currentSession.gameType === 'kart_racing' && (
            <KartRacingGame
              session={currentSession}
              me={me}
              partner={opponent}
              onUpdate={handleUpdateSoloOrRemote}
              onWinBeans={onWinBeans}
            />
          )}
          {currentSession.gameType === 'claw_machine' && (
            <ClawMachineGame
              session={currentSession}
              me={me}
              partner={opponent}
              onWinPlushie={onWinPlushie}
              onUpdate={handleUpdateSoloOrRemote}
              onWinBeans={onWinBeans}
            />
          )}
          {currentSession.gameType === 'pictionary' && (
            <PictionaryGame
              session={currentSession}
              me={me}
              partner={opponent}
              onUpdate={handleUpdateSoloOrRemote}
              onWinBeans={onWinBeans}
            />
          )}
          {currentSession.gameType === 'dots_and_boxes' && (
            <DotsAndBoxesGame
              session={currentSession}
              me={me}
              partner={opponent}
              onUpdate={handleUpdateSoloOrRemote}
              onWinBeans={onWinBeans}
            />
          )}
          {currentSession.gameType === 'battleship' && (
            <BattleshipGame
              session={currentSession}
              me={me}
              partner={opponent}
              onUpdate={handleUpdateSoloOrRemote}
              onWinBeans={onWinBeans}
            />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full overflow-y-auto pt-20 pb-12 px-4 bg-[#0b1021]/95">
      <div className="max-w-4xl mx-auto space-y-5">
        {/* Header & Scoreboard */}
        <div className="cafe-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#3a231a] border border-[#c86d3b] flex items-center justify-center">
              <Gamepad2 className="w-6 h-6 text-[#f2a65a]" />
            </div>
            <div>
              <h1 className="font-pixel text-base text-[#f5e8da]">Midnight Game Nook</h1>
              <p className="text-xs text-[#d9b99b]">
                Play solo vs Barista Bot anytime, or invite your partner for live two-player matches!
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#180f0b] border border-[#4b2e21] text-[11px] text-[#d9b99b]">
              <span>🐟 {fishCollection?.length ?? 0} Fish</span>
              <span>•</span>
              <span>🧸 {plushies?.length ?? 0} Plushies</span>
              <span>•</span>
              <span>👩‍🍳 {unlockedRecipes?.length ?? 3}/7 Recipes</span>
            </div>
            <div className="flex items-center gap-3 px-4 py-2 rounded-xl bg-[#180f0b] border border-[#543426] text-xs">
              <Trophy className="w-4 h-4 text-[#f2a65a]" />
              <span>
                {me.displayName}: <strong className="text-[#f2a65a]">{totalWins.me}</strong>
              </span>
              <span className="text-[#8c5c44]">|</span>
              <span>
                {partner ? `${partner.displayName}: ` : 'Partner: '}
                <strong className="text-[#ebd7c3]">{totalWins.partner}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Incoming Invitations */}
        {incomingInvites.map((inv) => {
          const meta = MINI_GAMES_META.find((m) => m.id === inv.gameType);
          return (
            <div
              key={inv.id}
              className="cafe-panel rounded-xl p-4 border-[#f2a65a] flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <p className="font-pixel text-xs text-[#f2a65a]">Game Invitation</p>
                <p className="text-sm text-[#f5e8da]">
                  {partner?.displayName ?? 'Your partner'} invited you to play{' '}
                  <strong>
                    {meta?.emoji} {meta?.title}
                  </strong>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    soundManager.playChime();
                    await onUpdateGame(inv.id, { status: 'active' });
                    onSelectGame(inv.id);
                  }}
                  className="cafe-btn-primary rounded-lg px-3.5 py-2 text-xs font-pixel flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" />
                  Accept & Play
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateGame(inv.id, { status: 'declined' })}
                  className="cafe-btn rounded-lg px-3 py-2 text-xs flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  Decline
                </button>
              </div>
            </div>
          );
        })}

        {/* Outgoing Pending Invite Notice */}
        {outgoingInvites.map((inv) => {
          const meta = MINI_GAMES_META.find((m) => m.id === inv.gameType);
          return (
            <div
              key={inv.id}
              className="cafe-panel-soft rounded-xl p-4 flex flex-wrap items-center justify-between gap-3"
            >
              <p className="text-xs text-[#ebd7c3]">
                Waiting for {partner?.displayName ?? 'partner'} to accept your{' '}
                <strong className="text-[#f2a65a]">{meta?.title}</strong> invite...
              </p>
              <button
                type="button"
                onClick={() => onUpdateGame(inv.id, { status: 'declined' })}
                className="text-xs text-[#d9b99b] hover:text-[#f5e8da] underline"
              >
                Cancel
              </button>
            </div>
          );
        })}

        {!partner && (
          <div className="rounded-xl bg-[#261712] border border-[#754a36] p-4 text-xs text-[#ebd7c3]">
            Playing solo vs <strong>Barista Bot</strong> while waiting for your partner — once they join with your room code, you can invite them to live two-player matches too!
          </div>
        )}

        {/* Six Mini-Game Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {MINI_GAMES_META.map((game) => {
            const resumable = games.find((g) => g.gameType === game.id && g.status === 'active');
            return (
              <div
                key={game.id}
                className="cafe-panel rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#e08e45] transition"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-2xl">{game.emoji}</span>
                    <span className="text-[10px] font-pixel px-2 py-0.5 rounded bg-[#180f0b] text-[#f2a65a] border border-[#543426]">
                      +{game.rewardBeans} 🫘
                    </span>
                  </div>
                  <h3 className="font-pixel text-xs text-[#f5e8da] mb-1.5">{game.title}</h3>
                  <p className="text-xs text-[#d9b99b] leading-relaxed">{game.subtitle}</p>
                </div>

                <div className="flex flex-col gap-2">
                  {resumable && (
                    <button
                      type="button"
                      onClick={() => onSelectGame(resumable.id)}
                      className="cafe-btn-primary rounded-lg py-2 text-xs font-pixel"
                    >
                      Resume 2P Match
                    </button>
                  )}

                  {partner && !resumable && (
                    <button
                      type="button"
                      disabled={invitingType === game.id}
                      onClick={() => handleInvite(game.id)}
                      className="cafe-btn-primary rounded-lg py-2 text-xs font-pixel flex items-center justify-center gap-1.5 disabled:opacity-45"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {invitingType === game.id ? 'Inviting...' : 'Invite Partner (2P)'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleStartSolo(game.id)}
                    className={`rounded-lg py-2 text-xs font-pixel flex items-center justify-center gap-1.5 ${
                      partner ? 'cafe-btn' : 'cafe-btn-primary'
                    }`}
                  >
                    <Bot className="w-3.5 h-3.5" />
                    {partner ? 'Practice vs Barista' : 'Play vs Barista'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
