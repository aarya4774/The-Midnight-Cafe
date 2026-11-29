import { describe, it, expect } from 'vitest';
import { COOKING_RECIPES, MINI_GAMES_META } from '../src/data/catalog';
import {
  applyDotsAndBoxesMove,
  applyWordLetterGuess,
  autoPlaceBattleshipFleet,
  calculateBowlingRollPins,
  createConnectFourState,
  createDotsAndBoxesState,
  createInitialGameState,
  createMemoryMatchState,
  createRpsState,
  createTicTacToeState,
  createWordGuessState,
  dropConnectFourToken,
  evaluateClawGrab,
  evaluateConnectFour,
  evaluateTicTacToe,
  isBotPlayer,
  PLUSHIES_CATALOG,
  resolveRpsRound,
  rollFishCatch,
} from '../src/lib/games/engines';

describe('Mini-Game Engines', () => {
  it('evaluates Tic-Tac-Toe wins and draws accurately', () => {
    const state = createTicTacToeState('p1', 'p2');
    expect(state.symbols.p1).toBe('X');
    const winRes = evaluateTicTacToe(['X', 'X', 'X', 'O', 'O', null, null, null, null]);
    expect(winRes.winnerSymbol).toBe('X');
    expect(winRes.winLine).toEqual([0, 1, 2]);
    expect(winRes.isDraw).toBe(false);

    const drawRes = evaluateTicTacToe(['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X']);
    expect(drawRes.winnerSymbol).toBeNull();
    expect(drawRes.isDraw).toBe(true);
  });

  it('drops Connect Four tokens from bottom up and detects diagonal 4-in-a-row', () => {
    let grid = createConnectFourState('p1', 'p2').grid;
    // Build a diagonal win for slot 1
    // col 0 row 5 = 1
    grid = dropConnectFourToken(grid, 0, 1)!.nextGrid;
    // col 1: row 5 = 2, row 4 = 1
    grid = dropConnectFourToken(grid, 1, 2)!.nextGrid;
    grid = dropConnectFourToken(grid, 1, 1)!.nextGrid;
    // col 2: row 5 = 2, row 4 = 2, row 3 = 1
    grid = dropConnectFourToken(grid, 2, 2)!.nextGrid;
    grid = dropConnectFourToken(grid, 2, 2)!.nextGrid;
    grid = dropConnectFourToken(grid, 2, 1)!.nextGrid;
    // col 3: row 5,4,3 = 2, row 2 = 1
    grid = dropConnectFourToken(grid, 3, 2)!.nextGrid;
    grid = dropConnectFourToken(grid, 3, 2)!.nextGrid;
    grid = dropConnectFourToken(grid, 3, 2)!.nextGrid;
    grid = dropConnectFourToken(grid, 3, 1)!.nextGrid;

    const result = evaluateConnectFour(grid);
    expect(result.winnerSlot).toBe(1);
    expect(result.winCells).toHaveLength(4);
  });

  it('resolves Rock Paper Scissors rounds correctly', () => {
    const init = createRpsState('a', 'b');
    expect(init.targetWins).toBe(3);
    expect(resolveRpsRound('a', 'rock', 'b', 'scissors')).toBe('a');
    expect(resolveRpsRound('a', 'paper', 'b', 'scissors')).toBe('b');
    expect(resolveRpsRound('a', 'rock', 'b', 'rock')).toBe('draw');
  });

  it('tracks Word Guess letters, mistakes, win and loss states', () => {
    let ws = createWordGuessState(0, { word: 'CAFE', hint: 'Cozy spot', setterId: 'p1' });
    ws = applyWordLetterGuess(ws, 'C', 'p2');
    ws = applyWordLetterGuess(ws, 'A', 'p2');
    ws = applyWordLetterGuess(ws, 'Z', 'p2'); // wrong 1
    expect(ws.wrongLetters).toEqual(['Z']);
    expect(ws.outcome).toBe('playing');

    ws = applyWordLetterGuess(ws, 'F', 'p2');
    ws = applyWordLetterGuess(ws, 'E', 'p2');
    expect(ws.outcome).toBe('won');
  });

  it('creates balanced 16-card Memory Match deck with 8 pairs', () => {
    const mm = createMemoryMatchState('p1', 'p2', 42);
    expect(mm.cards).toHaveLength(16);
    const counts = new Map<string, number>();
    mm.cards.forEach((c) => counts.set(c.symbolId, (counts.get(c.symbolId) ?? 0) + 1));
    expect(counts.size).toBe(8);
    counts.forEach((v) => expect(v).toBe(2));
  });

  it('initializes all 15 arcade games and detects bot players', () => {
    expect(MINI_GAMES_META).toHaveLength(15);
    expect(COOKING_RECIPES).toHaveLength(7);
    expect(isBotPlayer('barista_bot')).toBe(true);
    expect(isBotPlayer('user_123')).toBe(false);

    for (const meta of MINI_GAMES_META) {
      const state = createInitialGameState(meta.id, 'p1', 'p2', { triviaQuestionIds: ['q1'], seed: 7 });
      expect(state).toBeDefined();
      expect(Object.keys(state).length).toBeGreaterThan(0);
    }
  });

  it('evaluates Bowling strikes, Dots & Boxes captures, Fishing catches, Claw grabs, and Battleship fleets', () => {
    const bowl = calculateBowlingRollPins(Array(10).fill(true), 0, 1);
    expect(bowl.knocked).toBeGreaterThanOrEqual(8);

    let dab = createDotsAndBoxesState('p1', 'p2');
    dab = applyDotsAndBoxesMove(dab, 'h', 0, 0, 'p1').nextState;
    dab = applyDotsAndBoxesMove(dab, 'h', 1, 0, 'p1').nextState;
    dab = applyDotsAndBoxesMove(dab, 'v', 0, 0, 'p1').nextState;
    const closing = applyDotsAndBoxesMove(dab, 'v', 0, 1, 'p1');
    expect(closing.valid).toBe(true);
    expect(closing.closedCount).toBe(1);
    expect(closing.nextState.boxCounts.p1).toBe(1);

    const catchItem = rollFishCatch(0.95, 123);
    expect(catchItem.weightKg).toBeGreaterThan(0);
    expect(catchItem.points).toBeGreaterThan(0);

    const grab = evaluateClawGrab(PLUSHIES_CATALOG[0].xPct, []);
    expect(grab?.id).toBe(PLUSHIES_CATALOG[0].id);
    expect(evaluateClawGrab(PLUSHIES_CATALOG[0].xPct, [PLUSHIES_CATALOG[0].id])).not.toEqual(grab);

    const fleet = autoPlaceBattleshipFleet(42);
    expect(fleet).toHaveLength(7);
    expect(new Set(fleet).size).toBe(7);
  });
});
