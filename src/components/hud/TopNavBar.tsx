import { useState } from 'react';
import {
  Bell,
  Coffee,
  Gamepad2,
  CalendarHeart,
  Image as ImageIcon,
  Mail,
  MapPin,
  Settings,
  StickyNote,
  Trophy,
  Volume2,
  VolumeX,
  Copy,
  Check,
  Wifi,
  WifiOff,
  Flame,
  Sparkles,
} from 'lucide-react';
import { MOOD_OPTIONS, WEATHER_PRESETS } from '../../data/catalog';
import type { ConnectionState } from '../../lib/backend';
import { ZONE_DISPLAY_NAMES } from '../../game/cafeLayout';
import type { NavSection, PresenceInfo, Room, UserProfile, WeatherType } from '../../types/cafe';

interface TopNavBarProps {
  room: Room;
  me: UserProfile;
  partner: UserProfile | null;
  partnerPresence: PresenceInfo | null;
  connectionStatus: ConnectionState;
  activeSection: NavSection;
  pendingGameInvite: boolean;
  unreadNotifications?: number;
  muted: boolean;
  onNavigate: (section: NavSection) => void;
  onToggleMute: () => void;
  onSelectWeather: (weather: WeatherType, auto: boolean) => void;
  onOpenEventsAchievements?: () => void;
  onOpenNotifications?: () => void;
}

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: typeof Coffee }> = [
  { id: 'cafe', label: 'Café', icon: Coffee },
  { id: 'arcade', label: 'Games', icon: Gamepad2 },
  { id: 'daily', label: 'Daily', icon: CalendarHeart },
  { id: 'memories', label: 'Memories', icon: ImageIcon },
  { id: 'letters', label: 'Letters', icon: Mail },
  { id: 'wishboard', label: 'Wishes', icon: StickyNote },
  { id: 'map', label: 'Map', icon: MapPin },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function TopNavBar({
  room,
  me,
  partner,
  partnerPresence,
  connectionStatus,
  activeSection,
  pendingGameInvite,
  unreadNotifications = 0,
  muted,
  onNavigate,
  onToggleMute,
  onSelectWeather,
  onOpenEventsAchievements,
  onOpenNotifications,
}: TopNavBarProps) {
  const [copied, setCopied] = useState(false);
  const [weatherOpen, setWeatherOpen] = useState(false);

  const copyInvite = async () => {
    const shareUrl = `${window.location.origin}?room=${encodeURIComponent(room.inviteCode)}`;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const partnerOnline = Boolean(partnerPresence?.online);
  const partnerPlace = partnerPresence?.zone ? ZONE_DISPLAY_NAMES[partnerPresence.zone] : 'Away';
  const currentWeatherId = room.cafeConfig.weather ?? 'gentle_rain';
  const weatherAuto = room.cafeConfig.weatherAuto !== false;
  const activeWeather = WEATHER_PRESETS.find((w) => w.id === currentWeatherId) ?? WEATHER_PRESETS[0];

  return (
    <header className="pointer-events-none fixed top-0 left-0 right-0 z-30 p-2 sm:p-3 flex flex-wrap items-center justify-between gap-2">
      {/* Left: Café Name, Invite Code & Partner Online Pill */}
      <div className="pointer-events-auto cafe-panel-soft rounded-xl px-3 py-1.5 flex items-center gap-2.5 max-w-full">
        <div className="hidden sm:flex items-center gap-1.5">
          <Coffee className="w-4 h-4 text-[#f2a65a]" />
          <span className="font-pixel text-[11px] text-[#f5e8da] truncate max-w-[140px]">{room.name}</span>
        </div>

        <button
          type="button"
          onClick={copyInvite}
          title="Copy private invite link"
          className="px-2 py-0.5 rounded bg-[#2c1a13] border border-[#6e4633] hover:border-[#f2a65a] text-[10px] font-pixel text-[#f2a65a] flex items-center gap-1 transition"
        >
          <span>{room.inviteCode}</span>
          {copied ? <Check className="w-3 h-3 text-[#7eb088]" /> : <Copy className="w-3 h-3" />}
        </button>

        <div className="h-4 w-[1px] bg-[#543426]" />

        <div className="flex items-center gap-1.5 text-xs">
          <span
            className={`w-2 h-2 rounded-full ${
              partnerOnline ? 'bg-[#7eb088] shadow-[0_0_8px_#7eb088]' : 'bg-[#7d685c]'
            }`}
          />
          <span className="text-[#f5e8da] font-medium truncate max-w-[170px]">
            {partner
              ? partnerOnline
                ? `${partner.displayName} • ${partnerPlace}`
                : `${partner.displayName} • Offline`
              : 'Waiting for partner'}
          </span>
        </div>
      </div>

      {/* Center: Main Minimal Navigation */}
      <nav className="pointer-events-auto cafe-panel-soft rounded-xl p-1 flex items-center gap-1 mx-auto sm:mx-0">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = activeSection === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setWeatherOpen(false);
                onNavigate(id);
              }}
              className={`relative px-2.5 sm:px-3 py-1.5 rounded-lg text-xs flex items-center gap-1.5 transition ${
                active
                  ? 'bg-[#c86d3b] text-[#1a100c] font-bold shadow'
                  : 'text-[#e3cbb1] hover:bg-[#3a231a]/80 hover:text-[#f5e8da]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden xs:inline sm:inline">{label}</span>
              {id === 'arcade' && pendingGameInvite && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#e57c85] ring-2 ring-[#1a100c] animate-pulse" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Right: Dynamic Weather, Streak, Cozy Beans, Connection & Sound Mute */}
      <div className="relative pointer-events-auto cafe-panel-soft rounded-xl px-2.5 py-1.5 flex items-center gap-2.5 text-xs">
        <button
          type="button"
          onClick={() => setWeatherOpen((v) => !v)}
          title={`Night Weather: ${activeWeather.label}`}
          className="px-2 py-0.5 rounded-md bg-[#261712] hover:bg-[#3a231a] border border-[#6e4633] text-[11px] text-[#ebd7c3] flex items-center gap-1 transition"
        >
          <span>{activeWeather.emoji}</span>
          <span className="hidden md:inline">{activeWeather.label}</span>
        </button>

        {room.streakCount > 0 && (
          <div className="flex items-center gap-1 text-[#f2a65a]" title="Shared Daily Streak">
            <Flame className="w-3.5 h-3.5" />
            <span className="font-pixel text-[11px]">{room.streakCount}</span>
          </div>
        )}
        <div className="flex items-center gap-1 text-[#ebd7c3]" title="Café Coins earned for expansions & decor">
          <span>🪙</span>
          <span className="font-pixel text-[11px]">{me.cozyBeans}</span>
        </div>

        {me.mood && (
          <span
            title={`Your Mood: ${MOOD_OPTIONS.find((m) => m.id === me.mood)?.label ?? me.mood}`}
            className="hidden sm:inline-flex px-1.5 py-0.5 rounded bg-[#261712] border border-[#543426] text-[11px]"
          >
            {MOOD_OPTIONS.find((m) => m.id === me.mood)?.emoji ?? '😌'}
          </span>
        )}

        {onOpenEventsAchievements && (
          <button
            type="button"
            onClick={onOpenEventsAchievements}
            title="Achievements & Special Events"
            className="p-1 rounded-md hover:bg-[#3a231a] text-[#ffd875] cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5" />
          </button>
        )}

        {onOpenNotifications && (
          <button
            type="button"
            onClick={onOpenNotifications}
            title="Notifications"
            className="relative p-1 rounded-md hover:bg-[#3a231a] text-[#f5e8da] cursor-pointer"
          >
            <Bell className="w-3.5 h-3.5" />
            {unreadNotifications > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-[#e57c85] text-[9px] text-white flex items-center justify-center font-bold">
                {unreadNotifications > 9 ? '9+' : unreadNotifications}
              </span>
            )}
          </button>
        )}

        {connectionStatus === 'connected' ? (
          <span title="Synced in real time" className="inline-flex">
            <Wifi className="w-3.5 h-3.5 text-[#7eb088]" />
          </span>
        ) : (
          <span title="Reconnecting..." className="inline-flex">
            <WifiOff className="w-3.5 h-3.5 text-[#f2a65a] animate-pulse" />
          </span>
        )}

        <button
          type="button"
          onClick={onToggleMute}
          title={muted ? 'Unmute café audio' : 'Mute café audio'}
          className="p-1 rounded-md hover:bg-[#3a231a] text-[#f5e8da]"
        >
          {muted ? <VolumeX className="w-4 h-4 text-[#e57c85]" /> : <Volume2 className="w-4 h-4 text-[#f2a65a]" />}
        </button>

        {weatherOpen && (
          <div className="absolute right-0 top-11 w-64 cafe-panel rounded-xl p-3 space-y-2 z-50">
            <div className="flex items-center justify-between">
              <span className="font-pixel text-[10px] text-[#f2a65a] uppercase">Night Weather</span>
              <button
                type="button"
                onClick={() => onSelectWeather(currentWeatherId, !weatherAuto)}
                className={`px-2 py-0.5 rounded text-[10px] font-pixel border flex items-center gap-1 ${
                  weatherAuto
                    ? 'bg-[#35664c] border-[#7eb088] text-[#f5e8da]'
                    : 'bg-[#1a100c] border-[#543426] text-[#d9b99b]'
                }`}
              >
                <Sparkles className="w-2.5 h-2.5" />
                Auto {weatherAuto ? 'On' : 'Off'}
              </button>
            </div>
            <div className="space-y-1">
              {WEATHER_PRESETS.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => {
                    onSelectWeather(w.id, false);
                    setWeatherOpen(false);
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg border text-xs flex items-center gap-2 transition ${
                    currentWeatherId === w.id
                      ? 'bg-[#3d251b] border-[#f2a65a] text-[#f5e8da]'
                      : 'bg-[#160d0a] border-[#4e2f22] text-[#ebd7c3] hover:border-[#8c5c44]'
                  }`}
                >
                  <span>{w.emoji}</span>
                  <div className="min-w-0">
                    <p className="font-semibold text-[11px] leading-tight">{w.label}</p>
                    <p className="text-[10px] text-[#d9b99b] truncate">{w.description}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
