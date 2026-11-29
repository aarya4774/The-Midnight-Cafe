import { useEffect, useState } from 'react';
import { CalendarHeart, Flame, CheckCircle2, Sparkles, MessageSquareHeart, Lock } from 'lucide-react';
import { getDailyPromptForDate, getTodayDateString } from '../../lib/streaks';
import { soundManager } from '../../lib/audio/soundManager';
import type { DailyEntry, DailyResponseEntry, Room, UserProfile } from '../../types/cafe';

interface DailyMomentsViewProps {
  room: Room;
  me: UserProfile;
  partner: UserProfile | null;
  entries: DailyEntry[];
  onSaveResponse: (params: {
    entryDate: string;
    promptIndex: number;
    patch: Partial<DailyResponseEntry>;
    markCompleted?: boolean;
  }) => Promise<void>;
  onRewardBeans: (beans: number) => void;
}

export function DailyMomentsView({
  room,
  me,
  partner,
  entries,
  onSaveResponse,
  onRewardBeans,
}: DailyMomentsViewProps) {
  const today = getTodayDateString();
  const { index: promptIndex, prompt } = getDailyPromptForDate(today);
  const todayEntry = entries.find((e) => e.entryDate === today);

  const myResp = todayEntry?.responses?.[me.id] ?? {};
  const partnerResp = partner ? todayEntry?.responses?.[partner.id] : undefined;

  const [questionDraft, setQuestionDraft] = useState(myResp.questionAnswer ?? '');
  const [challengeDraft, setChallengeDraft] = useState(myResp.challengeNote ?? '');
  const [starterDraft, setStarterDraft] = useState(myResp.starterNote ?? '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (myResp.questionAnswer !== undefined) setQuestionDraft(myResp.questionAnswer);
    if (myResp.challengeNote !== undefined) setChallengeDraft(myResp.challengeNote);
    if (myResp.starterNote !== undefined) setStarterDraft(myResp.starterNote);
  }, [myResp.questionAnswer, myResp.challengeNote, myResp.starterNote]);

  const iCompleted = todayEntry?.completedBy.includes(me.id) ?? false;
  const partnerCompleted = partner ? todayEntry?.completedBy.includes(partner.id) ?? false : false;

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionDraft.trim()) return;
    setSaving(true);
    try {
      const wasDone = Boolean(myResp.questionAnswer);
      await onSaveResponse({
        entryDate: today,
        promptIndex,
        patch: { questionAnswer: questionDraft.trim() },
      });
      if (!wasDone) {
        soundManager.playChime();
        onRewardBeans(10);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCompleteChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const wasDone = Boolean(myResp.challengeDone);
      await onSaveResponse({
        entryDate: today,
        promptIndex,
        patch: {
          challengeNote: challengeDraft.trim() || 'Completed tonight!',
          challengeDone: true,
        },
        markCompleted: Boolean(questionDraft.trim() || myResp.questionAnswer),
      });
      if (!wasDone) {
        soundManager.playGameWin();
        onRewardBeans(15);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveStarter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!starterDraft.trim()) return;
    setSaving(true);
    try {
      await onSaveResponse({
        entryDate: today,
        promptIndex,
        patch: {
          starterNote: starterDraft.trim(),
          starterDone: true,
        },
      });
      soundManager.playChime();
    } finally {
      setSaving(false);
    }
  };

  const pastEntries = entries.filter((e) => e.entryDate !== today);

  return (
    <div className="h-full w-full overflow-y-auto pt-20 pb-12 px-4 bg-[#0b1021]/95">
      <div className="max-w-4xl mx-auto space-y-5">
        {/* Top Streak Banner */}
        <div className="cafe-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#3a231a] border border-[#c86d3b] flex items-center justify-center">
              <CalendarHeart className="w-6 h-6 text-[#f2a65a]" />
            </div>
            <div>
              <h1 className="font-pixel text-base text-[#f5e8da]">Daily Moments</h1>
              <p className="text-xs text-[#d9b99b]">Shared daily ritual for {today}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="px-3.5 py-2 rounded-xl bg-[#180f0b] border border-[#f2a65a]/60 flex items-center gap-2">
              <Flame className="w-4 h-4 text-[#f2a65a]" />
              <span className="font-pixel text-xs text-[#ffd875]">
                {room.streakCount} {room.streakCount === 1 ? 'Night' : 'Nights'} Streak
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span
                className={`px-2.5 py-1 rounded-full border ${
                  iCompleted
                    ? 'bg-[#35664c]/40 border-[#7eb088] text-[#bfe8c6]'
                    : 'bg-[#261712] border-[#543426] text-[#d9b99b]'
                }`}
              >
                {iCompleted ? `✓ ${me.displayName}` : `${me.displayName}: Pending`}
              </span>
              {partner && (
                <span
                  className={`px-2.5 py-1 rounded-full border ${
                    partnerCompleted
                      ? 'bg-[#35664c]/40 border-[#7eb088] text-[#bfe8c6]'
                      : 'bg-[#261712] border-[#543426] text-[#d9b99b]'
                  }`}
                >
                  {partnerCompleted ? `✓ ${partner.displayName}` : `${partner.displayName}: Pending`}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 1. Question of the Day */}
        <div className="cafe-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-pixel text-[11px] text-[#f2a65a] uppercase">1. Question of the Day (+10 🫘)</span>
            {myResp.questionAnswer && <CheckCircle2 className="w-4 h-4 text-[#7eb088]" />}
          </div>
          <h2 className="text-base sm:text-lg font-semibold text-[#f5e8da]">{prompt.question}</h2>

          <form onSubmit={handleSaveQuestion} className="space-y-2.5">
            <textarea
              rows={3}
              value={questionDraft}
              onChange={(e) => setQuestionDraft(e.target.value)}
              placeholder="Write your honest answer for tonight..."
              className="w-full rounded-xl bg-[#160d0a] border border-[#543426] px-3.5 py-2.5 text-sm text-[#f5e8da] focus:outline-none focus:border-[#e08e45]"
            />
            <button type="submit" disabled={saving} className="cafe-btn-primary rounded-lg px-4 py-2 text-xs font-pixel">
              {myResp.questionAnswer ? 'Update My Answer' : 'Save Answer'}
            </button>
          </form>

          {/* Partner's Answer (Reveals once you've answered!) */}
          {partner && (
            <div className="rounded-xl bg-[#180f0b] border border-[#543426] p-4">
              <p className="text-xs font-pixel text-[#d9b99b] mb-1.5">{partner.displayName}’s Answer:</p>
              {!myResp.questionAnswer ? (
                <p className="text-xs text-[#d9b99b]/80 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#f2a65a]" />
                  {partnerResp?.questionAnswer
                    ? `${partner.displayName} already answered! Save yours above to reveal.`
                    : 'Answer first, then both of your notes will appear together.'}
                </p>
              ) : partnerResp?.questionAnswer ? (
                <p className="text-sm text-[#f5e8da] whitespace-pre-wrap">{partnerResp.questionAnswer}</p>
              ) : (
                <p className="text-xs text-[#d9b99b]/70">Waiting for {partner.displayName} to answer tonight.</p>
              )}
            </div>
          )}
        </div>

        {/* 2. Small Daily Challenge & 3. Conversation Starter */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="cafe-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-pixel text-[11px] text-[#f2a65a] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                2. Small Challenge (+15 🫘)
              </span>
              {myResp.challengeDone && <CheckCircle2 className="w-4 h-4 text-[#7eb088]" />}
            </div>
            <p className="text-sm text-[#f5e8da] font-medium">{prompt.challenge}</p>
            <form onSubmit={handleCompleteChallenge} className="space-y-2.5">
              <input
                type="text"
                value={challengeDraft}
                onChange={(e) => setChallengeDraft(e.target.value)}
                placeholder="Add a quick note about how it went..."
                className="w-full rounded-lg bg-[#160d0a] border border-[#543426] px-3 py-2 text-xs text-[#f5e8da]"
              />
              <button type="submit" disabled={saving} className="cafe-btn-primary rounded-lg px-3.5 py-2 text-xs font-pixel">
                {myResp.challengeDone ? 'Challenge Completed ✓' : 'Mark Challenge Complete'}
              </button>
            </form>
            {partnerResp?.challengeDone && (
              <p className="text-xs text-[#a5d6af] bg-[#180f0b] rounded-lg p-2.5 border border-[#35664c]">
                {partner?.displayName}: “{partnerResp.challengeNote}”
              </p>
            )}
          </div>

          <div className="cafe-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-pixel text-[11px] text-[#f2a65a] flex items-center gap-1.5">
                <MessageSquareHeart className="w-3.5 h-3.5" />
                3. Conversation Starter
              </span>
              {myResp.starterDone && <CheckCircle2 className="w-4 h-4 text-[#7eb088]" />}
            </div>
            <p className="text-sm text-[#f5e8da] font-medium">{prompt.starter}</p>
            <form onSubmit={handleSaveStarter} className="space-y-2.5">
              <textarea
                rows={2}
                value={starterDraft}
                onChange={(e) => setStarterDraft(e.target.value)}
                placeholder="Jot down your thoughts or talk about it by the window..."
                className="w-full rounded-lg bg-[#160d0a] border border-[#543426] px-3 py-2 text-xs text-[#f5e8da]"
              />
              <button type="submit" disabled={saving} className="cafe-btn rounded-lg px-3.5 py-2 text-xs font-pixel">
                Save Thoughts
              </button>
            </form>
            {partnerResp?.starterNote && (
              <p className="text-xs text-[#ebd7c3] bg-[#180f0b] rounded-lg p-2.5 border border-[#543426]">
                {partner?.displayName}: “{partnerResp.starterNote}”
              </p>
            )}
          </div>
        </div>

        {/* Past Daily Moments Archive */}
        {pastEntries.length > 0 && (
          <div className="cafe-panel rounded-2xl p-5 space-y-3">
            <h3 className="font-pixel text-xs text-[#f2a65a]">Saved Nights Archive</h3>
            <div className="space-y-2.5">
              {pastEntries.map((entry) => {
                const { prompt: pastPrompt } = getDailyPromptForDate(entry.entryDate);
                return (
                  <div key={entry.id} className="rounded-xl bg-[#180f0b] border border-[#543426] p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-[#f2a65a] font-pixel">
                      <span>{entry.entryDate}</span>
                      <span>{entry.completedBy.length}/2 completed</span>
                    </div>
                    <p className="text-xs font-semibold text-[#f5e8da]">{pastPrompt.question}</p>
                    {Object.entries(entry.responses).map(([uid, resp]) => {
                      const who = uid === me.id ? me.displayName : partner?.displayName ?? 'Partner';
                      return resp.questionAnswer ? (
                        <p key={uid} className="text-xs text-[#d9b99b]">
                          <strong>{who}:</strong> {resp.questionAnswer}
                        </p>
                      ) : null;
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
