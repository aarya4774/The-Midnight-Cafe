import { useState } from 'react';
import { motion } from 'framer-motion';
import { Send, Sparkles, Star, X } from 'lucide-react';
import { STARGAZING_PROMPTS } from '../../data/catalog';
import { soundManager } from '../../lib/audio/soundManager';

interface StargazingOverlayProps {
  open: boolean;
  onClose: () => void;
  onSendPromptReply: (message: string) => Promise<void>;
}

const CONSTELLATIONS = [
  { name: 'The Sangli–Pune Bridge', stars: [[18, 52], [32, 44], [49, 41], [66, 33], [80, 24]] },
  { name: 'Midnight Teacup', stars: [[24, 24], [30, 32], [38, 32], [44, 24], [34, 18]] },
  { name: 'Velvet Heart', stars: [[64, 62], [70, 56], [76, 62], [70, 72]] },
];

export function StargazingOverlay({ open, onClose, onSendPromptReply }: StargazingOverlayProps) {
  const [promptIdx, setPromptIdx] = useState(0);
  const [thought, setThought] = useState('');
  const [activeConstellation, setActiveConstellation] = useState(0);
  const [shootingStarKey, setShootingStarKey] = useState(0);

  if (!open) return null;

  const prompt = STARGAZING_PROMPTS[promptIdx % STARGAZING_PROMPTS.length];

  const handleMakeWish = () => {
    soundManager.playChime();
    setShootingStarKey((k) => k + 1);
    setActiveConstellation((i) => (i + 1) % CONSTELLATIONS.length);
  };

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-b from-[#040713] via-[#0a1126] to-[#131936] flex flex-col justify-between p-5 overflow-hidden">
      {/* Starry Field */}
      <svg viewBox="0 0 100 80" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none">
        {Array.from({ length: 42 }, (_, i) => {
          const cx = ((i * 23 + 7) % 94) + 3;
          const cy = ((i * 19 + 11) % 72) + 3;
          const r = i % 4 === 0 ? 0.42 : 0.25;
          return <circle key={i} cx={cx} cy={cy} r={r} fill="#fff3c9" opacity={0.45 + (i % 5) * 0.1} />;
        })}

        {CONSTELLATIONS[activeConstellation].stars.map(([x, y], idx, arr) => {
          const next = arr[idx + 1];
          return (
            <g key={idx}>
              {next && (
                <line
                  x1={x}
                  y1={y}
                  x2={next[0]}
                  y2={next[1]}
                  stroke="#ffd875"
                  strokeOpacity="0.45"
                  strokeWidth="0.28"
                  strokeDasharray="1 0.8"
                />
              )}
              <circle cx={x} cy={y} r="0.7" fill="#ffd875" />
            </g>
          );
        })}
      </svg>

      {shootingStarKey > 0 && (
        <motion.div
          key={shootingStarKey}
          initial={{ x: '10%', y: '14%', opacity: 1 }}
          animate={{ x: '86%', y: '48%', opacity: 0 }}
          transition={{ duration: 1.1, ease: 'easeOut' }}
          className="absolute w-24 h-0.5 bg-gradient-to-r from-transparent via-[#ffd875] to-white pointer-events-none rotate-12"
        />
      )}

      {/* Top Controls */}
      <div className="relative z-10 flex items-center justify-between max-w-4xl w-full mx-auto">
        <div className="flex items-center gap-2 text-[#ffd875]">
          <Star className="w-5 h-5" />
          <div>
            <h2 className="font-pixel text-xs sm:text-sm text-[#f5e8da]">Rooftop Stargazing Mode</h2>
            <p className="text-[11px] text-[#9fb3d9]">
              Constellation: {CONSTELLATIONS[activeConstellation].name}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="px-3 py-1.5 rounded-xl bg-[#18223d] border border-[#4a5c8a] text-xs text-[#e8ecf7] flex items-center gap-1 cursor-pointer"
        >
          <X className="w-4 h-4" /> Return Inside
        </button>
      </div>

      {/* Prompt & Wish Box */}
      <div className="relative z-10 max-w-xl w-full mx-auto bg-[#0d152b]/85 border border-[#4c6196] rounded-2xl p-5 backdrop-blur-md space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] uppercase tracking-widest text-[#ffd875]">Tonight&apos;s Sky Question</span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleMakeWish}
              className="px-2.5 py-1 rounded-lg bg-[#23325c] hover:bg-[#31457d] text-[11px] text-[#ffd875] flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3 h-3" /> Shooting Star
            </button>
            <button
              type="button"
              onClick={() => setPromptIdx((i) => i + 1)}
              className="px-2.5 py-1 rounded-lg bg-[#192442] text-[11px] text-[#c7d6f5] cursor-pointer"
            >
              Next Prompt
            </button>
          </div>
        </div>

        <p className="text-sm sm:text-base font-serif text-[#f5e8da]">&ldquo;{prompt}&rdquo;</p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!thought.trim()) return;
            soundManager.playChime();
            void onSendPromptReply(`🌠 Stargazing: "${thought.trim()}"`);
            setThought('');
          }}
          className="flex gap-2"
        >
          <input
            value={thought}
            onChange={(e) => setThought(e.target.value)}
            placeholder="Share your answer under the stars..."
            className="flex-1 px-3 py-2 rounded-xl bg-[#070b18] border border-[#3e5080] text-xs text-[#f5e8da]"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#ffd875] text-[#090e1c] font-bold text-xs flex items-center gap-1 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" /> Share
          </button>
        </form>
      </div>
    </div>
  );
}
