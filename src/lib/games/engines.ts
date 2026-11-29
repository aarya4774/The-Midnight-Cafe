import type { MiniGameType } from '../../types/cafe';
import {
  createBattleshipState,
  createBowlingState,
  createClawMachineState,
  createCookTogetherState,
  createDotsAndBoxesState,
  createFishingState,
  createKartRacingState,
  createPictionaryState,
  createRhythmBattleState,
} from './arcadeEngines';

export * from './arcadeEngines';

// ----------------------------------------------------------------------------
// 1. Tic-Tac-Toe
// ----------------------------------------------------------------------------
export type TttCell = 'X' | 'O' | null;

export interface TicTacToeState {
  board: TttCell[];
  symbols: Record<string, 'X' | 'O'>;
  winLine: number[] | null;
  isDraw: boolean;
}

const TTT_WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function createTicTacToeState(player1Id: string, player2Id: string): TicTacToeState {
  return {
    board: Array(9).fill(null),
    symbols: { [player1Id]: 'X', [player2Id]: 'O' },
    winLine: null,
    isDraw: false,
  };
}

export function evaluateTicTacToe(board: TttCell[]): { winnerSymbol: 'X' | 'O' | null; winLine: number[] | null; isDraw: boolean } {
  for (const line of TTT_WIN_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winnerSymbol: board[a], winLine: line, isDraw: false };
    }
  }
  const isDraw = board.every((cell) => cell !== null);
  return { winnerSymbol: null, winLine: null, isDraw };
}

// ----------------------------------------------------------------------------
// 2. Connect Four (7 cols x 6 rows)
// ----------------------------------------------------------------------------
export const C4_ROWS = 6;
export const C4_COLS = 7;

export type C4Cell = 0 | 1 | 2; // 1 = player1, 2 = player2

export interface ConnectFourState {
  grid: C4Cell[][]; // [row][col], row 0 is top
  playerSlots: Record<string, 1 | 2>;
  winCells: [number, number][] | null;
  isDraw: boolean;
  lastMove: [number, number] | null;
}

export function createConnectFourState(player1Id: string, player2Id: string): ConnectFourState {
  return {
    grid: Array.from({ length: C4_ROWS }, () => Array<C4Cell>(C4_COLS).fill(0)),
    playerSlots: { [player1Id]: 1, [player2Id]: 2 },
    winCells: null,
    isDraw: false,
    lastMove: null,
  };
}

export function dropConnectFourToken(
  grid: C4Cell[][],
  col: number,
  slot: 1 | 2
): { nextGrid: C4Cell[][]; row: number } | null {
  if (col < 0 || col >= C4_COLS) return null;
  for (let r = C4_ROWS - 1; r >= 0; r--) {
    if (grid[r][col] === 0) {
      const nextGrid = grid.map((rowArr) => [...rowArr]);
      nextGrid[r][col] = slot;
      return { nextGrid, row: r };
    }
  }
  return null;
}

export function evaluateConnectFour(grid: C4Cell[][]): {
  winnerSlot: 1 | 2 | null;
  winCells: [number, number][] | null;
  isDraw: boolean;
} {
  const dirs: [number, number][] = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let r = 0; r < C4_ROWS; r++) {
    for (let c = 0; c < C4_COLS; c++) {
      const slot = grid[r][c];
      if (slot === 0) continue;
      for (const [dr, dc] of dirs) {
        const cells: [number, number][] = [[r, c]];
        for (let k = 1; k < 4; k++) {
          const nr = r + dr * k;
          const nc = c + dc * k;
          if (nr < 0 || nr >= C4_ROWS || nc < 0 || nc >= C4_COLS || grid[nr][nc] !== slot) break;
          cells.push([nr, nc]);
        }
        if (cells.length === 4) {
          return { winnerSlot: slot, winCells: cells, isDraw: false };
        }
      }
    }
  }
  const isDraw = grid[0].every((cell) => cell !== 0);
  return { winnerSlot: null, winCells: null, isDraw };
}

// ----------------------------------------------------------------------------
// 3. Rock Paper Scissors
// ----------------------------------------------------------------------------
export type RpsChoice = 'rock' | 'paper' | 'scissors';

export interface RpsState {
  round: number;
  choices: Record<string, RpsChoice | null>;
  roundWinners: Array<{ round: number; winnerId: string | 'draw'; choices: Record<string, RpsChoice> }>;
  matchScores: Record<string, number>;
  targetWins: number;
}

export function createRpsState(player1Id: string, player2Id: string): RpsState {
  return {
    round: 1,
    choices: { [player1Id]: null, [player2Id]: null },
    roundWinners: [],
    matchScores: { [player1Id]: 0, [player2Id]: 0 },
    targetWins: 3,
  };
}

export function resolveRpsRound(
  p1Id: string,
  c1: RpsChoice,
  p2Id: string,
  c2: RpsChoice
): string | 'draw' {
  if (c1 === c2) return 'draw';
  if (
    (c1 === 'rock' && c2 === 'scissors') ||
    (c1 === 'paper' && c2 === 'rock') ||
    (c1 === 'scissors' && c2 === 'paper')
  ) {
    return p1Id;
  }
  return p2Id;
}

// ----------------------------------------------------------------------------
// 4. Word Guessing (Co-op or Partner-Secret Cozy Wordle/Hangman hybrid)
// ----------------------------------------------------------------------------
export const COZY_WORDS_POOL: Array<{ word: string; hint: string }> = [
  { word: 'MOCHA', hint: 'Chocolate meets espresso in a warm mug' },
  { word: 'STARLIGHT', hint: 'Shining gently above the terrace' },
  { word: 'CROISSANT', hint: 'Flaky golden pastry beside your coffee' },
  { word: 'MIDNIGHT', hint: 'The quiet hour our little café comes alive' },
  { word: 'RAINDROP', hint: 'Sliding down the glass windowpane' },
  { word: 'FIREPLACE', hint: 'Crackling amber warmth inside the room' },
  { word: 'LANTERN', hint: 'Soft glowing light on our terrace table' },
  { word: 'CINNAMON', hint: 'Cozy spice dusted onto hot foam' },
  { word: 'POLAROID', hint: 'Instant snapshot pinned to our Memories Wall' },
  { word: 'SWEETHEART', hint: 'Someone special waiting across the miles' },
];

export interface WordGuessState {
  secretWord: string;
  hint: string;
  setterId: string | null; // null = random shared co-op word
  guessedLetters: string[];
  wrongLetters: string[];
  maxMistakes: number;
  outcome: 'playing' | 'won' | 'lost';
  lastGuesserId: string | null;
}

export function createWordGuessState(seedOffset = 0, customWord?: { word: string; hint: string; setterId: string }): WordGuessState {
  if (customWord) {
    const clean = customWord.word.toUpperCase().replace(/[^A-Z]/g, '');
    return {
      secretWord: clean || 'COFFEE',
      hint: customWord.hint || 'A secret word from your partner',
      setterId: customWord.setterId,
      guessedLetters: [],
      wrongLetters: [],
      maxMistakes: 6,
      outcome: 'playing',
      lastGuesserId: null,
    };
  }
  const pick = COZY_WORDS_POOL[Math.abs(seedOffset) % COZY_WORDS_POOL.length];
  return {
    secretWord: pick.word,
    hint: pick.hint,
    setterId: null,
    guessedLetters: [],
    wrongLetters: [],
    maxMistakes: 6,
    outcome: 'playing',
    lastGuesserId: null,
  };
}

export function applyWordLetterGuess(
  state: WordGuessState,
  letter: string,
  guesserId: string
): WordGuessState {
  const ch = letter.toUpperCase();
  if (state.outcome !== 'playing' || state.guessedLetters.includes(ch) || !/^[A-Z]$/.test(ch)) {
    return state;
  }
  const guessedLetters = [...state.guessedLetters, ch];
  const isHit = state.secretWord.includes(ch);
  const wrongLetters = isHit ? state.wrongLetters : [...state.wrongLetters, ch];

  const allRevealed = state.secretWord.split('').every((c) => guessedLetters.includes(c));
  const outcome: WordGuessState['outcome'] = allRevealed
    ? 'won'
    : wrongLetters.length >= state.maxMistakes
      ? 'lost'
      : 'playing';

  return {
    ...state,
    guessedLetters,
    wrongLetters,
    outcome,
    lastGuesserId: guesserId,
  };
}

// ----------------------------------------------------------------------------
// 5. Memory Matching (16 cards = 8 cozy pairs)
// ----------------------------------------------------------------------------
export const MEMORY_SYMBOLS = [
  { id: 'coffee', emoji: '☕', label: 'Espresso' },
  { id: 'croissant', emoji: '🥐', label: 'Croissant' },
  { id: 'moon', emoji: '🌙', label: 'Crescent Moon' },
  { id: 'candle', emoji: '🕯️', label: 'Candle' },
  { id: 'vinyl', emoji: '💿', label: 'Vinyl' },
  { id: 'rose', emoji: '🌹', label: 'Rose' },
  { id: 'cat', emoji: '🐈', label: 'Café Cat' },
  { id: 'rain', emoji: '☔', label: 'Rainy Night' },
];

export interface MemoryCard {
  index: number;
  symbolId: string;
  emoji: string;
  matchedBy: string | null;
}

export interface MemoryMatchState {
  cards: MemoryCard[];
  flippedIndices: number[];
  pairCounts: Record<string, number>;
  mismatchPending: boolean;
}

export function createMemoryMatchState(player1Id: string, player2Id: string, seed = Date.now()): MemoryMatchState {
  const deck = [...MEMORY_SYMBOLS, ...MEMORY_SYMBOLS];
  // Deterministic Fisher-Yates shuffle
  let s = seed >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  return {
    cards: deck.map((sym, index) => ({
      index,
      symbolId: sym.id,
      emoji: sym.emoji,
      matchedBy: null,
    })),
    flippedIndices: [],
    pairCounts: { [player1Id]: 0, [player2Id]: 0 },
    mismatchPending: false,
  };
}

// ----------------------------------------------------------------------------
// 6. Couple Trivia
// ----------------------------------------------------------------------------
export interface TriviaRoundState {
  questionIds: string[];
  currentIndex: number;
  answers: Record<string, Record<number, number>>; // userId -> { questionIdx: optionIndex }
  matchCount: number;
  totalQuestions: number;
  finished: boolean;
}

export function createInitialGameState(
  gameType: MiniGameType,
  player1Id: string,
  player2Id: string,
  extra?: { triviaQuestionIds?: string[]; seed?: number; recipeId?: string }
): Record<string, unknown> {
  switch (gameType) {
    case 'tic_tac_toe':
      return createTicTacToeState(player1Id, player2Id) as unknown as Record<string, unknown>;
    case 'connect_four':
      return createConnectFourState(player1Id, player2Id) as unknown as Record<string, unknown>;
    case 'rock_paper_scissors':
      return createRpsState(player1Id, player2Id) as unknown as Record<string, unknown>;
    case 'word_guess':
      return createWordGuessState(extra?.seed ?? Math.floor(Date.now() / 1000)) as unknown as Record<string, unknown>;
    case 'memory_match':
      return createMemoryMatchState(player1Id, player2Id, extra?.seed ?? Date.now()) as unknown as Record<string, unknown>;
    case 'couple_trivia': {
      const qIds = extra?.triviaQuestionIds ?? [];
      const triviaState: TriviaRoundState = {
        questionIds: qIds,
        currentIndex: 0,
        answers: { [player1Id]: {}, [player2Id]: {} },
        matchCount: 0,
        totalQuestions: qIds.length,
        finished: qIds.length === 0,
      };
      return triviaState as unknown as Record<string, unknown>;
    }
    case 'bowling':
      return createBowlingState(player1Id, player2Id) as unknown as Record<string, unknown>;
    case 'rhythm_battle':
      return createRhythmBattleState(player1Id, player2Id, extra?.seed ?? 42) as unknown as Record<string, unknown>;
    case 'cook_together':
      return createCookTogetherState(player1Id, player2Id, extra?.recipeId ?? 'pizza') as unknown as Record<string, unknown>;
    case 'fishing':
      return createFishingState(player1Id, player2Id) as unknown as Record<string, unknown>;
    case 'kart_racing':
      return createKartRacingState(player1Id, player2Id) as unknown as Record<string, unknown>;
    case 'claw_machine':
      return createClawMachineState(player1Id, player2Id) as unknown as Record<string, unknown>;
    case 'pictionary':
      return createPictionaryState(player1Id, player2Id, extra?.seed ?? Math.floor(Date.now() / 1000)) as unknown as Record<string, unknown>;
    case 'dots_and_boxes':
      return createDotsAndBoxesState(player1Id, player2Id) as unknown as Record<string, unknown>;
    case 'battleship':
      return createBattleshipState(player1Id, player2Id) as unknown as Record<string, unknown>;
  }
}
