import { useEffect, useRef, useState } from 'react';
import { Disc3, Mic, Pause, Play, Square, Trash2, X } from 'lucide-react';
import { soundManager } from '../../lib/audio/soundManager';
import type { UserProfile, VoiceMessageItem } from '../../types/cafe';

interface CassettePlayerModalProps {
  open: boolean;
  me: UserProfile;
  partner: UserProfile | null;
  tapes: VoiceMessageItem[];
  onClose: () => void;
  onUploadTape: (params: {
    title: string;
    audioBlob: Blob;
    durationSeconds: number;
    cassetteColor: string;
  }) => Promise<void>;
  onDeleteTape: (voiceId: string, audioPath: string) => Promise<void>;
}

const TAPE_COLORS = ['#c86d3b', '#8c4452', '#4d6f5d', '#344c7a', '#8e5d8f'];

export function CassettePlayerModal({
  open,
  me,
  partner,
  tapes,
  onClose,
  onUploadTape,
  onDeleteTape,
}: CassettePlayerModalProps) {
  const [title, setTitle] = useState('Late Night Note');
  const [color, setColor] = useState(TAPE_COLORS[0]);
  const [recording, setRecording] = useState(false);
  const [recordSecs, setRecordSecs] = useState(0);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recordStartRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      audioRef.current?.pause();
    };
  }, []);

  if (!open) return null;

  const startRecording = async () => {
    setErrorMsg(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const duration = Math.max(1, Math.round((Date.now() - recordStartRef.current) / 1000));
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
        await onUploadTape({
          title: title.trim() || 'Midnight Cassette',
          audioBlob: blob,
          durationSeconds: duration,
          cassetteColor: color,
        });
        soundManager.playChime();
      };
      recordStartRef.current = Date.now();
      setRecordSecs(0);
      setRecording(true);
      rec.start();
      recorderRef.current = rec;
      timerRef.current = window.setInterval(() => setRecordSecs((s) => s + 1), 1000);
    } catch {
      setErrorMsg('Microphone permission unavailable here — connect a mic to record real voice cassettes.');
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setRecording(false);
    recorderRef.current?.stop();
  };

  const togglePlay = (tape: VoiceMessageItem) => {
    if (playingId === tape.id) {
      audioRef.current?.pause();
      setPlayingId(null);
      return;
    }
    audioRef.current?.pause();
    const audio = new Audio(tape.audioUrl);
    audioRef.current = audio;
    audio.onended = () => setPlayingId(null);
    setPlayingId(tape.id);
    audio.play().catch(() => setPlayingId(null));
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="cafe-panel w-full max-w-xl rounded-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#543426] bg-[#1a0f0c]">
          <div className="flex items-center gap-2">
            <Disc3 className={`w-5 h-5 text-[#f2a65a] ${playingId ? 'animate-spin' : ''}`} />
            <div>
              <h3 className="font-pixel text-xs text-[#f5e8da]">Voice Cassette Deck</h3>
              <p className="text-[11px] text-[#b89b82]">
                Record voice notes onto retro magnetic tapes to replay anytime
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              audioRef.current?.pause();
              onClose();
            }}
            className="p-1.5 rounded-lg text-[#d9b99b] hover:bg-[#3a231a] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* Recorder Console */}
          <div className="rounded-2xl bg-[#180f0b] border border-[#4b2e21] p-4 space-y-3">
            <div className="flex flex-wrap gap-2 items-center justify-between">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Label your cassette..."
                className="flex-1 min-w-[160px] px-3 py-1.5 rounded-lg bg-[#24150f] border border-[#543426] text-xs text-[#f5e8da]"
              />
              <div className="flex gap-1.5">
                {TAPE_COLORS.map((tc) => (
                  <button
                    key={tc}
                    type="button"
                    onClick={() => setColor(tc)}
                    style={{ backgroundColor: tc }}
                    className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                      color === tc ? 'border-white scale-110' : 'border-transparent'
                    }`}
                  />
                ))}
              </div>
            </div>

            {errorMsg && <p className="text-xs text-[#e57c85]">{errorMsg}</p>}

            <div className="flex items-center justify-between">
              <span className="text-xs text-[#d9b99b]">
                {recording ? `● Recording... ${recordSecs}s` : 'Ready to press REC'}
              </span>
              {!recording ? (
                <button
                  type="button"
                  onClick={() => void startRecording()}
                  className="px-4 py-2 rounded-xl bg-[#b8434a] hover:bg-[#cf5158] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5" /> Record Cassette
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="px-4 py-2 rounded-xl bg-[#f2a65a] text-[#1a100c] font-bold text-xs flex items-center gap-1.5 animate-pulse cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5" /> Stop &amp; Save Tape
                </button>
              )}
            </div>
          </div>

          {/* Recorded Cassettes Shelf */}
          <div className="space-y-2.5">
            {tapes.map((tape) => {
              const isPlaying = playingId === tape.id;
              return (
                <div
                  key={tape.id}
                  style={{ borderColor: tape.cassetteColor }}
                  className="rounded-xl bg-[#24150f] border-2 p-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      style={{ backgroundColor: tape.cassetteColor }}
                      className="w-12 h-8 rounded-lg flex items-center justify-around px-1.5 shrink-0 border border-black/30"
                    >
                      <span className={`w-2.5 h-2.5 rounded-full bg-[#1a100c] ${isPlaying ? 'animate-spin' : ''}`} />
                      <span className={`w-2.5 h-2.5 rounded-full bg-[#1a100c] ${isPlaying ? 'animate-spin' : ''}`} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#f5e8da] truncate">{tape.title}</p>
                      <p className="text-[10px] text-[#b89b82]">
                        {tape.senderId === me.id ? me.displayName : partner?.displayName ?? 'Partner'} ·{' '}
                        {tape.durationSeconds}s · {new Date(tape.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => togglePlay(tape)}
                      className="px-3 py-1.5 rounded-lg bg-[#f2a65a] text-[#1a100c] text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      {isPlaying ? 'Pause' : 'Play'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteTape(tape.id, tape.audioPath)}
                      className="p-1.5 rounded-lg text-[#a78b73] hover:text-[#e57c85] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
            {tapes.length === 0 && (
              <p className="text-center text-xs text-[#9b826c] py-6">
                No cassette tapes recorded yet. Leave a warm goodnight voice note!
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
