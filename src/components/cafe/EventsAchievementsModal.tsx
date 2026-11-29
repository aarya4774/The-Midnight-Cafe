import { useState } from 'react';
import { Award, CalendarHeart, PartyPopper, Plus, Trash2, X } from 'lucide-react';
import { ACHIEVEMENTS_CATALOG } from '../../data/catalog';
import { soundManager } from '../../lib/audio/soundManager';
import type { AchievementRecord, SpecialEventItem } from '../../types/cafe';

interface EventsAchievementsModalProps {
  open: boolean;
  initialTab?: 'achievements' | 'events';
  achievements: AchievementRecord[];
  events: SpecialEventItem[];
  celebrationActive: boolean;
  onToggleCelebration: () => Promise<void>;
  onAddEvent: (params: {
    title: string;
    eventType: SpecialEventItem['eventType'];
    eventDate: string;
    message: string;
  }) => Promise<void>;
  onDeleteEvent: (eventId: string) => Promise<void>;
  onClose: () => void;
}

export function EventsAchievementsModal({
  open,
  initialTab = 'achievements',
  achievements,
  events,
  celebrationActive,
  onToggleCelebration,
  onAddEvent,
  onDeleteEvent,
  onClose,
}: EventsAchievementsModalProps) {
  const [tab, setTab] = useState<'achievements' | 'events'>(initialTab);
  const [title, setTitle] = useState('');
  const [eventType, setEventType] = useState<SpecialEventItem['eventType']>('anniversary');
  const [eventDate, setEventDate] = useState('');
  const [message, setMessage] = useState('');

  if (!open) return null;

  const unlockedSet = new Set(achievements.map((a) => a.achievementId));

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="cafe-panel w-full max-w-2xl rounded-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#543426] bg-[#1a0f0c]">
          <div className="flex items-center gap-2">
            {tab === 'achievements' ? (
              <Award className="w-5 h-5 text-[#ffd875]" />
            ) : (
              <CalendarHeart className="w-5 h-5 text-[#e57c85]" />
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setTab('achievements')}
                className={`px-3 py-1 rounded-lg text-xs cursor-pointer ${
                  tab === 'achievements' ? 'bg-[#c86d3b] text-[#1a100c] font-bold' : 'text-[#d9b99b]'
                }`}
              >
                Achievements ({achievements.length}/{ACHIEVEMENTS_CATALOG.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('events')}
                className={`px-3 py-1 rounded-lg text-xs cursor-pointer ${
                  tab === 'events' ? 'bg-[#c86d3b] text-[#1a100c] font-bold' : 'text-[#d9b99b]'
                }`}
              >
                Special Events ({events.length})
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#d9b99b] hover:bg-[#3a231a] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {tab === 'achievements' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ACHIEVEMENTS_CATALOG.map((ach) => {
                const record = achievements.find((a) => a.achievementId === ach.id);
                const unlocked = unlockedSet.has(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`rounded-xl p-3.5 border transition ${
                      unlocked
                        ? 'bg-[#2a1d14] border-[#ffd875] shadow-[0_0_12px_rgba(255,216,117,0.12)]'
                        : 'bg-[#160e0b] border-[#3d251b] opacity-75'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-2xl">{unlocked || !ach.hidden ? ach.emoji : '❓'}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-[#180f0b] text-[#ffd875] border border-[#4b2e21]">
                        {unlocked ? 'Unlocked ✓' : `+${ach.rewardCoins} 🪙`}
                      </span>
                    </div>
                    <h4 className="font-semibold text-xs text-[#f5e8da] mt-2">
                      {unlocked || !ach.hidden ? ach.title : 'Secret Achievement'}
                    </h4>
                    <p className="text-[11px] text-[#c4a78e] mt-0.5">
                      {unlocked || !ach.hidden ? ach.description : 'Keep exploring cozy rituals together to discover!'}
                    </p>
                    {record && (
                      <p className="text-[10px] text-[#7eb088] mt-1.5">
                        Earned {new Date(record.unlockedAt).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              {/* Celebration Mode Banner */}
              <div className="rounded-2xl bg-gradient-to-r from-[#3a2127] to-[#2e1c14] border border-[#f2a65a] p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="font-semibold text-xs text-[#ffd875] flex items-center gap-1.5">
                    <PartyPopper className="w-4 h-4" /> Café Celebration Decor (Cake, Balloons &amp; Sparkles)
                  </h4>
                  <p className="text-[11px] text-[#e3cbb1] mt-0.5">
                    Light up balloons, celebratory cake on the counter &amp; festive glow in the café!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playGameWin();
                    void onToggleCelebration();
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                    celebrationActive
                      ? 'bg-[#7eb088] text-[#0c1810]'
                      : 'bg-[#f2a65a] text-[#1a100c]'
                  }`}
                >
                  {celebrationActive ? 'Party Active 🎉 (Turn Off)' : 'Launch Celebration 🎉'}
                </button>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!title.trim() || !eventDate) return;
                  await onAddEvent({
                    title: title.trim(),
                    eventType,
                    eventDate,
                    message: message.trim(),
                  });
                  soundManager.playChime();
                  setTitle('');
                  setMessage('');
                }}
                className="rounded-xl bg-[#180f0b] border border-[#4b2e21] p-4 space-y-2.5"
              >
                <p className="text-xs font-semibold text-[#f5e8da]">Add Milestone / Celebration Date</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    placeholder="Event title..."
                    className="px-2.5 py-1.5 rounded-lg bg-[#24150f] border border-[#543426] text-xs text-[#f5e8da]"
                  />
                  <select
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value as SpecialEventItem['eventType'])}
                    className="px-2.5 py-1.5 rounded-lg bg-[#24150f] border border-[#543426] text-xs text-[#f5e8da]"
                  >
                    <option value="anniversary">Anniversary 💞</option>
                    <option value="birthday">Birthday 🎂</option>
                    <option value="first_meeting">First Meeting ✨</option>
                    <option value="visit">Next Visit 🚂</option>
                    <option value="milestone">Custom Milestone 🏆</option>
                  </select>
                  <input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    required
                    className="px-2.5 py-1.5 rounded-lg bg-[#24150f] border border-[#543426] text-xs text-[#f5e8da]"
                  />
                </div>
                <div className="flex gap-2">
                  <input
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Celebratory note..."
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#24150f] border border-[#543426] text-xs text-[#f5e8da]"
                  />
                  <button type="submit" className="cafe-btn-primary rounded-lg px-3.5 py-1.5 text-xs font-pixel flex items-center gap-1">
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </div>
              </form>

              <div className="space-y-2">
                {events.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-xl bg-[#24150f] border border-[#4b2e21] p-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#f5e8da]">{ev.title}</p>
                      <p className="text-[11px] text-[#c4a78e]">
                        {ev.eventDate} · {ev.message || ev.eventType}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onDeleteEvent(ev.id)}
                      className="p-1.5 text-[#a78b73] hover:text-[#e57c85] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
