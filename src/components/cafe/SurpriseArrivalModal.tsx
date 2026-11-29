import { useState } from 'react';
import { motion } from 'framer-motion';
import { Gift, Send, Sparkles, X } from 'lucide-react';
import { soundManager } from '../../lib/audio/soundManager';
import type { SurpriseDelivery, SurpriseKind, UserProfile } from '../../types/cafe';

interface SurpriseArrivalModalProps {
  open: boolean;
  me: UserProfile;
  partner: UserProfile | null;
  incomingSurprise: SurpriseDelivery | null;
  onClose: () => void;
  onOpenSurprise: (id: string) => Promise<void>;
  onSendSurprise: (params: { kind: SurpriseKind; title: string; message: string }) => Promise<void>;
}

const SURPRISE_OPTIONS: Array<{ kind: SurpriseKind; label: string; emoji: string }> = [
  { kind: 'flower', label: 'Bouquet of Roses', emoji: '💐' },
  { kind: 'gift', label: 'Wrapped Care Box', emoji: '🎁' },
  { kind: 'coffee', label: 'Warm Brew Voucher', emoji: '☕' },
  { kind: 'letter', label: 'Secret Ribbon Note', emoji: '💌' },
];

export function SurpriseArrivalModal({
  open,
  partner,
  incomingSurprise,
  onClose,
  onOpenSurprise,
  onSendSurprise,
}: SurpriseArrivalModalProps) {
  const [kind, setKind] = useState<SurpriseKind>('flower');
  const [title, setTitle] = useState('A Midnight Surprise For You');
  const [message, setMessage] = useState('');
  const [unwrapped, setUnwrapped] = useState(false);

  if (!open && !incomingSurprise) return null;

  // Priority: Show un-opened surprise arrival gift box!
  if (incomingSurprise) {
    const emoji = SURPRISE_OPTIONS.find((o) => o.kind === incomingSurprise.kind)?.emoji ?? '🎁';
    return (
      <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="cafe-panel max-w-md w-full rounded-3xl p-6 text-center space-y-4 border-2 border-[#ffd875]"
        >
          <div className="text-5xl animate-bounce">{unwrapped ? emoji : '🎁'}</div>
          <p className="text-[11px] uppercase tracking-widest text-[#f2a65a]">
            Surprise Delivery from {partner?.displayName ?? 'Your Partner'}
          </p>
          <h3 className="font-pixel text-sm text-[#f5e8da]">{incomingSurprise.title}</h3>
          {unwrapped ? (
            <>
              <p className="text-sm text-[#ebd7c3] bg-[#180f0b] rounded-xl p-4 border border-[#4b2e21]">
                {incomingSurprise.message || 'Sent with love across the night sky.'}
              </p>
              <button
                type="button"
                onClick={async () => {
                  await onOpenSurprise(incomingSurprise.id);
                  setUnwrapped(false);
                }}
                className="w-full cafe-btn-primary rounded-xl py-2.5 text-xs font-pixel"
              >
                Keep in Memories &amp; Close ✨
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                soundManager.playGameWin();
                setUnwrapped(true);
              }}
              className="w-full cafe-btn-primary rounded-xl py-2.5 text-xs font-pixel"
            >
              Unwrap Surprise ✨
            </button>
          )}
        </motion.div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="cafe-panel max-w-md w-full rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#543426] bg-[#1a0f0c]">
          <div className="flex items-center gap-2">
            <Gift className="w-5 h-5 text-[#f2a65a]" />
            <h3 className="font-pixel text-xs text-[#f5e8da]">Send a Surprise Delivery</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#d9b99b] hover:bg-[#3a231a] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await onSendSurprise({
              kind,
              title: title.trim() || 'Midnight Surprise',
              message: message.trim(),
            });
            soundManager.playChime();
            setMessage('');
            onClose();
          }}
          className="p-5 space-y-4"
        >
          <div className="grid grid-cols-2 gap-2">
            {SURPRISE_OPTIONS.map((opt) => (
              <button
                key={opt.kind}
                type="button"
                onClick={() => setKind(opt.kind)}
                className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 cursor-pointer ${
                  kind === opt.kind
                    ? 'bg-[#3a231a] border-[#ffd875] text-[#ffd875]'
                    : 'bg-[#180f0b] border-[#4b2e21] text-[#d9b99b]'
                }`}
              >
                <span className="text-lg">{opt.emoji}</span>
                <span>{opt.label}</span>
              </button>
            ))}
          </div>

          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            placeholder="Surprise headline..."
            className="w-full px-3 py-2 rounded-xl bg-[#180f0b] border border-[#543426] text-xs text-[#f5e8da]"
          />

          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            placeholder="Sweet message inside the ribbon..."
            className="w-full px-3 py-2 rounded-xl bg-[#180f0b] border border-[#543426] text-xs text-[#f5e8da]"
          />

          <button type="submit" className="w-full cafe-btn-primary rounded-xl py-2.5 text-xs font-pixel flex items-center justify-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Send Gift Box <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
