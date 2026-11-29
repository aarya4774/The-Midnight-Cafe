import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CloudRain, Clock } from 'lucide-react';
import { formatDurationCompact, formatTimeInTimezone } from '../../lib/streaks';
import type { UserProfile } from '../../types/cafe';

interface WindowTogetherOverlayProps {
  active: boolean;
  me: UserProfile;
  partner: UserProfile | null;
}

export function WindowTogetherOverlay({ active, me, partner }: WindowTogetherOverlayProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!active) {
      setElapsedSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [active]);

  return (
    <AnimatePresence>
      {active && (
        <>
          {/* Translucent Animated Raindrop Streaks on Window Edges */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
          >
            <div
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 50% 50%, transparent 58%, rgba(11, 18, 42, 0.55) 100%)',
              }}
            />
            {Array.from({ length: 18 }).map((_, i) => (
              <div
                key={i}
                className="animate-window-rain absolute w-[2px] h-14 rounded-full bg-gradient-to-b from-transparent via-[#9cc4f2]/35 to-transparent"
                style={{
                  left: i % 2 === 0 ? `${3 + (i * 1.9) % 16}%` : `${81 + (i * 1.9) % 16}%`,
                  animationDuration: `${1.5 + (i % 4) * 0.4}s`,
                  animationDelay: `${(i * 0.21) % 1.5}s`,
                }}
              />
            ))}
          </motion.div>

          {/* Subtle Shared-Time Indicator Pill */}
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-20 cafe-panel-soft rounded-xl px-4 py-2 flex flex-wrap items-center justify-center gap-3 text-xs border-[#7ba7d4]/60"
          >
            <div className="flex items-center gap-1.5 text-[#9cc4f2]">
              <CloudRain className="w-3.5 h-3.5" />
              <span className="font-pixel text-[10px]">Rainy Window Together</span>
            </div>

            <div className="h-3.5 w-[1px] bg-[#543426]" />

            <div className="flex items-center gap-2 text-[#f5e8da]">
              <Clock className="w-3.5 h-3.5 text-[#f2a65a]" />
              <span>
                {me.city} <strong>{formatTimeInTimezone(me.timezone, now)}</strong>
              </span>
              {partner && (
                <>
                  <span className="text-[#8c5c44]">•</span>
                  <span>
                    {partner.city} <strong>{formatTimeInTimezone(partner.timezone, now)}</strong>
                  </span>
                </>
              )}
            </div>

            <div className="h-3.5 w-[1px] bg-[#543426] hidden sm:block" />
            <span className="text-[#f2a65a] font-pixel text-[10px]">
              {formatDurationCompact(elapsedSeconds)}
            </span>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
