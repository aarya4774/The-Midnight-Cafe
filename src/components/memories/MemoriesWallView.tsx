import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ImagePlus, Maximize2, Trash2, X, ChevronLeft, ChevronRight, Calendar, MapPin, Clock, Plus } from 'lucide-react';
import { getTodayDateString } from '../../lib/streaks';
import { soundManager } from '../../lib/audio/soundManager';
import type { MemoryItem, TimelineEntry, UserProfile } from '../../types/cafe';

interface MemoriesWallViewProps {
  me: UserProfile;
  partner: UserProfile | null;
  memories: MemoryItem[];
  timelineEntries?: TimelineEntry[];
  onUploadMemory: (params: {
    file: File;
    caption: string;
    location?: string;
    description?: string;
    memoryDate: string;
    posX: number;
    posY: number;
    rotation: number;
  }) => Promise<void>;
  onMoveMemory: (memoryId: string, posX: number, posY: number, rotation: number) => Promise<void>;
  onDeleteMemory: (memoryId: string, imagePath: string) => Promise<void>;
  onAddTimelineEntry?: (params: {
    title: string;
    description: string;
    eventDate: string;
    category: TimelineEntry['category'];
  }) => Promise<void>;
}

export function MemoriesWallView({
  me,
  partner,
  memories,
  timelineEntries = [],
  onUploadMemory,
  onMoveMemory,
  onDeleteMemory,
  onAddTimelineEntry,
}: MemoriesWallViewProps) {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [tab, setTab] = useState<'wall' | 'timeline'>('wall');
  const [uploadOpen, setUploadOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [memoryDate, setMemoryDate] = useState(getTodayDateString());
  const [uploading, setUploading] = useState(false);

  const [tlTitle, setTlTitle] = useState('');
  const [tlDesc, setTlDesc] = useState('');
  const [tlDate, setTlDate] = useState(getTodayDateString());
  const [tlCat, setTlCat] = useState<TimelineEntry['category']>('milestone');

  const [dragging, setDragging] = useState<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    curX: number;
    curY: number;
    moved: boolean;
  } | null>(null);

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const handleFilePick = (f: File | null) => {
    setFile(f);
    if (!f) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(f);
    setPreviewUrl(url);
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    try {
      const col = memories.length % 4;
      const row = Math.floor(memories.length / 4);
      const posX = 28 + col * 225;
      const posY = 32 + row * 265;
      const rotation = (memories.length % 2 === 0 ? -1 : 1) * (1.5 + (memories.length % 4));
      await onUploadMemory({
        file,
        caption: caption.trim() || 'A midnight memory',
        location: location.trim(),
        description: description.trim(),
        memoryDate,
        posX,
        posY,
        rotation,
      });
      soundManager.playChime();
      setFile(null);
      setPreviewUrl(null);
      setCaption('');
      setLocation('');
      setDescription('');
      setUploadOpen(false);
    } finally {
      setUploading(false);
    }
  };

  const activeLightbox = lightboxIndex !== null ? memories[lightboxIndex] : null;

  return (
    <div className="h-full w-full overflow-y-auto pt-20 pb-10 px-4 bg-[#0b1021]/95">
      <div className="max-w-6xl mx-auto space-y-4">
        {/* Header */}
        <div className="cafe-panel rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-pixel text-base text-[#f5e8da]">Café Memories Wall</h1>
            <p className="text-xs text-[#d9b99b]">
              Pin Polaroids together • Drag any card to arrange your wall • Click to view fullscreen
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('wall')}
              className={`px-3 py-1.5 rounded-lg text-xs border cursor-pointer ${tab === 'wall' ? 'bg-[#c86d3b] text-[#1a100c] font-bold border-[#ffd875]' : 'bg-[#24150f] text-[#e3cbb1] border-[#4b2e21]'
                }`}
            >
              Polaroid Wall ({memories.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('timeline')}
              className={`px-3 py-1.5 rounded-lg text-xs border flex items-center gap-1 cursor-pointer ${tab === 'timeline' ? 'bg-[#c86d3b] text-[#1a100c] font-bold border-[#ffd875]' : 'bg-[#24150f] text-[#e3cbb1] border-[#4b2e21]'
                }`}
            >
              <Clock className="w-3.5 h-3.5" /> Our Timeline ({timelineEntries.length})
            </button>
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="cafe-btn-primary rounded-lg px-4 py-2 text-xs font-pixel flex items-center gap-2"
            >
              <ImagePlus className="w-4 h-4" />
              Pin New Memory
            </button>
          </div>
        </div>

        {tab === 'timeline' ? (
          <div className="cafe-panel rounded-2xl p-5 space-y-5">
            {onAddTimelineEntry && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!tlTitle.trim()) return;
                  await onAddTimelineEntry({
                    title: tlTitle.trim(),
                    description: tlDesc.trim(),
                    eventDate: tlDate,
                    category: tlCat,
                  });
                  soundManager.playChime();
                  setTlTitle('');
                  setTlDesc('');
                }}
                className="rounded-xl bg-[#180f0b] border border-[#4b2e21] p-4 space-y-2.5"
              >
                <p className="text-xs font-semibold text-[#f5e8da]">Add Milestone to Our Story</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    value={tlTitle}
                    onChange={(e) => setTlTitle(e.target.value)}
                    required
                    placeholder="Chapter or moment title..."
                    className="px-2.5 py-1.5 rounded-lg bg-[#24150f] border border-[#543426] text-xs text-[#f5e8da]"
                  />
                  <select
                    value={tlCat}
                    onChange={(e) => setTlCat(e.target.value as TimelineEntry['category'])}
                    className="px-2.5 py-1.5 rounded-lg bg-[#24150f] border border-[#543426] text-xs text-[#f5e8da]"
                  >
                    <option value="milestone">Milestone ✨</option>
                    <option value="date">Memorable Date 🕯️</option>
                    <option value="trip">Trip / Visit 🚂</option>
                    <option value="note">Secret Library Note 📖</option>
                  </select>
                  <input
                    type="date"
                    value={tlDate}
                    onChange={(e) => setTlDate(e.target.value)}
                    required
                    className="px-2.5 py-1.5 rounded-lg bg-[#24150f] border border-[#543426] text-xs text-[#f5e8da]"
                  />
                </div>
                <div className="flex gap-2">
                  <input
                    value={tlDesc}
                    onChange={(e) => setTlDesc(e.target.value)}
                    placeholder="Write the story of that moment..."
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#24150f] border border-[#543426] text-xs text-[#f5e8da]"
                  />
                  <button type="submit" className="cafe-btn-primary rounded-lg px-3.5 py-1.5 text-xs font-pixel flex items-center gap-1">
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </div>
              </form>
            )}

            <div className="relative pl-6 border-l-2 border-[#c86d3b] space-y-4">
              {timelineEntries.map((entry) => (
                <div key={entry.id} className="relative rounded-xl bg-[#24150f] border border-[#4b2e21] p-4">
                  <span className="absolute -left-[31px] top-5 w-3.5 h-3.5 rounded-full bg-[#ffd875] border-2 border-[#1a100c]" />
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#f2a65a]">
                    <span className="uppercase tracking-wider">{entry.category}</span>
                    <span>{entry.eventDate}</span>
                  </div>
                  <h3 className="font-semibold text-sm text-[#f5e8da] mt-1">{entry.title}</h3>
                  {entry.description && <p className="text-xs text-[#d9b99b] mt-1 leading-relaxed">{entry.description}</p>}
                </div>
              ))}
              {timelineEntries.length === 0 && (
                <p className="text-xs text-[#b89b82]">
                  Add milestones, anniversaries, first Sangli–Pune trips, or secret library notes above!
                </p>
              )}
            </div>
          </div>
        ) : (
          /* Corkboard Gallery Canvas */
          <div
            ref={boardRef}
            onPointerMove={(e) => {
              if (!dragging) return;
              const dx = e.clientX - dragging.startX;
              const dy = e.clientY - dragging.startY;
              const moved = dragging.moved || Math.hypot(dx, dy) > 4;
              setDragging({
                ...dragging,
                curX: Math.max(8, dragging.origX + dx),
                curY: Math.max(12, dragging.origY + dy),
                moved,
              });
            }}
            onPointerUp={async () => {
              if (!dragging) return;
              const item = memories.find((m) => m.id === dragging.id);
              if (dragging.moved && item) {
                await onMoveMemory(item.id, dragging.curX, dragging.curY, item.rotation);
              }
              setDragging(null);
            }}
            className="relative min-h-[540px] w-full overflow-x-auto rounded-2xl border-4 border-[#4e2f22] shadow-2xl select-none"
            style={{
              background:
                'radial-gradient(circle at 50% 10%, rgba(242, 166, 90, 0.14), transparent 55%), repeating-linear-gradient(45deg, #5e3f2b 0px, #5e3f2b 12px, #583a27 12px, #583a27 24px)',
            }}
          >
            {/* Decorative String Fairy Lights across Top of Corkboard */}
            <div className="pointer-events-none sticky top-0 left-0 right-0 flex justify-around py-2 z-10">
              {Array.from({ length: 12 }).map((_, i) => (
                <span
                  key={i}
                  className="w-2.5 h-2.5 rounded-full bg-[#ffd875] shadow-[0_0_12px_#ffd875]"
                  style={{ transform: `translateY(${Math.sin(i * 0.9) * 5}px)` }}
                />
              ))}
            </div>

            {memories.length === 0 ? (
              <div className="h-[460px] flex flex-col items-center justify-center text-center p-6 space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-[#261712]/80 border border-[#8c5c44] flex items-center justify-center text-3xl">
                  📸
                </div>
                <p className="font-pixel text-xs text-[#f5e8da]">Your Memories Wall is waiting</p>
                <p className="text-xs text-[#ebd7c3] max-w-sm">
                  Upload a photo from your favorite call, coffee date, sunset, or something that reminded you of each other.
                </p>
              </div>
            ) : (
              <div className="relative min-w-[920px] min-h-[520px]">
                {memories.map((mem, idx) => {
                  const isDragged = dragging?.id === mem.id;
                  const x = isDragged ? dragging.curX : mem.posX;
                  const y = isDragged ? dragging.curY : mem.posY;
                  const author = mem.uploadedBy === me.id ? me.displayName : partner?.displayName ?? 'Partner';

                  return (
                    <div
                      key={mem.id}
                      onPointerDown={(e) => {
                        if ((e.target as HTMLElement).closest('button')) return;
                        e.currentTarget.setPointerCapture(e.pointerId);
                        setDragging({
                          id: mem.id,
                          startX: e.clientX,
                          startY: e.clientY,
                          origX: mem.posX,
                          origY: mem.posY,
                          curX: mem.posX,
                          curY: mem.posY,
                          moved: false,
                        });
                      }}
                      style={{
                        transform: `translate(${x}px, ${y}px) rotate(${mem.rotation}deg)`,
                        zIndex: isDragged ? 30 : 10 + idx,
                      }}
                      className={`absolute top-0 left-0 w-52 bg-[#f7efe4] text-[#261712] p-2.5 pb-4 rounded-sm shadow-[0_10px_24px_rgba(0,0,0,0.5)] cursor-grab active:cursor-grabbing transition-shadow ${isDragged ? 'shadow-[0_18px_34px_rgba(0,0,0,0.72)]' : ''
                        }`}
                    >
                      {/* Pushpin */}
                      <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-[#c86d3b] border border-[#f5e8da] shadow" />

                      <div className="relative aspect-[4/3] w-full bg-[#1a100c] overflow-hidden mb-2">
                        <img
                          src={mem.imageUrl}
                          alt={mem.caption}
                          draggable={false}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setLightboxIndex(idx)}
                          title="View fullscreen"
                          className="absolute bottom-1.5 right-1.5 p-1 rounded bg-[#1a100c]/75 text-[#f5e8da] hover:bg-[#c86d3b]"
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <p className="font-hand text-lg leading-tight text-[#261712] line-clamp-2">{mem.caption}</p>
                      {mem.location && (
                        <p className="text-[10px] text-[#8c5840] flex items-center gap-0.5 mt-0.5 truncate">
                          <MapPin className="w-2.5 h-2.5 shrink-0" /> {mem.location}
                        </p>
                      )}
                      <div className="flex items-center justify-between mt-1 text-[10px] text-[#754a36]">
                        <span>{mem.memoryDate}</span>
                        <span>by {author}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Upload Modal */}
      <AnimatePresence>
        {uploadOpen && (
          <div className="fixed inset-0 z-50 bg-[#050814]/75 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.form
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onSubmit={handleUploadSubmit}
              className="w-full max-w-md cafe-panel rounded-2xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-pixel text-xs text-[#f2a65a]">Pin a Polaroid Memory</h2>
                <button type="button" onClick={() => setUploadOpen(false)} className="text-[#d9b99b]">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <label className="block rounded-xl border-2 border-dashed border-[#754a36] hover:border-[#f2a65a] p-4 text-center cursor-pointer bg-[#180f0b]">
                {previewUrl ? (
                  <img src={previewUrl} alt="Preview" className="max-h-48 mx-auto rounded-lg object-contain" />
                ) : (
                  <div className="py-6 space-y-1">
                    <ImagePlus className="w-8 h-8 text-[#f2a65a] mx-auto" />
                    <p className="text-xs text-[#f5e8da]">Choose a photograph</p>
                    <p className="text-[11px] text-[#d9b99b]">JPG, PNG, or WebP</p>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  required
                  className="hidden"
                  onChange={(e) => handleFilePick(e.target.files?.[0] ?? null)}
                />
              </label>

              <div>
                <label className="block text-xs text-[#d9b99b] mb-1">Polaroid Caption</label>
                <input
                  type="text"
                  required
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Rainy late-night call & iced lattes..."
                  className="w-full rounded-lg bg-[#160d0a] border border-[#543426] px-3 py-2 text-xs text-[#f5e8da]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs text-[#d9b99b] mb-1">Location (Optional)</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g., Pune / Sangli"
                    className="w-full rounded-lg bg-[#160d0a] border border-[#543426] px-3 py-2 text-xs text-[#f5e8da]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#d9b99b] mb-1">Memory Date</label>
                  <div className="relative">
                    <Calendar className="w-3.5 h-3.5 text-[#f2a65a] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="date"
                      required
                      value={memoryDate}
                      onChange={(e) => setMemoryDate(e.target.value)}
                      className="w-full rounded-lg bg-[#160d0a] border border-[#543426] pl-9 pr-3 py-2 text-xs text-[#f5e8da]"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#d9b99b] mb-1">Story / Note (Optional)</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  placeholder="What made this moment special..."
                  className="w-full rounded-lg bg-[#160d0a] border border-[#543426] px-3 py-2 text-xs text-[#f5e8da]"
                />
              </div>

              <button
                type="submit"
                disabled={uploading || !file}
                className="w-full cafe-btn-primary rounded-lg py-2.5 text-xs font-pixel disabled:opacity-55"
              >
                {uploading ? 'Pinning Photo...' : 'Pin to Memories Wall'}
              </button>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

      {/* Fullscreen Lightbox */}
      <AnimatePresence>
        {activeLightbox && lightboxIndex !== null && (
          <div className="fixed inset-0 z-50 bg-[#050814]/90 backdrop-blur-md flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              className="relative max-w-2xl w-full bg-[#f7efe4] text-[#261712] p-4 sm:p-6 rounded-md shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                className="absolute top-3 right-3 p-1.5 rounded-full bg-[#261712] text-[#f5e8da] hover:bg-[#c86d3b]"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="relative bg-[#140c09] rounded-sm overflow-hidden max-h-[65vh] flex items-center justify-center">
                <img
                  src={activeLightbox.imageUrl}
                  alt={activeLightbox.caption}
                  className="max-h-[65vh] w-auto object-contain"
                />
                {memories.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setLightboxIndex((lightboxIndex - 1 + memories.length) % memories.length)}
                      className="absolute left-2 p-2 rounded-full bg-[#1a100c]/75 text-[#f5e8da] hover:bg-[#c86d3b]"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setLightboxIndex((lightboxIndex + 1) % memories.length)}
                      className="absolute right-2 p-2 rounded-full bg-[#1a100c]/75 text-[#f5e8da] hover:bg-[#c86d3b]"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>

              <div className="pt-4 flex items-end justify-between gap-4">
                <div>
                  <p className="font-hand text-2xl sm:text-3xl leading-snug">{activeLightbox.caption}</p>
                  {activeLightbox.description && (
                    <p className="text-xs text-[#4a2b1d] mt-1">{activeLightbox.description}</p>
                  )}
                  <p className="text-xs text-[#754a36] mt-1">
                    {activeLightbox.memoryDate}
                    {activeLightbox.location ? ` • ${activeLightbox.location}` : ''} • Pinned by{' '}
                    {activeLightbox.uploadedBy === me.id ? me.displayName : partner?.displayName ?? 'Partner'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await onDeleteMemory(activeLightbox.id, activeLightbox.imagePath);
                    setLightboxIndex(null);
                  }}
                  className="p-2 rounded-lg text-[#9e3e47] hover:bg-[#e8d7c5]"
                  title="Remove photo"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
