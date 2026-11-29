import { useRef, useState } from 'react';
import { Check, Paperclip, Pin, Plus, StickyNote, Trash2 } from 'lucide-react';
import { WISH_CATEGORIES } from '../../data/catalog';
import { soundManager } from '../../lib/audio/soundManager';
import type { UserProfile, WishBoardItem, WishCategory } from '../../types/cafe';

interface WishBoardViewProps {
  me: UserProfile;
  partner: UserProfile | null;
  wishes: WishBoardItem[];
  onCreateWish: (params: {
    title: string;
    category: WishCategory;
    notes: string;
    photoFile?: File | null;
    color?: string;
  }) => Promise<void>;
  onUpdateWish: (
    wishId: string,
    patch: Partial<Pick<WishBoardItem, 'title' | 'category' | 'notes' | 'pinned' | 'completed' | 'posX' | 'posY' | 'color'>>
  ) => Promise<void>;
  onDeleteWish: (wishId: string) => Promise<void>;
}

export function WishBoardView({
  me,
  partner,
  wishes,
  onCreateWish,
  onUpdateWish,
  onDeleteWish,
}: WishBoardViewProps) {
  const [filter, setFilter] = useState<WishCategory | 'all'>('all');
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<WishCategory>('places');
  const [notes, setNotes] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef<{ id: string; startX: number; startY: number; origX: number; origY: number } | null>(null);
  const [dragPos, setDragPos] = useState<{ id: string; x: number; y: number } | null>(null);

  const visibleWishes = wishes.filter((w) => filter === 'all' || w.category === filter);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const catMeta = WISH_CATEGORIES.find((c) => c.id === category);
    await onCreateWish({
      title: title.trim(),
      category,
      notes: notes.trim(),
      photoFile,
      color: catMeta?.color ?? '#f6e4b8',
    });
    soundManager.playChime();
    setTitle('');
    setNotes('');
    setPhotoFile(null);
    setCreating(false);
  };

  return (
    <div className="h-full w-full overflow-y-auto pt-20 pb-12 px-4 bg-[#0b1021]/95">
      <div className="max-w-5xl mx-auto space-y-4">
        <div className="cafe-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#3a231a] border border-[#c86d3b] flex items-center justify-center">
              <StickyNote className="w-6 h-6 text-[#f2a65a]" />
            </div>
            <div>
              <h1 className="font-pixel text-base text-[#f5e8da]">Couple Wish Board</h1>
              <p className="text-xs text-[#d9b99b]">
                Pin dream dates, Sangli–Pune spots, restaurants, and shared bucket-list goals
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setCreating((v) => !v);
            }}
            className="cafe-btn-primary rounded-xl px-4 py-2 text-xs font-pixel flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            {creating ? 'Cancel' : 'Pin New Wish'}
          </button>
        </div>

        {/* Category Filter Bar */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs border cursor-pointer ${
              filter === 'all'
                ? 'bg-[#c86d3b] text-[#1a100c] font-bold border-[#ffd875]'
                : 'bg-[#24150f] text-[#e3cbb1] border-[#4b2e21]'
            }`}
          >
            All ({wishes.length})
          </button>
          {WISH_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setFilter(c.id)}
              className={`px-3 py-1.5 rounded-lg text-xs border cursor-pointer ${
                filter === c.id
                  ? 'bg-[#c86d3b] text-[#1a100c] font-bold border-[#ffd875]'
                  : 'bg-[#24150f] text-[#e3cbb1] border-[#4b2e21]'
              }`}
            >
              {c.emoji} {c.label}
            </button>
          ))}
        </div>

        {/* Create Drawer */}
        {creating && (
          <form onSubmit={(e) => void handleCreate(e)} className="cafe-panel rounded-2xl p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="Dream idea title..."
                className="px-3 py-2 rounded-xl bg-[#180f0b] border border-[#543426] text-xs text-[#f5e8da]"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as WishCategory)}
                className="px-3 py-2 rounded-xl bg-[#180f0b] border border-[#543426] text-xs text-[#f5e8da]"
              >
                {WISH_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.emoji} {c.label}
                  </option>
                ))}
              </select>
            </div>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Little details or why we want to do this..."
              className="w-full px-3 py-2 rounded-xl bg-[#180f0b] border border-[#543426] text-xs text-[#f5e8da]"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs text-[#d9b99b] flex items-center gap-1.5 cursor-pointer px-3 py-1.5 rounded-lg bg-[#24150f] border border-[#543426]">
                <Paperclip className="w-3.5 h-3.5" />
                {photoFile ? photoFile.name : 'Optional Photo'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
                />
              </label>
              <button type="submit" className="cafe-btn-primary rounded-xl px-4 py-2 text-xs font-pixel">
                Pin to Corkboard 📌
              </button>
            </div>
          </form>
        )}

        {/* Corkboard Workspace */}
        <div
          ref={boardRef}
          onPointerMove={(e) => {
            const drag = draggingRef.current;
            if (!drag || !boardRef.current) return;
            const dx = e.clientX - drag.startX;
            const dy = e.clientY - drag.startY;
            setDragPos({
              id: drag.id,
              x: Math.max(12, Math.min(boardRef.current.clientWidth - 230, drag.origX + dx)),
              y: Math.max(12, Math.min(460, drag.origY + dy)),
            });
          }}
          onPointerUp={() => {
            const drag = draggingRef.current;
            const final = dragPos;
            draggingRef.current = null;
            setDragPos(null);
            if (drag && final && final.id === drag.id) {
              void onUpdateWish(drag.id, { posX: Math.round(final.x), posY: Math.round(final.y) });
            }
          }}
          className="relative min-h-[540px] w-full rounded-3xl border-4 border-[#5a3928] bg-[#41281b] shadow-inner overflow-x-auto overflow-y-hidden p-4"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,214,160,0.06) 1px, transparent 0)',
            backgroundSize: '18px 18px',
          }}
        >
          {visibleWishes.map((wish, idx) => {
            const cat = WISH_CATEGORIES.find((c) => c.id === wish.category);
            const fallbackX = 20 + (idx % 3) * 240;
            const fallbackY = 20 + Math.floor(idx / 3) * 195;
            const x = dragPos?.id === wish.id ? dragPos.x : wish.posX || fallbackX;
            const y = dragPos?.id === wish.id ? dragPos.y : wish.posY || fallbackY;

            return (
              <div
                key={wish.id}
                onPointerDown={(e) => {
                  if ((e.target as HTMLElement).closest('button')) return;
                  draggingRef.current = {
                    id: wish.id,
                    startX: e.clientX,
                    startY: e.clientY,
                    origX: x,
                    origY: y,
                  };
                  setDragPos({ id: wish.id, x, y });
                }}
                style={{ left: x, top: y, backgroundColor: wish.color || '#f6e4b8' }}
                className={`absolute w-56 rounded-xl p-3 text-[#2a1811] shadow-xl border border-black/15 cursor-grab active:cursor-grabbing select-none transition-shadow ${
                  wish.completed ? 'opacity-75 ring-2 ring-[#7eb088]' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-1 mb-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider opacity-70">
                    {cat?.emoji} {cat?.label}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void onUpdateWish(wish.id, { pinned: !wish.pinned })}
                      className={`p-0.5 rounded cursor-pointer ${wish.pinned ? 'text-[#b8434a]' : 'opacity-40'}`}
                      title="Pin note"
                    >
                      <Pin className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playChime();
                        void onUpdateWish(wish.id, { completed: !wish.completed });
                      }}
                      className={`p-0.5 rounded cursor-pointer ${
                        wish.completed ? 'bg-[#367044] text-white' : 'bg-black/10'
                      }`}
                      title="Toggle completed"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteWish(wish.id)}
                      className="p-0.5 rounded text-[#8a2e33] hover:bg-black/10 cursor-pointer"
                      title="Remove wish"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <h3 className={`text-xs font-bold ${wish.completed ? 'line-through' : ''}`}>{wish.title}</h3>
                {wish.notes && <p className="text-[11px] mt-1 leading-snug opacity-85">{wish.notes}</p>}
                {wish.photoUrl && (
                  <img
                    src={wish.photoUrl}
                    alt={wish.title}
                    className="w-full h-24 object-cover rounded-lg mt-2 border border-black/10"
                  />
                )}
                <p className="text-[9px] opacity-65 mt-2">
                  Pinned by {wish.authorId === me.id ? me.displayName : partner?.displayName ?? 'Partner'}
                </p>
              </div>
            );
          })}

          {visibleWishes.length === 0 && (
            <div className="h-96 flex items-center justify-center text-xs text-[#d6bba2]">
              No pinned wishes here yet. Click &ldquo;Pin New Wish&rdquo; to add your first note!
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
