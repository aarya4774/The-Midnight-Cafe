import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, ChefHat, Lock, RotateCcw, Sparkles } from 'lucide-react';
import { COOKING_RECIPES } from '../../data/catalog';
import { createCookTogetherState, type CookTogetherState } from '../../lib/games/engines';
import { soundManager } from '../../lib/audio/soundManager';
import type { GameSession, UserProfile } from '../../types/cafe';

interface Props {
  session: GameSession;
  me: UserProfile;
  partner: UserProfile;
  unlockedRecipes?: string[];
  onUnlockRecipe?: (recipeId: string, cost: number) => Promise<void>;
  onUpdate: (patch: Partial<Pick<GameSession, 'status' | 'currentTurn' | 'state' | 'winnerId' | 'scores'>>) => Promise<void>;
  onWinBeans: (beans: number) => void;
}

export function CookTogetherGame({
  session,
  me,
  partner,
  unlockedRecipes = ['pizza', 'pasta', 'pancakes'],
  onUnlockRecipe,
  onUpdate,
  onWinBeans,
}: Props) {
  const raw = session.state as unknown as Partial<CookTogetherState>;
  const state: CookTogetherState = {
    recipeId: raw.recipeId ?? 'pizza',
    gatheredIngredients: raw.gatheredIngredients ?? [],
    completedSteps: raw.completedSteps ?? 0,
    qualityScore: raw.qualityScore ?? 85,
    contributions: raw.contributions ?? { [me.id]: 0, [partner.id]: 0 },
    finished: Boolean(raw.finished),
  };

  const recipe = COOKING_RECIPES.find((r) => r.id === state.recipeId) ?? COOKING_RECIPES[0];
  const allGathered = recipe.ingredients.every((ing) => state.gatheredIngredients.includes(ing));
  const [heatBar, setHeatBar] = useState(50);

  const selectRecipe = async (id: string) => {
    soundManager.playClick();
    const fresh = createCookTogetherState(me.id, partner.id, id);
    await onUpdate({
      state: fresh as unknown as Record<string, unknown>,
      status: 'active',
      winnerId: null,
    });
  };

  const gatherIngredient = async (ing: string) => {
    if (state.gatheredIngredients.includes(ing) || state.finished) return;
    soundManager.playClick();
    const nextIngs = [...state.gatheredIngredients, ing];
    const nextContrib = {
      ...state.contributions,
      [me.id]: (state.contributions[me.id] ?? 0) + 1,
    };
    await onUpdate({
      state: {
        ...state,
        gatheredIngredients: nextIngs,
        contributions: nextContrib,
      } satisfies CookTogetherState as unknown as Record<string, unknown>,
    });
  };

  const performCookingStep = async () => {
    if (!allGathered || state.finished) return;
    const precisionBonus = heatBar >= 40 && heatBar <= 75 ? 5 : 2;
    const nextCompleted = state.completedSteps + 1;
    const nextQuality = Math.min(100, state.qualityScore + precisionBonus);
    const done = nextCompleted >= recipe.steps.length;

    const nextContrib = {
      ...state.contributions,
      [me.id]: (state.contributions[me.id] ?? 0) + 1,
    };

    if (done) {
      soundManager.playGameWin();
      onWinBeans(recipe.rewardCoins);
    } else {
      soundManager.playChime();
    }

    // Oscillate heat for next step
    setHeatBar(25 + Math.round(Math.random() * 60));

    await onUpdate({
      state: {
        ...state,
        completedSteps: nextCompleted,
        qualityScore: nextQuality,
        contributions: nextContrib,
        finished: done,
      } satisfies CookTogetherState as unknown as Record<string, unknown>,
      status: done ? 'finished' : 'active',
      winnerId: done ? me.id : null,
      scores: {
        [me.id]: (session.scores[me.id] ?? 0) + (done ? recipe.rewardCoins : 4),
        [partner.id]: session.scores[partner.id] ?? 0,
      },
    });
  };

  const handleCookAgain = async () => {
    const fresh = createCookTogetherState(me.id, partner.id, state.recipeId);
    await onUpdate({
      state: fresh as unknown as Record<string, unknown>,
      status: 'active',
      winnerId: null,
    });
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-lg">
      {/* Recipe Picker Ribbon (7 Recipes) */}
      <div className="w-full flex flex-wrap gap-1.5 justify-center">
        {COOKING_RECIPES.map((rec) => {
          const unlocked = unlockedRecipes.includes(rec.id) || rec.unlockCost === 0;
          const active = rec.id === recipe.id;
          return unlocked ? (
            <button
              key={rec.id}
              type="button"
              onClick={() => void selectRecipe(rec.id)}
              className={`px-2.5 py-1.5 rounded-lg text-xs border transition cursor-pointer ${
                active
                  ? 'bg-[#c86d3b] text-[#1a100c] font-bold border-[#ffd875]'
                  : 'bg-[#261712] text-[#e3cbb1] border-[#4b2e21] hover:border-[#f2a65a]'
              }`}
            >
              {rec.emoji} {rec.name.split(' ').slice(-1)[0]}
            </button>
          ) : (
            <button
              key={rec.id}
              type="button"
              disabled={!onUnlockRecipe || me.cozyBeans < rec.unlockCost}
              onClick={() => onUnlockRecipe?.(rec.id, rec.unlockCost)}
              className="px-2.5 py-1.5 rounded-lg text-xs border bg-[#190f0c] border-[#3d251b] text-[#a78b73] hover:text-[#ffd875] flex items-center gap-1 disabled:opacity-50 cursor-pointer"
              title={`Unlock ${rec.name} for ${rec.unlockCost} Café Coins`}
            >
              <Lock className="w-3 h-3" /> {rec.emoji} {rec.unlockCost} 🪙
            </button>
          );
        })}
      </div>

      {/* Cooperative Kitchen Counter */}
      <div className="w-full rounded-2xl bg-[#1b100c] border-2 border-[#754a36] p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ChefHat className="w-5 h-5 text-[#f2a65a]" />
            <div>
              <h4 className="font-semibold text-sm text-[#f5e8da]">
                {recipe.emoji} {recipe.name}
              </h4>
              <p className="text-[11px] text-[#b89b82]">
                Co-op kitchen · Both players can prep & cook steps together
              </p>
            </div>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-[#2e1c14] text-[#ffd875] border border-[#543426]">
            Quality {state.qualityScore}%
          </span>
        </div>

        {/* Phase 1: Pantry Ingredients */}
        <div>
          <p className="text-xs text-[#d6bba2] mb-2 font-medium">
            1. Gather Fresh Ingredients ({state.gatheredIngredients.length}/{recipe.ingredients.length})
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {recipe.ingredients.map((ing) => {
              const picked = state.gatheredIngredients.includes(ing);
              return (
                <button
                  key={ing}
                  type="button"
                  disabled={picked}
                  onClick={() => void gatherIngredient(ing)}
                  className={`py-2 px-2.5 rounded-xl text-xs border flex items-center justify-center gap-1 transition cursor-pointer ${
                    picked
                      ? 'bg-[#2b4030]/60 border-[#7eb088] text-[#b4e0bc]'
                      : 'bg-[#2a1912] border-[#543426] hover:border-[#f2a65a] text-[#f5e8da]'
                  }`}
                >
                  {picked && <Check className="w-3.5 h-3.5" />}
                  {ing}
                </button>
              );
            })}
          </div>
        </div>

        {/* Phase 2: Cooking Steps */}
        <div>
          <p className="text-xs text-[#d6bba2] mb-2 font-medium">
            2. Cook & Plate ({state.completedSteps}/{recipe.steps.length})
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
            {recipe.steps.map((step, idx) => {
              const done = idx < state.completedSteps;
              const current = idx === state.completedSteps && allGathered && !state.finished;
              return (
                <div
                  key={step}
                  className={`p-2 rounded-xl border text-[11px] text-center ${
                    done
                      ? 'bg-[#382319] border-[#7eb088] text-[#b4e0bc]'
                      : current
                        ? 'bg-[#4f2d1d] border-[#ffd875] text-[#ffd875] font-semibold'
                        : 'bg-[#170e0b] border-[#382319] text-[#8d725b]'
                  }`}
                >
                  {done ? '✓ ' : `${idx + 1}. `}
                  {step}
                </div>
              );
            })}
          </div>

          {!state.finished ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] text-[#c4a78e]">
                <span>Skillet Flame Sweet-Spot (40–75%)</span>
                <span>{heatBar}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={95}
                value={heatBar}
                onChange={(e) => setHeatBar(Number(e.target.value))}
                className="w-full accent-[#f2a65a]"
              />
              <button
                type="button"
                disabled={!allGathered}
                onClick={() => void performCookingStep()}
                className="w-full py-2.5 rounded-xl bg-[#f2a65a] hover:bg-[#f7b774] text-[#1a100c] font-bold text-xs disabled:opacity-40 cursor-pointer"
              >
                {allGathered
                  ? `Execute Step: ${recipe.steps[state.completedSteps]}`
                  : 'Gather all 4 ingredients first'}
              </button>
            </div>
          ) : (
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="rounded-xl bg-[#2a1d14] border border-[#ffd875] p-3 text-center space-y-2"
            >
              <p className="text-sm font-semibold text-[#ffd875] flex items-center justify-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                Served Fresh {recipe.emoji} {recipe.name}! (+{recipe.rewardCoins} 🪙)
              </p>
              <p className="text-[11px] text-[#d6bba2]">
                {me.displayName}: {state.contributions[me.id] ?? 0} actions · {partner.displayName}:{' '}
                {state.contributions[partner.id] ?? 0} actions
              </p>
              <button
                type="button"
                onClick={() => void handleCookAgain()}
                className="px-4 py-1.5 rounded-lg bg-[#f2a65a] text-[#1a100c] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Cook Another Batch
              </button>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
