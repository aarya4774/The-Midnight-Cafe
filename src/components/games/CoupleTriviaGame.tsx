import { useState } from 'react';
import { Plus, Heart, ArrowRight, RotateCcw } from 'lucide-react';
import type { TriviaRoundState } from '../../lib/games/engines';
import { soundManager } from '../../lib/audio/soundManager';
import type { GameSession, TriviaQuestion, UserProfile } from '../../types/cafe';

interface Props {
  session: GameSession;
  me: UserProfile;
  partner: UserProfile;
  questions: TriviaQuestion[];
  onUpdate: (patch: Partial<Pick<GameSession, 'status' | 'currentTurn' | 'state' | 'winnerId' | 'scores'>>) => Promise<void>;
  onAddCustomQuestion: (q: { question: string; options: string[]; category: string }) => Promise<void>;
  onWinBeans: (beans: number) => void;
}

export function CoupleTriviaGame({
  session,
  me,
  partner,
  questions,
  onUpdate,
  onAddCustomQuestion,
  onWinBeans,
}: Props) {
  const state = session.state as unknown as TriviaRoundState;
  const [showAddForm, setShowAddForm] = useState(false);
  const [newQuestion, setNewQuestion] = useState('');
  const [opt1, setOpt1] = useState('');
  const [opt2, setOpt2] = useState('');
  const [opt3, setOpt3] = useState('');
  const [opt4, setOpt4] = useState('');

  const activeQuestionId = state.questionIds[state.currentIndex];
  const currentQ = questions.find((q) => q.id === activeQuestionId) ?? questions[state.currentIndex];
  const myPick = state.answers?.[me.id]?.[state.currentIndex];
  const partnerPick = state.answers?.[partner.id]?.[state.currentIndex];
  const bothAnswered = myPick !== undefined && partnerPick !== undefined;
  const finished = session.status === 'finished' || state.finished || !currentQ;

  const handleSelectOption = async (optIdx: number) => {
    if (finished || myPick !== undefined) return;
    soundManager.playClick();

    const myAnswers = { ...(state.answers?.[me.id] ?? {}), [state.currentIndex]: optIdx };
    const nextAnswers = { ...state.answers, [me.id]: myAnswers };
    const pPick = nextAnswers[partner.id]?.[state.currentIndex];

    let nextMatches = state.matchCount;
    if (pPick !== undefined && pPick === optIdx) {
      nextMatches += 1;
      soundManager.playChime();
    }

    await onUpdate({
      state: {
        ...state,
        answers: nextAnswers,
        matchCount: nextMatches,
      } as unknown as Record<string, unknown>,
    });
  };

  const handleNextQuestion = async () => {
    soundManager.playClick();
    const nextIdx = state.currentIndex + 1;
    const done = nextIdx >= state.questionIds.length;
    const nextScores = { ...session.scores };
    if (done) {
      nextScores[me.id] = (nextScores[me.id] ?? 0) + state.matchCount;
      nextScores[partner.id] = (nextScores[partner.id] ?? 0) + state.matchCount;
      soundManager.playGameWin();
      onWinBeans(20);
    }

    await onUpdate({
      state: {
        ...state,
        currentIndex: done ? state.currentIndex : nextIdx,
        finished: done,
      } as unknown as Record<string, unknown>,
      status: done ? 'finished' : 'active',
      scores: nextScores,
    });
  };

  const handleReplay = async () => {
    soundManager.playClick();
    const fresh: TriviaRoundState = {
      questionIds: questions.map((q) => q.id),
      currentIndex: 0,
      answers: { [me.id]: {}, [partner.id]: {} },
      matchCount: 0,
      totalQuestions: questions.length,
      finished: questions.length === 0,
    };
    await onUpdate({
      state: fresh as unknown as Record<string, unknown>,
      status: 'active',
      winnerId: null,
    });
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const options = [opt1, opt2, opt3, opt4].map((o) => o.trim()).filter(Boolean);
    if (!newQuestion.trim() || options.length < 2) return;
    await onAddCustomQuestion({
      question: newQuestion.trim(),
      options,
      category: 'Custom Us',
    });
    setNewQuestion('');
    setOpt1('');
    setOpt2('');
    setOpt3('');
    setOpt4('');
    setShowAddForm(false);
    soundManager.playChime();
  };

  return (
    <div className="flex flex-col items-center gap-4 max-w-xl mx-auto w-full">
      <div className="w-full flex items-center justify-between text-xs px-3 py-2 rounded-xl bg-[#180f0b] border border-[#543426]">
        <span className="font-pixel text-[10px] text-[#f2a65a]">
          {finished ? 'Trivia Complete' : `Question ${state.currentIndex + 1} of ${state.questionIds.length}`}
        </span>
        <span className="text-[#ebd7c3] flex items-center gap-1">
          <Heart className="w-3.5 h-3.5 text-[#e57c85]" />
          Synced Answers: <strong>{state.matchCount}</strong>
        </span>
      </div>

      {finished ? (
        <div className="w-full cafe-panel-soft rounded-2xl p-6 text-center space-y-4">
          <p className="text-2xl">💛</p>
          <h3 className="font-pixel text-sm text-[#f2a65a]">
            You matched on {state.matchCount} / {state.totalQuestions} questions! (+20 🫘)
          </h3>
          <p className="text-xs text-[#d9b99b]">
            Add custom questions about inside jokes, dates, and dreams to keep growing your Couple Trivia deck!
          </p>
          <button
            type="button"
            onClick={handleReplay}
            className="cafe-btn-primary rounded-lg px-4 py-2 text-xs font-pixel inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Play Full Deck Again ({questions.length} Qs)
          </button>
        </div>
      ) : (
        <div className="w-full cafe-panel-soft rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="px-2 py-0.5 rounded bg-[#3a231a] text-[10px] font-pixel text-[#f2a65a]">
              {currentQ.category}
            </span>
            {myPick !== undefined && !bothAnswered && (
              <span className="text-[11px] text-[#d9b99b]">Waiting for {partner.displayName} to pick...</span>
            )}
          </div>

          <h3 className="text-base font-semibold text-[#f5e8da]">{currentQ.question}</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {currentQ.options.map((opt, idx) => {
              const iPicked = myPick === idx;
              const pPicked = bothAnswered && partnerPick === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  disabled={myPick !== undefined}
                  onClick={() => handleSelectOption(idx)}
                  className={`text-left rounded-xl p-3 border text-xs transition flex flex-col gap-1 ${
                    iPicked && pPicked
                      ? 'bg-[#35664c]/40 border-[#7eb088]'
                      : iPicked
                        ? 'bg-[#c86d3b]/30 border-[#f2a65a]'
                        : pPicked
                          ? 'bg-[#273866]/50 border-[#85b3e8]'
                          : 'bg-[#1a100c] border-[#543426] hover:border-[#e08e45]'
                  }`}
                >
                  <span className="font-medium text-[#f5e8da]">{opt}</span>
                  {(iPicked || pPicked) && (
                    <span className="text-[10px] text-[#f2a65a]">
                      {iPicked && pPicked
                        ? 'Both picked this! ♡'
                        : iPicked
                          ? me.displayName
                          : partner.displayName}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {bothAnswered && (
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-[#f2a65a]">
                {myPick === partnerPick ? 'Same wavelength! ✨' : 'Ooh, interesting difference to talk about!'}
              </span>
              <button
                type="button"
                onClick={handleNextQuestion}
                className="cafe-btn-primary rounded-lg px-3.5 py-2 text-xs font-pixel flex items-center gap-1.5"
              >
                Next
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Custom Question Creator */}
      <div className="w-full">
        <button
          type="button"
          onClick={() => setShowAddForm((v) => !v)}
          className="cafe-btn rounded-lg px-3 py-1.5 text-xs flex items-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5 text-[#f2a65a]" />
          {showAddForm ? 'Hide Custom Question Form' : `Add Custom Question (${questions.length} in deck)`}
        </button>

        {showAddForm && (
          <form onSubmit={handleAddQuestion} className="mt-3 cafe-panel-soft rounded-xl p-4 space-y-2.5">
            <input
              type="text"
              required
              value={newQuestion}
              onChange={(e) => setNewQuestion(e.target.value)}
              placeholder="Write a custom question about the two of you..."
              className="w-full rounded-lg bg-[#120b08] border border-[#543426] px-3 py-2 text-xs text-[#f5e8da]"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={opt1}
                onChange={(e) => setOpt1(e.target.value)}
                placeholder="Option 1"
                className="rounded-lg bg-[#120b08] border border-[#543426] px-3 py-1.5 text-xs text-[#f5e8da]"
              />
              <input
                type="text"
                required
                value={opt2}
                onChange={(e) => setOpt2(e.target.value)}
                placeholder="Option 2"
                className="rounded-lg bg-[#120b08] border border-[#543426] px-3 py-1.5 text-xs text-[#f5e8da]"
              />
              <input
                type="text"
                value={opt3}
                onChange={(e) => setOpt3(e.target.value)}
                placeholder="Option 3 (optional)"
                className="rounded-lg bg-[#120b08] border border-[#543426] px-3 py-1.5 text-xs text-[#f5e8da]"
              />
              <input
                type="text"
                value={opt4}
                onChange={(e) => setOpt4(e.target.value)}
                placeholder="Option 4 (optional)"
                className="rounded-lg bg-[#120b08] border border-[#543426] px-3 py-1.5 text-xs text-[#f5e8da]"
              />
            </div>
            <button type="submit" className="cafe-btn-primary rounded-lg px-4 py-2 text-xs font-pixel">
              Save Question to Our Deck
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
