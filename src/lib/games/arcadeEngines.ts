import { COOKING_RECIPES } from '../../data/catalog';

export function isBotPlayer(playerId: string): boolean {
  return playerId === 'barista_bot' || playerId.startsWith('bot-');
}

// ----------------------------------------------------------------------------
// 7. Midnight Bowling (5 Frames)
// ----------------------------------------------------------------------------
export interface BowlingFrame {
  rolls: number[];
  score: number;
}

export interface BowlingState {
  frames: Record<string, BowlingFrame[]>;
  standingPins: boolean[]; // 10 pins
  currentFrame: number; // 0..4
  ballInFrame: 1 | 2;
  finished: boolean;
}

export function createBowlingState(p1: string, p2: string): BowlingState {
  return {
    frames: { [p1]: [], [p2]: [] },
    standingPins: Array(10).fill(true),
    currentFrame: 0,
    ballInFrame: 1,
    finished: false,
  };
}

export function calculateBowlingRollPins(standing: boolean[], aimOffset: number, powerPct: number): {
  nextStanding: boolean[];
  knocked: number;
} {
  // aimOffset: -1..1 (0 is dead center pocket), powerPct: 0.2..1
  const accuracy = Math.max(0.15, 1 - Math.abs(aimOffset) * 0.72);
  const impact = accuracy * Math.max(0.35, Math.min(1, powerPct));
  const nextStanding = [...standing];
  let knocked = 0;

  for (let i = 0; i < 10; i++) {
    if (!nextStanding[i]) continue;
    // Slight deterministic geometric spread across pins 0..9
    const pinBias = 1 - Math.abs((i % 4) - 1.5 - aimOffset * 1.6) * 0.14;
    const hitChance = impact * pinBias;
    if (hitChance >= 0.46) {
      nextStanding[i] = false;
      knocked += 1;
    }
  }
  if (knocked === 0 && impact > 0.3) {
    const firstUp = nextStanding.findIndex(Boolean);
    if (firstUp !== -1) {
      nextStanding[firstUp] = false;
      knocked = 1;
    }
  }
  return { nextStanding, knocked };
}

// ----------------------------------------------------------------------------
// 8. Rhythm Battle (4-lane synchronized lo-fi chart)
// ----------------------------------------------------------------------------
export interface RhythmNote {
  id: number;
  lane: 0 | 1 | 2 | 3;
  beatMs: number;
}

export interface RhythmPlayerResult {
  score: number;
  maxCombo: number;
  perfects: number;
  goods: number;
  misses: number;
  finished: boolean;
}

export interface RhythmBattleState {
  notes: RhythmNote[];
  results: Record<string, RhythmPlayerResult>;
}

export function createRhythmBattleState(p1: string, p2: string, seed = 42): RhythmBattleState {
  let s = seed >>> 0;
  const notes: RhythmNote[] = [];
  for (let i = 0; i < 24; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const lane = (s % 4) as 0 | 1 | 2 | 3;
    notes.push({
      id: i,
      lane,
      beatMs: 1100 + i * 520,
    });
  }
  return {
    notes,
    results: {
      [p1]: { score: 0, maxCombo: 0, perfects: 0, goods: 0, misses: 0, finished: false },
      [p2]: { score: 0, maxCombo: 0, perfects: 0, goods: 0, misses: 0, finished: false },
    },
  };
}

// ----------------------------------------------------------------------------
// 9. Cook Together (Cooperative 7-recipe kitchen)
// ----------------------------------------------------------------------------
export interface CookTogetherState {
  recipeId: string;
  gatheredIngredients: string[];
  completedSteps: number;
  qualityScore: number;
  contributions: Record<string, number>;
  finished: boolean;
}

export function createCookTogetherState(p1: string, p2: string, recipeId = 'pizza'): CookTogetherState {
  const valid = COOKING_RECIPES.some((r) => r.id === recipeId) ? recipeId : 'pizza';
  return {
    recipeId: valid,
    gatheredIngredients: [],
    completedSteps: 0,
    qualityScore: 80,
    contributions: { [p1]: 0, [p2]: 0 },
    finished: false,
  };
}

// ----------------------------------------------------------------------------
// 10. Moonlit Pond Fishing
// ----------------------------------------------------------------------------
export interface FishSpeciesDef {
  id: string;
  name: string;
  emoji: string;
  points: number;
  rare?: boolean;
  minWeight: number;
  maxWeight: number;
}

export const FISH_CATALOG: FishSpeciesDef[] = [
  { id: 'golden_koi', name: 'Golden Koi', emoji: '🐠', points: 25, minWeight: 1.2, maxWeight: 3.1 },
  { id: 'midnight_loach', name: 'Midnight Loach', emoji: '🐟', points: 15, minWeight: 0.5, maxWeight: 1.4 },
  { id: 'starlight_betta', name: 'Starlight Betta', emoji: '🐡', points: 22, minWeight: 0.3, maxWeight: 0.9 },
  { id: 'lotus_carp', name: 'Lotus Carp', emoji: '🎏', points: 20, minWeight: 1.8, maxWeight: 4.5 },
  { id: 'lantern_jelly', name: 'Lantern Glowfish', emoji: '✨', points: 35, rare: true, minWeight: 0.4, maxWeight: 1.2 },
  { id: 'crescent_pearl', name: 'Crescent Pearl Shell', emoji: '🦪', points: 40, rare: true, minWeight: 0.8, maxWeight: 1.6 },
  { id: 'moonbeam_sturgeon', name: 'Moonbeam Sturgeon', emoji: '🦈', points: 50, rare: true, minWeight: 4.2, maxWeight: 8.5 },
];

export interface FishCatch {
  fishId: string;
  fishName: string;
  emoji: string;
  weightKg: number;
  points: number;
  rare?: boolean;
}

export interface FishingGameState {
  maxCastsEach: number;
  catches: Record<string, FishCatch[]>;
  castsDone: Record<string, number>;
  finished: boolean;
}

export function createFishingState(p1: string, p2: string): FishingGameState {
  return {
    maxCastsEach: 4,
    catches: { [p1]: [], [p2]: [] },
    castsDone: { [p1]: 0, [p2]: 0 },
    finished: false,
  };
}

export function rollFishCatch(precision: number, seed = Date.now()): FishCatch {
  // precision: 0..1 from timing reel bar
  const roll = Math.abs(Math.sin(seed * 0.017) * 10000) % 1;
  const rarePool = FISH_CATALOG.filter((f) => f.rare);
  const commonPool = FISH_CATALOG.filter((f) => !f.rare);
  const chosenPool = precision > 0.78 && roll > 0.35 ? rarePool : commonPool;
  const species = chosenPool[Math.floor((roll * chosenPool.length) % chosenPool.length)];
  const weight = Number(
    (species.minWeight + precision * (species.maxWeight - species.minWeight)).toFixed(2)
  );
  return {
    fishId: species.id,
    fishName: species.name,
    emoji: species.emoji,
    weightKg: weight,
    points: species.points + Math.round(precision * 10),
    rare: species.rare,
  };
}

// ----------------------------------------------------------------------------
// 11. Espresso Kart Racing (3-lap best-time time trial)
// ----------------------------------------------------------------------------
export interface KartResult {
  finishMs: number;
  boostsHit: number;
  finished: boolean;
}

export interface KartRacingState {
  laps: number;
  results: Record<string, KartResult>;
}

export function createKartRacingState(p1: string, p2: string): KartRacingState {
  return {
    laps: 3,
    results: {
      [p1]: { finishMs: 0, boostsHit: 0, finished: false },
      [p2]: { finishMs: 0, boostsHit: 0, finished: false },
    },
  };
}

// ----------------------------------------------------------------------------
// 12. Cozy Claw Machine (Plushies Shelf)
// ----------------------------------------------------------------------------
export interface PlushieDef {
  id: string;
  name: string;
  emoji: string;
  xPct: number;
}

export const PLUSHIES_CATALOG: PlushieDef[] = [
  { id: 'espresso_bear', name: 'Espresso Bear', emoji: '🧸', xPct: 14 },
  { id: 'mochi_kitty', name: 'Mochi Kitty', emoji: '🐱', xPct: 26 },
  { id: 'croissant_bunny', name: 'Croissant Bunny', emoji: '🐰', xPct: 38 },
  { id: 'moon_owl', name: 'Moonlight Owl', emoji: '🦉', xPct: 50 },
  { id: 'matcha_frog', name: 'Matcha Frog', emoji: '🐸', xPct: 62 },
  { id: 'cinnamon_fox', name: 'Cinnamon Fox', emoji: '🦊', xPct: 74 },
  { id: 'star_duck', name: 'Starlight Duck', emoji: '🐥', xPct: 86 },
];

export interface ClawMachineState {
  maxAttemptsEach: number;
  attemptsUsed: Record<string, number>;
  wonPlushies: Record<string, string[]>;
  claimedIds: string[];
  finished: boolean;
}

export function createClawMachineState(p1: string, p2: string): ClawMachineState {
  return {
    maxAttemptsEach: 3,
    attemptsUsed: { [p1]: 0, [p2]: 0 },
    wonPlushies: { [p1]: [], [p2]: [] },
    claimedIds: [],
    finished: false,
  };
}

export function evaluateClawGrab(clawXPct: number, claimedIds: string[]): PlushieDef | null {
  const claimed = new Set(claimedIds);
  let closest: PlushieDef | null = null;
  let minDiff = 999;
  for (const plushie of PLUSHIES_CATALOG) {
    if (claimed.has(plushie.id)) continue;
    const diff = Math.abs(plushie.xPct - clawXPct);
    if (diff < minDiff) {
      minDiff = diff;
      closest = plushie;
    }
  }
  return closest && minDiff <= 8.5 ? closest : null;
}

// ----------------------------------------------------------------------------
// 13. Café Pictionary (4-round live canvas drawing + guessing)
// ----------------------------------------------------------------------------
export interface PictionaryStroke {
  color: string;
  size: number;
  points: Array<{ x: number; y: number }>;
}

export const PICTIONARY_PROMPTS = [
  'CAPPUCCINO',
  'RAINBOW',
  'FIREPLACE',
  'LANTERN',
  'STARLIGHT',
  'CROISSANT',
  'GUITAR',
  'KITTEN',
  'TRAIN',
  'UMBRELLA',
  'SUNSET',
  'CUPCAKE',
];

export interface PictionaryState {
  round: number; // 1..4
  maxRounds: number;
  drawerId: string;
  word: string;
  strokes: PictionaryStroke[];
  guesses: Array<{ by: string; text: string; correct: boolean }>;
  revealedLetters: number;
  finished: boolean;
}

export function createPictionaryState(p1: string, _p2: string, seed = 0): PictionaryState {
  const word = PICTIONARY_PROMPTS[Math.abs(seed) % PICTIONARY_PROMPTS.length];
  return {
    round: 1,
    maxRounds: 4,
    drawerId: p1,
    word,
    strokes: [],
    guesses: [],
    revealedLetters: 1,
    finished: false,
  };
}

// ----------------------------------------------------------------------------
// 14. Dots & Boxes (4x4 boxes = 5x5 dots)
// ----------------------------------------------------------------------------
export interface DotsAndBoxesState {
  gridBoxes: 4;
  // hEdges: 5 rows x 4 cols = 20 edges; vEdges: 4 rows x 5 cols = 20 edges; boxes: 4x4 = 16
  hEdges: Array<string | null>;
  vEdges: Array<string | null>;
  boxes: Array<string | null>;
  boxCounts: Record<string, number>;
  finished: boolean;
}

export function createDotsAndBoxesState(p1: string, p2: string): DotsAndBoxesState {
  return {
    gridBoxes: 4,
    hEdges: Array(20).fill(null),
    vEdges: Array(20).fill(null),
    boxes: Array(16).fill(null),
    boxCounts: { [p1]: 0, [p2]: 0 },
    finished: false,
  };
}

export function applyDotsAndBoxesMove(
  state: DotsAndBoxesState,
  kind: 'h' | 'v',
  row: number,
  col: number,
  playerId: string
): { nextState: DotsAndBoxesState; closedCount: number; valid: boolean } {
  const n = state.gridBoxes; // 4
  const hEdges = [...state.hEdges];
  const vEdges = [...state.vEdges];
  const boxes = [...state.boxes];
  const boxCounts = { ...state.boxCounts };

  if (kind === 'h') {
    const idx = row * n + col;
    if (hEdges[idx] !== null) return { nextState: state, closedCount: 0, valid: false };
    hEdges[idx] = playerId;
  } else {
    const idx = row * (n + 1) + col;
    if (vEdges[idx] !== null) return { nextState: state, closedCount: 0, valid: false };
    vEdges[idx] = playerId;
  }

  let closedCount = 0;
  for (let br = 0; br < n; br++) {
    for (let bc = 0; bc < n; bc++) {
      const bIdx = br * n + bc;
      if (boxes[bIdx] !== null) continue;
      const top = hEdges[br * n + bc] !== null;
      const bottom = hEdges[(br + 1) * n + bc] !== null;
      const left = vEdges[br * (n + 1) + bc] !== null;
      const right = vEdges[br * (n + 1) + (bc + 1)] !== null;
      if (top && bottom && left && right) {
        boxes[bIdx] = playerId;
        boxCounts[playerId] = (boxCounts[playerId] ?? 0) + 1;
        closedCount += 1;
      }
    }
  }

  const finished = boxes.every((b) => b !== null);
  return {
    valid: true,
    closedCount,
    nextState: {
      ...state,
      hEdges,
      vEdges,
      boxes,
      boxCounts,
      finished,
    },
  };
}

// ----------------------------------------------------------------------------
// 15. Starlight Battleship (6x6 Sea, 3 Ships: lengths 3, 2, 2 = 7 cells)
// ----------------------------------------------------------------------------
export const BATTLESHIP_SHIP_LENGTHS = [3, 2, 2];

export interface BattleshipState {
  gridSize: 6;
  phase: 'setup' | 'battle' | 'finished';
  ships: Record<string, number[]>; // occupied cell indices (0..35)
  ready: Record<string, boolean>;
  shotsBy: Record<string, number[]>; // cell indices fired into opponent's sea
  hitsOn: Record<string, number[]>;
}

export function autoPlaceBattleshipFleet(seed = 1): number[] {
  let s = Math.abs(seed) + 7;
  const occupied = new Set<number>();
  for (const len of BATTLESHIP_SHIP_LENGTHS) {
    for (let attempt = 0; attempt < 80; attempt++) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const horizontal = s % 2 === 0;
      const r = horizontal ? (s >> 3) % 6 : (s >> 3) % (6 - len + 1);
      const c = horizontal ? (s >> 7) % (6 - len + 1) : (s >> 7) % 6;
      const cells: number[] = [];
      let conflict = false;
      for (let k = 0; k < len; k++) {
        const cr = horizontal ? r : r + k;
        const cc = horizontal ? c + k : c;
        const idx = cr * 6 + cc;
        if (occupied.has(idx)) {
          conflict = true;
          break;
        }
        cells.push(idx);
      }
      if (!conflict) {
        cells.forEach((cell) => occupied.add(cell));
        break;
      }
    }
  }
  return Array.from(occupied);
}

export function createBattleshipState(p1: string, p2: string): BattleshipState {
  return {
    gridSize: 6,
    phase: 'setup',
    ships: { [p1]: [], [p2]: [] },
    ready: { [p1]: false, [p2]: false },
    shotsBy: { [p1]: [], [p2]: [] },
    hitsOn: { [p1]: [], [p2]: [] },
  };
}
