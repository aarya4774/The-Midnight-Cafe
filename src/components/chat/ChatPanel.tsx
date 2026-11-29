import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageCircle, Send, Gift, Sparkles, ChevronDown, SmilePlus } from 'lucide-react';
import { QUICK_MESSAGES, VIRTUAL_GIFTS } from '../../data/catalog';
import { soundManager } from '../../lib/audio/soundManager';
import type { ChatMessage, UserProfile } from '../../types/cafe';

interface ChatPanelProps {
  messages: ChatMessage[];
  me: UserProfile;
  partner: UserProfile | null;
  partnerTyping: boolean;
  windowTogether: boolean;
  onSendMessage: (content: string, type?: ChatMessage['type'], metadata?: Record<string, unknown>) => Promise<void>;
  onToggleReaction: (messageId: string, emoji: string) => Promise<void>;
  onTypingChange: (isTyping: boolean) => void;
}

const REACTION_CHOICES = ['❤️', '☕', '🥺', '😂', '✨', '🫂'];

export function ChatPanel({
  messages,
  me,
  partner,
  partnerTyping,
  windowTogether,
  onSendMessage,
  onToggleReaction,
  onTypingChange,
}: ChatPanelProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [drawerTab, setDrawerTab] = useState<'none' | 'quick' | 'gifts'>('none');
  const [reactingMsgId, setReactingMsgId] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const lastCountRef = useRef(messages.length);
  const listEndRef = useRef<HTMLDivElement | null>(null);
  const typingTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (windowTogether && !open) {
      setOpen(true);
    }
  }, [windowTogether, open]);

  useEffect(() => {
    if (messages.length > lastCountRef.current) {
      const latest = messages[messages.length - 1];
      if (!open && latest && latest.senderId !== me.id) {
        setUnreadCount((c) => c + (messages.length - lastCountRef.current));
      }
    }
    lastCountRef.current = messages.length;
    if (open) {
      setUnreadCount(0);
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, me.id]);

  const handleDraftChange = (val: string) => {
    setDraft(val);
    onTypingChange(Boolean(val.trim()));
    if (typingTimerRef.current) window.clearTimeout(typingTimerRef.current);
    typingTimerRef.current = window.setTimeout(() => {
      onTypingChange(false);
    }, 1800);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft('');
    onTypingChange(false);
    soundManager.playClick();
    await onSendMessage(text, 'text');
  };

  return (
    <div className="fixed bottom-3 right-3 z-30 flex flex-col items-end">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.96 }}
            className="w-[calc(100vw-24px)] sm:w-88 h-[420px] max-h-[65vh] cafe-panel rounded-2xl flex flex-col overflow-hidden mb-2"
          >
            {/* Header */}
            <div className="px-3.5 py-2.5 bg-[#2a1913] border-b border-[#543426] flex items-center justify-between">
              <div>
                <p className="font-pixel text-[11px] text-[#f5e8da]">
                  {windowTogether ? 'Window Whisper Chat' : 'Café Chat'}
                </p>
                <p className="text-[11px] text-[#f2a65a] h-4">
                  {partnerTyping ? `${partner?.displayName ?? 'Partner'} is typing...` : partner ? `With ${partner.displayName}` : 'Private room'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 rounded-lg hover:bg-[#3d241b] text-[#d9b99b]"
                title="Minimize chat"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>

            {/* Message History */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2.5 bg-[#160e0b]/85">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-4 text-xs text-[#d9b99b]/75 space-y-2">
                  <span className="text-2xl">☕</span>
                  <p>No notes passed yet tonight. Say hello, send a quick note, or drop a warm gift!</p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isMine = msg.senderId === me.id;
                  const senderName = isMine ? me.displayName : partner?.displayName ?? 'Partner';
                  const isGift = msg.type === 'gift';
                  const isAction = msg.type === 'action' || msg.type === 'system';

                  if (isAction) {
                    return (
                      <div key={msg.id} className="text-center py-0.5">
                        <span className="inline-block px-2.5 py-1 rounded-full bg-[#261712] border border-[#543426]/60 text-[11px] text-[#ebd7c3]">
                          <strong>{senderName}</strong> {msg.content}
                        </span>
                      </div>
                    );
                  }

                  return (
                    <div key={msg.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`group relative max-w-[85%] rounded-2xl px-3 py-2 text-xs shadow ${
                          isGift
                            ? 'bg-gradient-to-br from-[#522b23] to-[#3a1d19] border border-[#f2a65a]/70 text-[#fff1e3]'
                            : isMine
                              ? 'bg-[#c86d3b] text-[#1a100c] font-medium'
                              : 'bg-[#2a1b14] border border-[#5c3a28] text-[#f5e8da]'
                        }`}
                      >
                        {isGift && (
                          <p className="text-[10px] font-pixel text-[#ffd08a] mb-0.5">
                            Virtual Gift from {senderName}
                          </p>
                        )}
                        <p className="whitespace-pre-wrap break-words">{msg.content}</p>

                        {/* React button */}
                        <button
                          type="button"
                          onClick={() => setReactingMsgId(reactingMsgId === msg.id ? null : msg.id)}
                          className="opacity-0 group-hover:opacity-100 transition absolute -top-2 -right-2 w-5 h-5 rounded-full bg-[#261712] border border-[#754a36] flex items-center justify-center text-[#f2a65a]"
                          title="React"
                        >
                          <SmilePlus className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Emoji Picker */}
                      {reactingMsgId === msg.id && (
                        <div className="mt-1 flex items-center gap-1 px-2 py-1 rounded-full bg-[#261712] border border-[#754a36]">
                          {REACTION_CHOICES.map((emo) => (
                            <button
                              key={emo}
                              type="button"
                              onClick={() => {
                                onToggleReaction(msg.id, emo);
                                setReactingMsgId(null);
                              }}
                              className="hover:scale-125 transition text-sm"
                            >
                              {emo}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Active Reactions */}
                      {Object.keys(msg.reactions ?? {}).length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {Object.entries(msg.reactions).map(([emo, uids]) => (
                            <button
                              key={emo}
                              type="button"
                              onClick={() => onToggleReaction(msg.id, emo)}
                              className={`px-1.5 py-0.5 rounded-full text-[10px] border ${
                                uids.includes(me.id)
                                  ? 'bg-[#4e2f22] border-[#f2a65a] text-[#f5e8da]'
                                  : 'bg-[#1a100c] border-[#543426] text-[#d9b99b]'
                              }`}
                            >
                              {emo} {uids.length}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
              <div ref={listEndRef} />
            </div>

            {/* Quick Messages or Virtual Gifts Drawer */}
            {drawerTab !== 'none' && (
              <div className="p-2.5 bg-[#221510] border-t border-[#543426] max-h-36 overflow-y-auto">
                {drawerTab === 'quick' ? (
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_MESSAGES.map((qm) => (
                      <button
                        key={qm}
                        type="button"
                        onClick={async () => {
                          await onSendMessage(qm, 'quick');
                          setDrawerTab('none');
                        }}
                        className="px-2.5 py-1 rounded-full bg-[#3a231a] hover:bg-[#543426] border border-[#754a36] text-[11px] text-[#f5e8da]"
                      >
                        {qm}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-1.5">
                    {VIRTUAL_GIFTS.map((gift) => (
                      <button
                        key={gift.id}
                        type="button"
                        onClick={async () => {
                          soundManager.playChime();
                          await onSendMessage(`${gift.emoji} ${gift.name} — "${gift.description}"`, 'gift', {
                            giftId: gift.id,
                          });
                          setDrawerTab('none');
                        }}
                        className="text-left p-2 rounded-lg bg-[#321e17] hover:bg-[#4a2b20] border border-[#754a36] text-[11px] flex items-center gap-2"
                      >
                        <span className="text-lg">{gift.emoji}</span>
                        <span className="text-[#f5e8da] font-medium truncate">{gift.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Input Bar */}
            <form onSubmit={handleSubmit} className="p-2 bg-[#261712] border-t border-[#543426] flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setDrawerTab(drawerTab === 'quick' ? 'none' : 'quick')}
                title="Quick messages"
                className={`p-1.5 rounded-lg border ${
                  drawerTab === 'quick' ? 'bg-[#c86d3b] border-[#f2a65a] text-[#1a100c]' : 'border-[#543426] text-[#f2a65a]'
                }`}
              >
                <Sparkles className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab(drawerTab === 'gifts' ? 'none' : 'gifts')}
                title="Send virtual gift"
                className={`p-1.5 rounded-lg border ${
                  drawerTab === 'gifts' ? 'bg-[#c86d3b] border-[#f2a65a] text-[#1a100c]' : 'border-[#543426] text-[#e57c85]'
                }`}
              >
                <Gift className="w-4 h-4" />
              </button>
              <input
                type="text"
                value={draft}
                onChange={(e) => handleDraftChange(e.target.value)}
                placeholder="Write a cozy note..."
                className="flex-1 min-w-0 rounded-lg bg-[#140c09] border border-[#543426] px-2.5 py-1.5 text-xs text-[#f5e8da] focus:outline-none focus:border-[#e08e45]"
              />
              <button type="submit" className="cafe-btn-primary rounded-lg p-1.5">
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Collapsed Chat Toggle Pill */}
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setUnreadCount(0);
        }}
        className="cafe-panel rounded-full px-4 py-2.5 flex items-center gap-2 hover:border-[#f2a65a] transition shadow-xl"
      >
        <MessageCircle className="w-4 h-4 text-[#f2a65a]" />
        <span className="font-pixel text-xs text-[#f5e8da]">Chat</span>
        {unreadCount > 0 && (
          <span className="px-1.5 py-0.5 rounded-full bg-[#e57c85] text-[#1a100c] font-pixel text-[10px]">
            {unreadCount}
          </span>
        )}
      </button>
    </div>
  );
}
