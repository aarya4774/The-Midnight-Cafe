import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Heart, MapPin, Plus, Sparkles, Train, Trash2 } from 'lucide-react';
import { SANGLI_PUNE_ROUTE } from '../../data/catalog';
import { soundManager } from '../../lib/audio/soundManager';
import type { RoomMapConfig, UserProfile } from '../../types/cafe';

interface DistanceMapViewProps {
  me: UserProfile;
  partner: UserProfile | null;
  mapConfig: RoomMapConfig;
  onUpdateMapConfig: (next: RoomMapConfig) => Promise<void>;
  onWinBeans: (beans: number) => void;
  onCompleteTrainTrip: () => Promise<void>;
}

const TRAIN_STOPS = [
  { name: 'Sangli Station', desc: 'Boarding the Sahyadri night express with masala chai ☕' },
  { name: 'Miraj Junction', desc: 'Watch golden platform lanterns glide past the window 🏮' },
  { name: 'Karad Valley', desc: 'Warm midnight rain taps on the sleeper coach glass 🌧️' },
  { name: 'Satara Hills', desc: 'Spot constellations above the Western Ghats ✨' },
  { name: 'Pune Junction', desc: 'Stepping onto the platform into a warm hug 🫂' },
];

export function DistanceMapView({
  me,
  partner,
  mapConfig,
  onUpdateMapConfig,
  onWinBeans,
  onCompleteTrainTrip,
}: DistanceMapViewProps) {
  const [nowMs, setNowMs] = useState(Date.now());
  const [newWishPlace, setNewWishPlace] = useState('');
  const [newVisitTitle, setNewVisitTitle] = useState('');
  const [newVisitDate, setNewVisitDate] = useState('');

  // Virtual Train Mini-Game state
  const [trainStopIdx, setTrainStopIdx] = useState<number | null>(null);
  const [trainDoneBanner, setTrainDoneBanner] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const nextMeetMs = mapConfig.nextMeetingDate ? new Date(mapConfig.nextMeetingDate).getTime() : null;
  const remainingMs = nextMeetMs ? Math.max(0, nextMeetMs - nowMs) : 0;
  const days = Math.floor(remainingMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((remainingMs / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((remainingMs / (1000 * 60)) % 60);

  const handleAddPlace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWishPlace.trim()) return;
    soundManager.playClick();
    await onUpdateMapConfig({
      ...mapConfig,
      wishlistPlaces: [...mapConfig.wishlistPlaces, newWishPlace.trim()],
    });
    setNewWishPlace('');
  };

  const handleAddVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVisitTitle.trim() || !newVisitDate) return;
    soundManager.playChime();
    await onUpdateMapConfig({
      ...mapConfig,
      plannedVisits: [
        ...mapConfig.plannedVisits,
        { id: `${Date.now()}`, title: newVisitTitle.trim(), date: newVisitDate },
      ],
    });
    setNewVisitTitle('');
    setNewVisitDate('');
  };

  const handleAdvanceTrain = async () => {
    if (trainStopIdx === null) {
      soundManager.playClick();
      setTrainDoneBanner(false);
      setTrainStopIdx(0);
      return;
    }
    if (trainStopIdx < TRAIN_STOPS.length - 1) {
      soundManager.playChime();
      setTrainStopIdx(trainStopIdx + 1);
      return;
    }
    // Reached Pune!
    soundManager.playGameWin();
    onWinBeans(20);
    setTrainStopIdx(null);
    setTrainDoneBanner(true);
    await onUpdateMapConfig({
      ...mapConfig,
      trainTripsCompleted: (mapConfig.trainTripsCompleted ?? 0) + 1,
    });
    await onCompleteTrainTrip();
  };

  const istTime = new Date(nowMs).toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="h-full w-full overflow-y-auto pt-20 pb-12 px-4 bg-[#0b1021]/95">
      <div className="max-w-5xl mx-auto space-y-5">
        {/* Header */}
        <div className="cafe-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#3a231a] border border-[#c86d3b] flex items-center justify-center">
              <Train className="w-6 h-6 text-[#f2a65a]" />
            </div>
            <div>
              <h1 className="font-pixel text-base text-[#f5e8da]">Sangli ↔ Pune Connection Map</h1>
              <p className="text-xs text-[#d9b99b]">
                ~{SANGLI_PUNE_ROUTE.distanceKm} km apart · {SANGLI_PUNE_ROUTE.railDurationText} · Both clocks: {istTime} IST
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs px-3 py-1.5 rounded-xl bg-[#180f0b] border border-[#543426] text-[#ffd875]">
              🚂 {mapConfig.trainTripsCompleted ?? 0} Express Trips Taken
            </span>
          </div>
        </div>

        {/* Illustrated Custom Sahyadri Rail Map */}
        <div className="cafe-panel rounded-3xl p-5 relative overflow-hidden bg-gradient-to-br from-[#101c2d] via-[#1b2236] to-[#2b1c18]">
          <svg viewBox="0 0 720 340" className="w-full h-auto max-h-72">
            {/* Soft rolling Sahyadri hills */}
            <path d="M0 290 Q 180 210 380 265 T 720 220 L 720 340 L 0 340 Z" fill="#182b24" opacity="0.7" />
            <path d="M0 315 Q 240 250 520 295 T 720 275 L 720 340 L 0 340 Z" fill="#21382d" opacity="0.8" />

            {/* Stars */}
            {[80, 190, 310, 460, 610].map((sx, idx) => (
              <circle key={sx} cx={sx} cy={35 + (idx % 3) * 28} r="2" fill="#ffd875" opacity="0.8" />
            ))}

            {/* Railway Path */}
            <path
              id="railPath"
              d="M 160 250 C 270 230, 410 150, 560 120"
              fill="none"
              stroke="#c86d3b"
              strokeWidth="4"
              strokeDasharray="10 8"
            />

            {/* Sangli Illustrated Home */}
            <g transform="translate(120, 210)">
              <rect x="0" y="25" width="76" height="48" rx="6" fill="#4f2d1f" stroke="#f2a65a" strokeWidth="2" />
              <polygon points="-6,25 38,-6 82,25" fill="#b8434a" />
              <rect x="28" y="45" width="20" height="28" fill="#ffd875" opacity="0.85" />
              <text x="38" y="92" textAnchor="middle" fill="#f5e8da" fontSize="13" fontWeight="bold">
                Sangli ({me.city.toLowerCase().includes('sangli') ? me.displayName : partner?.displayName ?? 'Player 1'})
              </text>
            </g>

            {/* Pune Illustrated Home */}
            <g transform="translate(525, 76)">
              <rect x="0" y="25" width="76" height="48" rx="6" fill="#2b3d59" stroke="#85b3e8" strokeWidth="2" />
              <polygon points="-6,25 38,-6 82,25" fill="#c86d3b" />
              <rect x="28" y="45" width="20" height="28" fill="#ffd875" opacity="0.85" />
              <text x="38" y="92" textAnchor="middle" fill="#f5e8da" fontSize="13" fontWeight="bold">
                Pune ({partner?.city.toLowerCase().includes('pune') ? partner.displayName : me.city.toLowerCase().includes('pune') ? me.displayName : 'Player 2'})
              </text>
            </g>

            {/* Distance Heart Pill */}
            <g transform="translate(360, 185)">
              <rect x="-54" y="-14" width="108" height="28" rx="14" fill="#180f0b" stroke="#f2a65a" strokeWidth="1.5" />
              <text x="0" y="5" textAnchor="middle" fill="#ffd875" fontSize="11" fontWeight="bold">
                235 km ♥ Connected
              </text>
            </g>
          </svg>

          {/* Animated Express Train */}
          <motion.div
            animate={{ left: ['22%', '74%', '22%'], top: ['67%', '31%', '67%'] }}
            transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute text-2xl pointer-events-none drop-shadow-lg -translate-x-1/2 -translate-y-1/2"
          >
            🚂
          </motion.div>
        </div>

        {/* Countdown + Virtual Train Mini-Game Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Next Meeting Countdown & Planned Visits */}
          <div className="cafe-panel rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-pixel text-xs text-[#f2a65a] flex items-center gap-1.5">
                <Calendar className="w-4 h-4" /> Next Reunion Countdown
              </h2>
              <input
                type="date"
                value={mapConfig.nextMeetingDate ?? ''}
                onChange={(e) =>
                  void onUpdateMapConfig({
                    ...mapConfig,
                    nextMeetingDate: e.target.value || null,
                  })
                }
                className="px-2.5 py-1 rounded-lg bg-[#180f0b] border border-[#543426] text-xs text-[#f5e8da]"
              />
            </div>

            {nextMeetMs ? (
              <div className="grid grid-cols-3 gap-2 text-center">
                {[
                  { label: 'Days', val: days },
                  { label: 'Hours', val: hours },
                  { label: 'Minutes', val: mins },
                ].map((box) => (
                  <div key={box.label} className="rounded-xl bg-[#180f0b] border border-[#4b2e21] py-3">
                    <p className="font-pixel text-lg text-[#ffd875]">{box.val}</p>
                    <p className="text-[11px] text-[#c4a78e]">{box.label}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#b89b82]">
                Pick your next Sangli–Pune meeting date above to start the live countdown!
              </p>
            )}

            <form onSubmit={(e) => void handleAddVisit(e)} className="flex flex-wrap gap-2">
              <input
                value={newVisitTitle}
                onChange={(e) => setNewVisitTitle(e.target.value)}
                placeholder="Upcoming visit or trip..."
                className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-lg bg-[#180f0b] border border-[#543426] text-xs text-[#f5e8da]"
              />
              <input
                type="date"
                value={newVisitDate}
                onChange={(e) => setNewVisitDate(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-[#180f0b] border border-[#543426] text-xs text-[#f5e8da]"
              />
              <button type="submit" className="cafe-btn-primary rounded-lg px-3 py-1.5 text-xs font-pixel">
                <Plus className="w-3.5 h-3.5" />
              </button>
            </form>

            <div className="space-y-1.5">
              {mapConfig.plannedVisits.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-[#180f0b] border border-[#3d251b] text-xs"
                >
                  <span className="text-[#f5e8da]">{v.title}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[#f2a65a]">{v.date}</span>
                    <button
                      type="button"
                      onClick={() =>
                        void onUpdateMapConfig({
                          ...mapConfig,
                          plannedVisits: mapConfig.plannedVisits.filter((pv) => pv.id !== v.id),
                        })
                      }
                      className="text-[#a78b73] hover:text-[#e57c85] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Virtual Express Train Journey + Wishlist */}
          <div className="space-y-4">
            {/* Playable Train Journey Mini-Game */}
            <div className="cafe-panel rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-pixel text-xs text-[#f2a65a] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" /> Virtual Express Train Ride
                </h2>
                <span className="text-[11px] text-[#ffd875]">+20 🪙</span>
              </div>

              {trainStopIdx !== null ? (
                <div className="rounded-xl bg-[#180f0b] border border-[#f2a65a] p-3.5 space-y-2">
                  <div className="flex justify-between text-xs text-[#f2a65a] font-semibold">
                    <span>
                      Stop {trainStopIdx + 1}/{TRAIN_STOPS.length}: {TRAIN_STOPS[trainStopIdx].name}
                    </span>
                    <span>🚂</span>
                  </div>
                  <p className="text-xs text-[#f5e8da]">{TRAIN_STOPS[trainStopIdx].desc}</p>
                  <div className="w-full h-2 rounded-full bg-[#2b1a12] overflow-hidden">
                    <div
                      className="h-full bg-[#f2a65a] transition-all"
                      style={{ width: `${((trainStopIdx + 1) / TRAIN_STOPS.length) * 100}%` }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleAdvanceTrain()}
                    className="w-full py-2 rounded-xl bg-[#f2a65a] text-[#1a100c] font-bold text-xs cursor-pointer"
                  >
                    {trainStopIdx < TRAIN_STOPS.length - 1 ? 'Chug to Next Station →' : 'Arrive at Pune Station! 🎉'}
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {trainDoneBanner && (
                    <p className="text-xs text-[#7eb088] flex items-center gap-1">
                      <Heart className="w-3.5 h-3.5" /> Arrived safely together! Earned +20 Café Coins!
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleAdvanceTrain()}
                    className="w-full cafe-btn-primary rounded-xl py-2.5 text-xs font-pixel"
                  >
                    Board Sangli → Pune Midnight Express 🚂
                  </button>
                </div>
              )}
            </div>

            {/* Travel Wishlist */}
            <div className="cafe-panel rounded-2xl p-5 space-y-3">
              <h2 className="font-pixel text-xs text-[#f2a65a] flex items-center gap-1.5">
                <MapPin className="w-4 h-4" /> Shared Travel Wishlist
              </h2>
              <form onSubmit={(e) => void handleAddPlace(e)} className="flex gap-2">
                <input
                  value={newWishPlace}
                  onChange={(e) => setNewWishPlace(e.target.value)}
                  placeholder="Add a destination (e.g., Mahabaleshwar)..."
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#180f0b] border border-[#543426] text-xs text-[#f5e8da]"
                />
                <button type="submit" className="cafe-btn-primary rounded-lg px-3 py-1.5 text-xs font-pixel">
                  Add
                </button>
              </form>
              <div className="flex flex-wrap gap-1.5">
                {mapConfig.wishlistPlaces.map((place, idx) => (
                  <span
                    key={`${place}-${idx}`}
                    className="px-2.5 py-1 rounded-full bg-[#24150f] border border-[#4b2e21] text-xs text-[#e3cbb1] flex items-center gap-1.5"
                  >
                    {place}
                    <button
                      type="button"
                      onClick={() =>
                        void onUpdateMapConfig({
                          ...mapConfig,
                          wishlistPlaces: mapConfig.wishlistPlaces.filter((_, i) => i !== idx),
                        })
                      }
                      className="text-[#8d725b] hover:text-[#e57c85] cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
