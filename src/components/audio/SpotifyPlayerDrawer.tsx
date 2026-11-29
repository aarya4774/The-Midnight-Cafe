import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Disc3, ExternalLink, Link2, Music, X, VolumeX } from 'lucide-react';
import { SPOTIFY_PRESETS } from '../../data/catalog';
import { parseSpotifyEmbed } from '../../lib/spotify';
import { soundManager } from '../../lib/audio/soundManager';

interface SpotifyPlayerDrawerProps {
  open: boolean;
  spotifyUrl: string | null | undefined;
  spotifyTitle: string | null | undefined;
  builtInMusicMuted: boolean;
  onClose: () => void;
  onSelectSpotify: (url: string | null, title: string | null) => Promise<void>;
  onPauseBuiltInMusic: () => void;
}

export function SpotifyPlayerDrawer({
  open,
  spotifyUrl,
  spotifyTitle,
  builtInMusicMuted,
  onClose,
  onSelectSpotify,
  onPauseBuiltInMusic,
}: SpotifyPlayerDrawerProps) {
  const [customInput, setCustomInput] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [error, setError] = useState<string | null>(null);

  const parsed = spotifyUrl ? parseSpotifyEmbed(spotifyUrl) : null;

  const handleApplyCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = parseSpotifyEmbed(customInput);
    if (!res) {
      setError('Paste a valid Spotify track, playlist, or album link (e.g. https://open.spotify.com/track/...)');
      return;
    }
    soundManager.playChime();
    await onSelectSpotify(res.openUrl, customTitle.trim() || `Shared Spotify ${res.kind}`);
    setCustomInput('');
    setCustomTitle('');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 18, scale: 0.96 }}
          className="fixed bottom-16 left-3 right-3 sm:right-auto sm:w-[390px] z-30 cafe-panel rounded-2xl p-4 space-y-3.5 max-h-[78vh] overflow-y-auto"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#1db954]/20 border border-[#1db954]/60 flex items-center justify-center">
                <Disc3 className="w-4 h-4 text-[#1db954]" />
              </div>
              <div>
                <h3 className="font-pixel text-xs text-[#f5e8da]">Midnight Spotify Jukebox</h3>
                <p className="text-[11px] text-[#d9b99b]">Shared soundtrack synced for both of you</p>
              </div>
            </div>
            <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-[#3a231a] text-[#d9b99b]">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Embedded Spotify Player */}
          {parsed ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#f2a65a] truncate">{spotifyTitle || 'Now Spinning'}</span>
                <div className="flex items-center gap-2 shrink-0">
                  {!builtInMusicMuted && (
                    <button
                      type="button"
                      onClick={onPauseBuiltInMusic}
                      className="text-[10px] px-2 py-0.5 rounded bg-[#2a1913] border border-[#754a36] text-[#ebd7c3] hover:border-[#f2a65a] flex items-center gap-1"
                      title="Mute built-in lo-fi music while keeping rain & fireplace"
                    >
                      <VolumeX className="w-3 h-3" />
                      Mute Lo-Fi Loop
                    </button>
                  )}
                  <a
                    href={parsed.openUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] text-[#1db954] hover:underline flex items-center gap-1"
                  >
                    Open <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
              <iframe
                title="Spotify Midnight Café Soundtrack"
                src={parsed.embedUrl}
                width="100%"
                height="152"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
                className="rounded-xl border border-[#543426] bg-[#120b08]"
              />
            </div>
          ) : (
            <div className="rounded-xl bg-[#180f0b] border border-[#543426] p-3 text-xs text-[#d9b99b] text-center">
              Pick a curated Spotify soundtrack below or paste your favorite song/playlist link to share!
            </div>
          )}

          {/* Curated Café Soundtracks */}
          <div className="space-y-1.5">
            <p className="font-pixel text-[10px] text-[#f2a65a] uppercase">Café Soundtracks</p>
            <div className="grid grid-cols-1 gap-1.5">
              {SPOTIFY_PRESETS.map((preset) => {
                const active = spotifyUrl === preset.url;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={async () => {
                      soundManager.playClick();
                      await onSelectSpotify(preset.url, preset.title);
                    }}
                    className={`text-left rounded-xl px-3 py-2 border transition flex items-center justify-between gap-2 ${
                      active
                        ? 'bg-[#3d251b] border-[#1db954]'
                        : 'bg-[#1a100c] border-[#4e2f22] hover:border-[#f2a65a]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-base">{preset.emoji}</span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#f5e8da] truncate">{preset.title}</p>
                        <p className="text-[10px] text-[#d9b99b] truncate">{preset.subtitle}</p>
                      </div>
                    </div>
                    <Music className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#1db954]' : 'text-[#8c5c44]'}`} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Paste Any Spotify Song / Playlist */}
          <form onSubmit={handleApplyCustom} className="space-y-2 pt-2 border-t border-[#543426]">
            <p className="font-pixel text-[10px] text-[#d9b99b] flex items-center gap-1">
              <Link2 className="w-3 h-3 text-[#f2a65a]" />
              Share Any Song or Playlist from Spotify
            </p>
            <input
              type="text"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              placeholder="https://open.spotify.com/track/..."
              className="w-full rounded-lg bg-[#140c09] border border-[#543426] px-2.5 py-1.5 text-xs text-[#f5e8da] focus:outline-none focus:border-[#1db954]"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="Label (optional, e.g. Our Song)"
                className="flex-1 rounded-lg bg-[#140c09] border border-[#543426] px-2.5 py-1.5 text-xs text-[#f5e8da]"
              />
              <button type="submit" className="cafe-btn-primary rounded-lg px-3 py-1.5 text-xs font-pixel">
                Play
              </button>
            </div>
            {error && <p className="text-[11px] text-[#ffd7db]">{error}</p>}
          </form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
