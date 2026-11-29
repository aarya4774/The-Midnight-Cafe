import { useEffect, useRef, useState } from 'react';
import { Film, Maximize2, Pause, Play, Send, X } from 'lucide-react';
import { soundManager } from '../../lib/audio/soundManager';
import type { ChatMessage, SharedMediaSession, UserProfile } from '../../types/cafe';

interface MovieRoomModalProps {
  open: boolean;
  me: UserProfile;
  partner: UserProfile | null;
  session: SharedMediaSession;
  messages: ChatMessage[];
  onClose: () => void;
  onSyncMedia: (patch: Partial<Omit<SharedMediaSession, 'roomId' | 'updatedAt' | 'updatedBy'>>) => Promise<void>;
  onSendChat: (text: string) => Promise<void>;
}

const PRESET_FILMS = [
  {
    title: 'Big Buck Bunny (Cozy Classic Short)',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
  },
  {
    title: 'Sintel Nighttale Short',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
  },
];

export function MovieRoomModal({
  open,
  me,
  partner,
  session,
  messages,
  onClose,
  onSyncMedia,
  onSendChat,
}: MovieRoomModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [customUrl, setCustomUrl] = useState(session.movieUrl || PRESET_FILMS[0].url);
  const [customTitle, setCustomTitle] = useState(session.movieTitle || PRESET_FILMS[0].title);
  const [chatText, setChatText] = useState('');
  const [popcornBurst, setPopcornBurst] = useState<string | null>(null);

  useEffect(() => {
    const vid = videoRef.current;
    if (!open || !vid) return;
    if (Math.abs(vid.currentTime - session.movieTimeSec) > 1.8) {
      vid.currentTime = session.movieTimeSec;
    }
    if (session.moviePlaying && vid.paused) {
      vid.play().catch(() => {});
    } else if (!session.moviePlaying && !vid.paused) {
      vid.pause();
    }
  }, [open, session.moviePlaying, session.movieTimeSec, session.movieUrl]);

  if (!open) return null;

  const activeUrl = session.movieUrl || PRESET_FILMS[0].url;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="cafe-panel w-full max-w-5xl rounded-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#543426] bg-[#1a0f0c]">
          <div className="flex items-center gap-2">
            <Film className="w-5 h-5 text-[#f2a65a]" />
            <div>
              <h3 className="font-pixel text-xs text-[#f5e8da]">Private Midnight Movie Room</h3>
              <p className="text-[11px] text-[#b89b82]">
                Synchronized video playback, popcorn button &amp; theater reactions for two
              </p>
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

        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-3">
          {/* Video Screen */}
          <div className="lg:col-span-2 p-4 space-y-3 bg-[#0e0a09]">
            <div className="relative rounded-xl overflow-hidden bg-black border border-[#4b2e21]">
              <video
                ref={videoRef}
                src={activeUrl}
                controls
                className="w-full aspect-video bg-black"
                onPlay={() =>
                  void onSyncMedia({
                    movieUrl: activeUrl,
                    moviePlaying: true,
                    movieTimeSec: videoRef.current?.currentTime ?? 0,
                  })
                }
                onPause={() =>
                  void onSyncMedia({
                    movieUrl: activeUrl,
                    moviePlaying: false,
                    movieTimeSec: videoRef.current?.currentTime ?? 0,
                  })
                }
              />
              {popcornBurst && (
                <div className="absolute top-3 right-3 px-3 py-1 rounded-full bg-[#3a231a]/90 border border-[#ffd875] text-xs text-[#ffd875] animate-bounce">
                  {popcornBurst}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void onSyncMedia({
                      movieUrl: activeUrl,
                      moviePlaying: !session.moviePlaying,
                      movieTimeSec: videoRef.current?.currentTime ?? 0,
                    })
                  }
                  className="cafe-btn-primary rounded-lg px-3 py-1.5 text-xs font-pixel flex items-center gap-1"
                >
                  {session.moviePlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {session.moviePlaying ? 'Pause Together' : 'Play Together'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playChime();
                    setPopcornBurst('🍿 Shared buttery midnight popcorn!');
                    void onSendChat('🍿 passed warm butter popcorn!');
                    window.setTimeout(() => setPopcornBurst(null), 2600);
                  }}
                  className="cafe-btn rounded-lg px-3 py-1.5 text-xs cursor-pointer"
                >
                  🍿 Pass Popcorn
                </button>
                <button
                  type="button"
                  onClick={() => videoRef.current?.requestFullscreen?.()}
                  className="cafe-btn rounded-lg px-2.5 py-1.5 text-xs cursor-pointer"
                  title="Fullscreen"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex gap-1">
                {['❤️', '😂', '😮', '🥹'].map((emo) => (
                  <button
                    key={emo}
                    type="button"
                    onClick={() => {
                      soundManager.playClick();
                      setPopcornBurst(`${emo} from ${me.displayName}`);
                      void onSendChat(`${emo} (Movie Reaction)`);
                      window.setTimeout(() => setPopcornBurst(null), 2200);
                    }}
                    className="w-8 h-8 rounded-lg bg-[#24150f] hover:bg-[#3a231a] border border-[#4b2e21] text-sm cursor-pointer"
                  >
                    {emo}
                  </button>
                ))}
              </div>
            </div>

            {/* Stream Selector */}
            <div className="flex flex-wrap gap-2 pt-2 border-t border-[#382319]">
              {PRESET_FILMS.map((film) => (
                <button
                  key={film.url}
                  type="button"
                  onClick={() => {
                    setCustomUrl(film.url);
                    setCustomTitle(film.title);
                    void onSyncMedia({ movieUrl: film.url, movieTitle: film.title, movieTimeSec: 0, moviePlaying: false });
                  }}
                  className="px-2.5 py-1 rounded bg-[#24150f] border border-[#4b2e21] text-[11px] text-[#e3cbb1] hover:border-[#f2a65a] cursor-pointer"
                >
                  {film.title}
                </button>
              ))}
              <div className="w-full flex gap-2 mt-1">
                <input
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  placeholder="Paste direct .mp4 / .webm stream URL..."
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#180f0b] border border-[#4b2e21] text-xs text-[#f5e8da]"
                />
                <button
                  type="button"
                  onClick={() =>
                    void onSyncMedia({ movieUrl: customUrl, movieTitle: customTitle, movieTimeSec: 0 })
                  }
                  className="cafe-btn rounded-lg px-3 py-1.5 text-xs cursor-pointer"
                >
                  Load Video
                </button>
              </div>
            </div>
          </div>

          {/* Theater Side Chat */}
          <div className="p-4 flex flex-col justify-between border-l border-[#4b2e21] bg-[#160e0b] min-h-[300px]">
            <div className="space-y-2 overflow-y-auto max-h-80 pr-1">
              <p className="text-[11px] font-semibold text-[#f2a65a]">Theater Chat</p>
              {messages.slice(-18).map((m) => (
                <div key={m.id} className="text-xs bg-[#24150f] rounded-lg px-2.5 py-1.5">
                  <span className="font-semibold text-[#ffd875]">
                    {m.senderId === me.id ? me.displayName : partner?.displayName ?? 'Partner'}:{' '}
                  </span>
                  <span className="text-[#f5e8da]">{m.content}</span>
                </div>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!chatText.trim()) return;
                void onSendChat(chatText.trim());
                setChatText('');
              }}
              className="flex gap-2 pt-3"
            >
              <input
                value={chatText}
                onChange={(e) => setChatText(e.target.value)}
                placeholder="Whisper during the film..."
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#100907] border border-[#4b2e21] text-xs text-[#f5e8da]"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-[#f2a65a] text-[#1a100c] text-xs font-bold cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
