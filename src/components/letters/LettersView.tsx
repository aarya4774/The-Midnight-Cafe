import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Archive, Lock, Mail, MailOpen, Paperclip, Send, Sparkles, Unlock } from 'lucide-react';
import { OPEN_WHEN_CATEGORIES } from '../../data/catalog';
import { soundManager } from '../../lib/audio/soundManager';
import type {
  LetterItem,
  MemoryJarEntry,
  OpenWhenCategory,
  UserProfile,
} from '../../types/cafe';

interface LettersViewProps {
  me: UserProfile;
  partner: UserProfile | null;
  letters: LetterItem[];
  memoryJar: MemoryJarEntry[];
  onSendLetter: (params: {
    title: string;
    body: string;
    category: OpenWhenCategory;
    stationery: LetterItem['stationery'];
    waxColor: string;
    photoFile?: File | null;
    unlockAt?: string | null;
    letterDate: string;
  }) => Promise<void>;
  onOpenLetter: (letterId: string) => Promise<void>;
  onAddJarEntry: (content: string) => Promise<void>;
}

const STATIONERY_STYLES: Record<LetterItem['stationery'], { label: string; bg: string; text: string; border: string }> = {
  parchment: { label: 'Warm Parchment', bg: 'bg-[#f4e4c7]', text: 'text-[#2c1911]', border: 'border-[#c89f69]' },
  starlight: { label: 'Starlight Indigo', bg: 'bg-[#17213a]', text: 'text-[#e8ecf7]', border: 'border-[#7c8fc7]' },
  rose: { label: 'Blush Rose', bg: 'bg-[#f7dde1]', text: 'text-[#441d26]', border: 'border-[#d68897]' },
  espresso: { label: 'Roasted Espresso', bg: 'bg-[#2a1811]', text: 'text-[#f3dfc9]', border: 'border-[#b57249]' },
};

const WAX_COLORS = ['#b8434a', '#c86d3b', '#527a66', '#465d91', '#8e456e'];

export function LettersView({
  me,
  partner,
  letters,
  memoryJar,
  onSendLetter,
  onOpenLetter,
  onAddJarEntry,
}: LettersViewProps) {
  const [tab, setTab] = useState<'inbox' | 'sent' | 'compose' | 'jar'>('inbox');
  const [selectedLetter, setSelectedLetter] = useState<LetterItem | null>(null);

  // Compose state
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<OpenWhenCategory>('miss_me');
  const [stationery, setStationery] = useState<LetterItem['stationery']>('parchment');
  const [waxColor, setWaxColor] = useState(WAX_COLORS[0]);
  const [unlockAt, setUnlockAt] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [sending, setSending] = useState(false);

  // Memory Jar state
  const [jarInput, setJarInput] = useState('');
  const [jarOpening, setJarOpening] = useState(false);
  const [jarIndex, setJarIndex] = useState(0);
  const currentMonth = new Date().toISOString().slice(0, 7);

  const inboxLetters = useMemo(
    () => letters.filter((l) => l.recipientId === me.id || (!partner && l.senderId === me.id)),
    [letters, me.id, partner]
  );
  const sentLetters = useMemo(
    () => letters.filter((l) => l.senderId === me.id),
    [letters, me.id]
  );

  const currentMonthNotes = useMemo(
    () => memoryJar.filter((n) => n.monthKey === currentMonth),
    [memoryJar, currentMonth]
  );

  const handleBreakSeal = async (letter: LetterItem) => {
    const locked = letter.unlockAt && new Date(letter.unlockAt).getTime() > Date.now();
    if (locked) {
      soundManager.playClick();
      return;
    }
    soundManager.playChime();
    if (!letter.openedAt && letter.recipientId === me.id) {
      await onOpenLetter(letter.id);
    }
    setSelectedLetter(letter);
  };

  const handleComposeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim() || sending) return;
    setSending(true);
    try {
      await onSendLetter({
        title: title.trim(),
        body: body.trim(),
        category,
        stationery,
        waxColor,
        photoFile,
        unlockAt: unlockAt ? new Date(unlockAt).toISOString() : null,
        letterDate: new Date().toISOString().slice(0, 10),
      });
      soundManager.playGameWin();
      setTitle('');
      setBody('');
      setPhotoFile(null);
      setUnlockAt('');
      setTab('sent');
    } finally {
      setSending(false);
    }
  };

  const handleDropJarNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jarInput.trim()) return;
    soundManager.playChime();
    await onAddJarEntry(jarInput.trim());
    setJarInput('');
  };

  return (
    <div className="h-full w-full overflow-y-auto pt-20 pb-12 px-4 bg-[#0b1021]/95">
      <div className="max-w-4xl mx-auto space-y-5">
        {/* Header */}
        <div className="cafe-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#3a231a] border border-[#c86d3b] flex items-center justify-center">
              <Mail className="w-6 h-6 text-[#f2a65a]" />
            </div>
            <div>
              <h1 className="font-pixel text-base text-[#f5e8da]">Mailbox &amp; Memory Jar</h1>
              <p className="text-xs text-[#d9b99b]">
                Open When wax-sealed letters &amp; shared jar slips for end-of-month reflection
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'inbox', label: `Inbox (${inboxLetters.length})`, icon: MailOpen },
              { id: 'sent', label: `Sent (${sentLetters.length})`, icon: Send },
              { id: 'compose', label: 'Write Letter', icon: Sparkles },
              { id: 'jar', label: `Memory Jar (${memoryJar.length})`, icon: Archive },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  setSelectedLetter(null);
                  setTab(id as typeof tab);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 border cursor-pointer ${
                  tab === id
                    ? 'bg-[#c86d3b] text-[#1a100c] font-bold border-[#ffd875]'
                    : 'bg-[#24150f] text-[#e3cbb1] border-[#4b2e21] hover:border-[#f2a65a]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Reading Modal / Letter Card */}
        {selectedLetter && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className={`rounded-2xl p-6 border-2 shadow-2xl space-y-4 ${STATIONERY_STYLES[selectedLetter.stationery].bg} ${STATIONERY_STYLES[selectedLetter.stationery].text} ${STATIONERY_STYLES[selectedLetter.stationery].border}`}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-wider opacity-75">
                  {OPEN_WHEN_CATEGORIES.find((c) => c.id === selectedLetter.category)?.emoji}{' '}
                  {OPEN_WHEN_CATEGORIES.find((c) => c.id === selectedLetter.category)?.label} · {selectedLetter.letterDate}
                </p>
                <h2 className="text-lg font-bold mt-0.5">{selectedLetter.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLetter(null)}
                className="px-3 py-1 rounded-lg bg-black/20 hover:bg-black/30 text-xs font-medium cursor-pointer"
              >
                Close
              </button>
            </div>
            <p className="text-sm whitespace-pre-wrap leading-relaxed font-serif">{selectedLetter.body}</p>
            {selectedLetter.photoUrl && (
              <img
                src={selectedLetter.photoUrl}
                alt={selectedLetter.title}
                className="max-h-72 rounded-xl border border-black/20 object-cover"
              />
            )}
            <p className="text-xs opacity-80 italic pt-2">
              Sealed with warmth from {selectedLetter.senderId === me.id ? me.displayName : partner?.displayName ?? 'Your Partner'}
            </p>
          </motion.div>
        )}

        {/* Inbox / Sent List */}
        {(tab === 'inbox' || tab === 'sent') && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(tab === 'inbox' ? inboxLetters : sentLetters).map((letter) => {
              const cat = OPEN_WHEN_CATEGORIES.find((c) => c.id === letter.category);
              const locked = Boolean(letter.unlockAt && new Date(letter.unlockAt).getTime() > Date.now());
              return (
                <div
                  key={letter.id}
                  onClick={() => void handleBreakSeal(letter)}
                  className="cafe-panel rounded-2xl p-4 border-[#543426] hover:border-[#f2a65a] transition cursor-pointer flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs text-[#f2a65a]">{cat?.emoji} {cat?.label}</span>
                      <h3 className="font-semibold text-sm text-[#f5e8da] mt-0.5">{letter.title}</h3>
                    </div>
                    <div
                      style={{ backgroundColor: letter.waxColor }}
                      className="w-8 h-8 rounded-full border-2 border-[#f5e8da]/40 flex items-center justify-center text-white text-xs shadow"
                      title={locked ? 'Scheduled unlock active' : 'Wax Seal'}
                    >
                      {locked ? <Lock className="w-3.5 h-3.5" /> : letter.openedAt ? <Unlock className="w-3.5 h-3.5" /> : '❤'}
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#b89b82]">
                    <span>{letter.letterDate}</span>
                    {locked ? (
                      <span className="text-[#ffd875]">Unlocks {new Date(letter.unlockAt!).toLocaleDateString()}</span>
                    ) : (
                      <span className="text-[#7eb088]">{letter.openedAt ? 'Opened' : 'Tap to break seal'}</span>
                    )}
                  </div>
                </div>
              );
            })}
            {(tab === 'inbox' ? inboxLetters : sentLetters).length === 0 && (
              <div className="col-span-full cafe-panel rounded-2xl p-8 text-center text-xs text-[#c4a78e]">
                {tab === 'inbox'
                  ? 'No letters waiting in your mailbox yet. Write one to surprise your partner!'
                  : 'You have not sent any Open When letters yet.'}
              </div>
            )}
          </div>
        )}

        {/* Compose Form */}
        {tab === 'compose' && (
          <form onSubmit={(e) => void handleComposeSubmit(e)} className="cafe-panel rounded-2xl p-5 space-y-4">
            <h2 className="font-pixel text-sm text-[#f5e8da]">Seal a New Open When Letter</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#d9b99b] mb-1">Open When Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as OpenWhenCategory)}
                  className="w-full px-3 py-2 rounded-xl bg-[#180f0b] border border-[#543426] text-xs text-[#f5e8da]"
                >
                  {OPEN_WHEN_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.emoji} {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#d9b99b] mb-1">Stationery Paper</label>
                <select
                  value={stationery}
                  onChange={(e) => setStationery(e.target.value as LetterItem['stationery'])}
                  className="w-full px-3 py-2 rounded-xl bg-[#180f0b] border border-[#543426] text-xs text-[#f5e8da]"
                >
                  {Object.entries(STATIONERY_STYLES).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#d9b99b] mb-1">Envelope Title</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="e.g., Read this on a rainy Sangli evening..."
                className="w-full px-3 py-2 rounded-xl bg-[#180f0b] border border-[#543426] text-xs text-[#f5e8da]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#d9b99b] mb-1">Your Letter</label>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                required
                rows={5}
                placeholder="Write from your heart..."
                className="w-full px-3 py-2 rounded-xl bg-[#180f0b] border border-[#543426] text-xs text-[#f5e8da]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#d9b99b]">Wax Seal:</span>
                {WAX_COLORS.map((wc) => (
                  <button
                    key={wc}
                    type="button"
                    onClick={() => setWaxColor(wc)}
                    style={{ backgroundColor: wc }}
                    className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                      waxColor === wc ? 'border-white scale-110' : 'border-transparent'
                    }`}
                  />
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <label className="text-xs text-[#d9b99b] flex items-center gap-1.5 cursor-pointer px-3 py-1.5 rounded-lg bg-[#24150f] border border-[#543426]">
                  <Paperclip className="w-3.5 h-3.5" />
                  {photoFile ? photoFile.name : 'Attach Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
                  />
                </label>

                <input
                  type="datetime-local"
                  value={unlockAt}
                  onChange={(e) => setUnlockAt(e.target.value)}
                  title="Optional scheduled unlock time"
                  className="px-2.5 py-1.5 rounded-lg bg-[#180f0b] border border-[#543426] text-[11px] text-[#e3cbb1]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={sending}
              className="cafe-btn-primary rounded-xl px-5 py-2.5 text-xs font-pixel flex items-center gap-2 disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              {sending ? 'Sealing...' : 'Seal & Deliver Letter'}
            </button>
          </form>
        )}

        {/* Shared Memory Jar */}
        {tab === 'jar' && (
          <div className="cafe-panel rounded-2xl p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-pixel text-sm text-[#f5e8da]">Shared Memory Jar ({currentMonth})</h2>
                <p className="text-xs text-[#d9b99b] mt-0.5">
                  Toss tiny moments you loved into our glass jar, then open them together!
                </p>
              </div>
              {currentMonthNotes.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playChime();
                    setJarIndex(0);
                    setJarOpening((v) => !v);
                  }}
                  className="cafe-btn-primary rounded-xl px-4 py-2 text-xs font-pixel"
                >
                  {jarOpening ? 'Close Jar' : `Open Jar Slips (${currentMonthNotes.length})`}
                </button>
              )}
            </div>

            {/* Jar Slip Ceremony Viewer */}
            {jarOpening && currentMonthNotes.length > 0 && (
              <motion.div
                key={currentMonthNotes[jarIndex]?.id}
                initial={{ scale: 0.92, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="rounded-2xl bg-[#f6e4b8] text-[#2a1811] border-2 border-[#c89f69] p-5 text-center space-y-2"
              >
                <p className="text-[11px] uppercase tracking-widest opacity-70">
                  Slip {jarIndex + 1} of {currentMonthNotes.length} ·{' '}
                  {new Date(currentMonthNotes[jarIndex].createdAt).toLocaleDateString()}
                </p>
                <p className="text-base font-serif">&ldquo;{currentMonthNotes[jarIndex].content}&rdquo;</p>
                <div className="pt-2 flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setJarIndex((i) => (i - 1 + currentMonthNotes.length) % currentMonthNotes.length)
                    }
                    className="px-3 py-1 rounded bg-[#2a1811]/15 text-xs font-semibold cursor-pointer"
                  >
                    Prev Slip
                  </button>
                  <button
                    type="button"
                    onClick={() => setJarIndex((i) => (i + 1) % currentMonthNotes.length)}
                    className="px-3 py-1 rounded bg-[#2a1811] text-[#f6e4b8] text-xs font-semibold cursor-pointer"
                  >
                    Pull Next Slip
                  </button>
                </div>
              </motion.div>
            )}

            <form onSubmit={(e) => void handleDropJarNote(e)} className="flex gap-2">
              <input
                value={jarInput}
                onChange={(e) => setJarInput(e.target.value)}
                placeholder="Write a sweet memory note to drop in the jar..."
                className="flex-1 px-3 py-2.5 rounded-xl bg-[#180f0b] border border-[#543426] text-xs text-[#f5e8da]"
              />
              <button type="submit" className="cafe-btn-primary rounded-xl px-4 py-2 text-xs font-pixel">
                Drop Note ✨
              </button>
            </form>

            {/* Jar notes visual grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {memoryJar.map((item, idx) => (
                <div
                  key={item.id}
                  style={{
                    backgroundColor: ['#f6e4b8', '#f7d6cb', '#d5eadb', '#d4e6f7'][idx % 4],
                  }}
                  className="rounded-xl p-3 text-[#2a1811] text-xs shadow border border-black/15"
                >
                  <p className="font-medium leading-relaxed">{item.content}</p>
                  <p className="text-[10px] opacity-70 mt-1.5">
                    — {item.authorId === me.id ? me.displayName : partner?.displayName ?? 'Partner'} · {item.monthKey}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
