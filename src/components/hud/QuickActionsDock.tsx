import { useState } from 'react';
import {
  Armchair,
  Coffee,
  Disc3,
  Film,
  Gamepad2,
  Gift,
  HeartHandshake,
  Music2,
  Sparkles,
  Star,
} from 'lucide-react';
import { SPECIAL_ACTIONS } from '../../data/catalog';
import { ZONE_DISPLAY_NAMES } from '../../game/cafeLayout';
import { soundManager } from '../../lib/audio/soundManager';
import type { CafeZone, EmoteAction, GameSession } from '../../types/cafe';

interface QuickActionsDockProps {
  currentZone: CafeZone;
  sameTableTogether: boolean;
  nearbyPrompt: { label: string; actionLabel: string; kind: string; seatId?: string } | null;
  pendingInvite: GameSession | null;
  partnerName: string;
  hasSpotifyTrack: boolean;
  petAdopted?: boolean;
  onTriggerInteract: () => void;
  onStandUp: () => void;
  onOpenDrinkMenu: () => void;
  onToggleSpotify: () => void;
  onOpenStargaze?: () => void;
  onOpenPet?: () => void;
  onOpenVoice?: () => void;
  onOpenMovie?: () => void;
  onOpenSurprise?: () => void;
  onSendEmote: (action: EmoteAction) => void;
  onAcceptInvite: (invite: GameSession) => void;
}

export function QuickActionsDock({
  currentZone,
  sameTableTogether,
  nearbyPrompt,
  pendingInvite,
  partnerName,
  hasSpotifyTrack,
  petAdopted,
  onTriggerInteract,
  onStandUp,
  onOpenDrinkMenu,
  onToggleSpotify,
  onOpenStargaze,
  onOpenPet,
  onOpenVoice,
  onOpenMovie,
  onOpenSurprise,
  onSendEmote,
  onAcceptInvite,
}: QuickActionsDockProps) {
  const [moreEmotes, setMoreEmotes] = useState(false);
  const primaryEmotes = SPECIAL_ACTIONS.slice(0, 5);
  const extraEmotes = SPECIAL_ACTIONS.slice(5);

  return (
    <div className="pointer-events-none fixed bottom-3 left-3 right-16 sm:right-auto sm:left-4 z-20 flex flex-col items-start gap-2">
      {/* Incoming Game Invite Banner */}
      {pendingInvite && (
        <div className="pointer-events-auto cafe-panel rounded-xl px-3.5 py-2 flex items-center gap-3 text-xs animate-bounce border-[#f2a65a]">
          <Gamepad2 className="w-4 h-4 text-[#f2a65a]" />
          <span className="text-[#f5e8da]">
            <strong>{partnerName}</strong> invited you to play a game!
          </span>
          <button
            type="button"
            onClick={() => onAcceptInvite(pendingInvite)}
            className="cafe-btn-primary rounded-lg px-2.5 py-1 text-[11px] font-pixel"
          >
            Join Game
          </button>
        </div>
      )}

      {/* Contextual Nearby Action */}
      {nearbyPrompt && (
        <div className="pointer-events-auto cafe-panel-soft rounded-xl px-3 py-1.5 flex items-center gap-2.5 text-xs">
          <span className="text-[#f2a65a] font-pixel text-[10px]">[E]</span>
          <span className="text-[#f5e8da]">{nearbyPrompt.label}</span>
          {nearbyPrompt.actionLabel === 'Stand Up' ? (
            <button
              type="button"
              onClick={onStandUp}
              className="cafe-btn rounded-lg px-2.5 py-1 text-[11px] font-pixel flex items-center gap-1"
            >
              <Armchair className="w-3 h-3" />
              Stand Up
            </button>
          ) : (
            <button
              type="button"
              onClick={onTriggerInteract}
              className="cafe-btn-primary rounded-lg px-2.5 py-1 text-[11px] font-pixel"
            >
              {nearbyPrompt.actionLabel}
            </button>
          )}
        </div>
      )}

      {/* Expandable 9 Additional Couple Interactions */}
      {moreEmotes && (
        <div className="pointer-events-auto cafe-panel-soft rounded-2xl p-2 flex flex-wrap gap-1.5 max-w-md shadow-xl">
          {extraEmotes.map((act) => (
            <button
              key={act.id}
              type="button"
              onClick={() => {
                soundManager.playEmote(act.id);
                onSendEmote(act.id);
                setMoreEmotes(false);
              }}
              className="px-2.5 py-1 rounded-lg bg-[#2a1a13]/90 hover:bg-[#3f261b] border border-[#543426] hover:border-[#f2a65a] text-[11px] text-[#f5e8da] flex items-center gap-1 cursor-pointer"
            >
              <span>{act.emoji}</span>
              <span>{act.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Main Dock: Zone + Quick World Buttons + Emotes */}
      <div className="pointer-events-auto cafe-panel-soft rounded-2xl px-2.5 py-1.5 flex flex-wrap items-center gap-1.5 max-w-[92vw]">
        <div className="px-2 py-1 rounded-lg bg-[#180f0b] border border-[#4b2e21] text-[11px] text-[#d9b99b] flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-[#f2a65a]" />
          <span>{ZONE_DISPLAY_NAMES[currentZone]}</span>
          {sameTableTogether && <span className="text-[#ffd875] text-[10px]">• Cozy Together ♡</span>}
        </div>

        <button
          type="button"
          onClick={onOpenDrinkMenu}
          className="cafe-btn-primary rounded-xl px-2.5 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer"
          title="Open Café Menu"
        >
          <Coffee className="w-3.5 h-3.5" />
          <span className="hidden sm:inline font-pixel text-[10px]">Menu</span>
        </button>

        {primaryEmotes.map((act) => (
          <button
            key={act.id}
            type="button"
            onClick={() => {
              soundManager.playEmote(act.id);
              onSendEmote(act.id);
            }}
            title={act.label}
            className="rounded-xl px-2 py-1.5 bg-[#2a1a13]/90 hover:bg-[#3d251b] border border-[#543426] hover:border-[#f2a65a] text-xs text-[#f5e8da] flex items-center gap-1 active:scale-95 transition cursor-pointer"
          >
            <span>{act.emoji}</span>
            <span className="hidden xl:inline text-[11px]">{act.label}</span>
          </button>
        ))}

        <button
          type="button"
          onClick={() => setMoreEmotes((v) => !v)}
          title="All 14 Couple Interactions (Hold Hands, Dance, High-Five, Sit Together...)"
          className={`rounded-xl px-2 py-1.5 text-xs border flex items-center gap-1 cursor-pointer ${
            moreEmotes
              ? 'bg-[#c86d3b] text-[#1a100c] font-bold border-[#ffd875]'
              : 'bg-[#2a1a13]/90 text-[#f2a65a] border-[#543426] hover:border-[#f2a65a]'
          }`}
        >
          <HeartHandshake className="w-3.5 h-3.5" />
        </button>

        {onOpenStargaze && (
          <button
            type="button"
            onClick={onOpenStargaze}
            title="Stargazing Mode"
            className="rounded-xl px-2 py-1.5 bg-[#18223d] hover:bg-[#24345e] border border-[#4a5c8a] text-xs text-[#ffd875] flex items-center gap-1 cursor-pointer"
          >
            <Star className="w-3.5 h-3.5" />
          </button>
        )}

        {onOpenMovie && (
          <button
            type="button"
            onClick={onOpenMovie}
            title="Private Movie Room"
            className="rounded-xl px-2 py-1.5 bg-[#29151d] hover:bg-[#3e202d] border border-[#6e394b] text-xs text-[#f28ca6] flex items-center gap-1 cursor-pointer"
          >
            <Film className="w-3.5 h-3.5" />
          </button>
        )}

        {onOpenVoice && (
          <button
            type="button"
            onClick={onOpenVoice}
            title="Voice Cassettes Deck"
            className="rounded-xl px-2 py-1.5 bg-[#2a1a13]/90 hover:bg-[#3d251b] border border-[#543426] text-xs text-[#ebd7c3] flex items-center gap-1 cursor-pointer"
          >
            <Disc3 className="w-3.5 h-3.5 text-[#f2a65a]" />
          </button>
        )}

        {onOpenPet && (
          <button
            type="button"
            onClick={onOpenPet}
            title={petAdopted ? 'Care for your café pet' : 'Adopt a café pet'}
            className="rounded-xl px-2 py-1.5 bg-[#2a1a13]/90 hover:bg-[#3d251b] border border-[#543426] text-xs text-[#ffd875] flex items-center gap-1 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
          </button>
        )}

        {onOpenSurprise && (
          <button
            type="button"
            onClick={onOpenSurprise}
            title="Send Surprise Delivery"
            className="rounded-xl px-2 py-1.5 bg-[#2a1a13]/90 hover:bg-[#3d251b] border border-[#543426] text-xs text-[#e57c85] flex items-center gap-1 cursor-pointer"
          >
            <Gift className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          type="button"
          onClick={onToggleSpotify}
          title="Spotify Shared Soundtrack"
          className={`rounded-xl px-2.5 py-1.5 text-xs border flex items-center gap-1 cursor-pointer ${
            hasSpotifyTrack
              ? 'bg-[#182e20] border-[#1db954] text-[#9ce5b4]'
              : 'bg-[#2a1a13]/90 border-[#543426] text-[#d9b99b] hover:border-[#f2a65a]'
          }`}
        >
          <Music2 className="w-3.5 h-3.5 text-[#1db954]" />
          <span className="hidden lg:inline">Spotify</span>
        </button>
      </div>
    </div>
  );
}
