import { useState } from 'react';
import { User, Sparkles, Volume2, LogOut, DoorOpen, Lock, Check, Smartphone, Disc3, Shuffle, RotateCcw, RotateCw, SunMoon } from 'lucide-react';
import {
  ACCESSORY_COLORS,
  ACCESSORY_OPTIONS,
  BOTTOM_COLORS,
  CAFE_EXPANSIONS,
  CHEEK_STYLES,
  EYE_COLORS,
  EYE_STYLES,
  HAIR_COLORS,
  HAIR_STYLES,
  MOOD_OPTIONS,
  MUSIC_TRACKS,
  OUTFIT_COLORS,
  OUTFIT_STYLES,
  SKIN_TONES,
  SPOTIFY_PRESETS,
  TIME_OF_DAY_OPTIONS,
  UNLOCKABLE_ITEMS,
} from '../../data/catalog';
import { parseSpotifyEmbed } from '../../lib/spotify';
import { soundManager } from '../../lib/audio/soundManager';
import type { AudioVolumes, AvatarConfig, CafeConfig, Direction, MoodType, Room, TimeOfDay, UserProfile } from '../../types/cafe';
import { AvatarPreview } from '../common/AvatarPreview';

interface SettingsViewProps {
  me: UserProfile;
  room: Room;
  volumes: AudioVolumes;
  forceTouchControls: boolean;
  onUpdateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  onUpdateRoomConfig: (config: CafeConfig) => Promise<void>;
  onUnlockExpansion?: (expansionId: string, costCoins: number) => Promise<void>;
  onUpdateVolumes: (patch: Partial<AudioVolumes>) => void;
  onToggleForceTouch: (val: boolean) => void;
  onSwitchRoom: () => void;
  onSignOut: () => void;
}

export function SettingsView({
  me,
  room,
  volumes,
  forceTouchControls,
  onUpdateProfile,
  onUpdateRoomConfig,
  onUnlockExpansion,
  onUpdateVolumes,
  onToggleForceTouch,
  onSwitchRoom,
  onSignOut,
}: SettingsViewProps) {
  const [tab, setTab] = useState<'avatar' | 'decor' | 'world' | 'audio' | 'profile'>('avatar');
  const [nameInput, setNameInput] = useState(me.displayName);
  const [cityInput, setCityInput] = useState(me.city);
  const [tzInput, setTzInput] = useState(me.timezone);
  const [savedNotice, setSavedNotice] = useState(false);
  const [spotifyInput, setSpotifyInput] = useState(room.cafeConfig.spotifyUrl ?? '');
  const [spotifyError, setSpotifyError] = useState<string | null>(null);
  const [previewDirIdx, setPreviewDirIdx] = useState(0);

  const PREVIEW_DIRS: Direction[] = ['down', 'right', 'up', 'left'];

  const updateAvatar = (patch: Partial<AvatarConfig>) => {
    soundManager.playClick();
    onUpdateProfile({ avatar: { ...me.avatar, ...patch } });
  };

  const randomizeAvatar = () => {
    const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
    const unlockedAccs = ACCESSORY_OPTIONS.filter(
      (a) =>
        me.unlockedItems.includes(a.unlockId) ||
        (UNLOCKABLE_ITEMS.find((u) => u.id === a.unlockId)?.costBeans ?? 0) === 0
    );
    updateAvatar({
      skinTone: pick(SKIN_TONES),
      hairStyle: pick(HAIR_STYLES).id,
      hairColor: pick(HAIR_COLORS),
      outfitStyle: pick(OUTFIT_STYLES).id,
      outfitColor: pick(OUTFIT_COLORS),
      bottomColor: pick(BOTTOM_COLORS),
      eyeStyle: pick(EYE_STYLES).id,
      eyeColor: pick(EYE_COLORS),
      cheekStyle: pick(CHEEK_STYLES).id,
      accessory: pick(unlockedAccs).id,
      accessoryColor: pick(ACCESSORY_COLORS),
    });
  };

  const handleUnlockAndEquip = async (itemId: string) => {
    const def = UNLOCKABLE_ITEMS.find((i) => i.id === itemId);
    if (!def) return;
    const isUnlocked = me.unlockedItems.includes(itemId) || def.costBeans === 0;

    let nextProfilePatch: Partial<UserProfile> = {};
    if (!isUnlocked) {
      if (me.cozyBeans < def.costBeans) return;
      soundManager.playChime();
      nextProfilePatch = {
        cozyBeans: me.cozyBeans - def.costBeans,
        unlockedItems: [...me.unlockedItems, itemId],
      };
    } else {
      soundManager.playClick();
    }

    if (def.category === 'accessory') {
      const acc = ACCESSORY_OPTIONS.find((a) => a.unlockId === itemId);
      if (acc) {
        nextProfilePatch.avatar = { ...me.avatar, accessory: acc.id };
      }
    }

    if (Object.keys(nextProfilePatch).length > 0) {
      await onUpdateProfile(nextProfilePatch);
    }

    if (def.category === 'table') {
      await onUpdateRoomConfig({ ...room.cafeConfig, tableDecor: itemId });
    } else if (def.category === 'wall') {
      if (itemId === 'decor_fireplace_cat') {
        await onUpdateRoomConfig({ ...room.cafeConfig, fireplaceCat: !room.cafeConfig.fireplaceCat });
      } else if (itemId === 'decor_fairy_lights') {
        await onUpdateRoomConfig({ ...room.cafeConfig, fairyLights: !room.cafeConfig.fairyLights });
      } else if (itemId === 'decor_extra_plants') {
        await onUpdateRoomConfig({ ...room.cafeConfig, extraPlants: !room.cafeConfig.extraPlants });
      }
    } else if (def.category === 'music') {
      soundManager.setTrack(itemId as CafeConfig['activeTrack']);
      await onUpdateRoomConfig({ ...room.cafeConfig, activeTrack: itemId as CafeConfig['activeTrack'] });
    } else if (def.category === 'wallpaper') {
      await onUpdateRoomConfig({ ...room.cafeConfig, wallpaper: itemId });
    } else if (def.category === 'floor') {
      await onUpdateRoomConfig({ ...room.cafeConfig, floorStyle: itemId });
    }
  };

  const saveProfileInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateProfile({
      displayName: nameInput.trim() || me.displayName,
      city: cityInput.trim() || me.city,
      timezone: tzInput.trim() || me.timezone,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <div className="h-full w-full overflow-y-auto pt-20 pb-12 px-4 bg-[#0b1021]/95">
      <div className="max-w-4xl mx-auto space-y-5">
        {/* Tabs */}
        <div className="cafe-panel rounded-2xl p-2 flex flex-wrap items-center gap-1.5">
          {[
            { id: 'avatar' as const, label: 'Avatar', icon: User },
            { id: 'decor' as const, label: 'Café Decor & Unlocks', icon: Sparkles },
            { id: 'world' as const, label: 'Wings, Mood & Sky', icon: SunMoon },
            { id: 'audio' as const, label: 'Music & Sounds', icon: Volume2 },
            { id: 'profile' as const, label: 'Profile & Room', icon: DoorOpen },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-pixel flex items-center gap-2 transition ${tab === id
                  ? 'bg-[#c86d3b] text-[#1a100c]'
                  : 'text-[#ebd7c3] hover:bg-[#3a231a]'
                }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          ))}
        </div>

        {/* Tab 1: Avatar Studio */}
        {tab === 'avatar' && (
          <div className="cafe-panel rounded-2xl p-5 grid grid-cols-1 md:grid-cols-[230px_1fr] gap-6">
            <div className="flex flex-col items-center justify-center p-5 rounded-xl bg-[#180f0b] border border-[#543426] space-y-3 self-start">
              <AvatarPreview avatar={me.avatar} size={116} direction={PREVIEW_DIRS[previewDirIdx]} holdingCup />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewDirIdx((i) => (i + 3) % 4)}
                  className="cafe-btn rounded-lg p-1.5"
                  title="Turn left"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <span className="text-[10px] font-pixel text-[#d9b99b] uppercase w-12 text-center">
                  {PREVIEW_DIRS[previewDirIdx]}
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewDirIdx((i) => (i + 1) % 4)}
                  className="cafe-btn rounded-lg p-1.5"
                  title="Turn right"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="font-pixel text-xs text-[#f5e8da]">{me.displayName}</p>
              <button
                type="button"
                onClick={randomizeAvatar}
                className="cafe-btn rounded-lg px-3 py-1.5 text-[11px] font-pixel flex items-center gap-1.5"
              >
                <Shuffle className="w-3.5 h-3.5 text-[#f2a65a]" />
                Randomize Look
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <p className="font-pixel text-[10px] text-[#f2a65a] mb-2">Skin Tone</p>
                <div className="flex flex-wrap gap-2">
                  {SKIN_TONES.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => updateAvatar({ skinTone: col })}
                      style={{ backgroundColor: col }}
                      className={`w-7 h-7 rounded-full border-2 ${
                        me.avatar.skinTone === col ? 'border-[#ffd875] scale-110' : 'border-[#543426]'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <p className="font-pixel text-[10px] text-[#f2a65a] mb-2">Eyes & Expression</p>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {EYE_STYLES.map((es) => (
                    <button
                      key={es.id}
                      type="button"
                      onClick={() => updateAvatar({ eyeStyle: es.id })}
                      className={`px-2.5 py-1 rounded-lg border ${
                        (me.avatar.eyeStyle ?? 'bright') === es.id
                          ? 'bg-[#c86d3b] border-[#f2a65a] text-[#1a100c] font-bold'
                          : 'bg-[#1a100c] border-[#543426] text-[#ebd7c3]'
                      }`}
                    >
                      {es.label}
                    </button>
                  ))}
                  {CHEEK_STYLES.map((cs) => (
                    <button
                      key={cs.id}
                      type="button"
                      onClick={() => updateAvatar({ cheekStyle: cs.id })}
                      className={`px-2.5 py-1 rounded-lg border ${
                        (me.avatar.cheekStyle ?? 'rosy') === cs.id
                          ? 'bg-[#4e2f22] border-[#f2a65a] text-[#f5e8da]'
                          : 'bg-[#1a100c] border-[#543426] text-[#d9b99b]'
                      }`}
                    >
                      {cs.label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  {EYE_COLORS.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => updateAvatar({ eyeColor: col })}
                      style={{ backgroundColor: col }}
                      className={`w-6 h-6 rounded-full border-2 ${
                        (me.avatar.eyeColor ?? '#1b110d') === col ? 'border-[#ffd875] scale-110' : 'border-[#543426]'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <p className="font-pixel text-[10px] text-[#f2a65a] mb-2">Hair Style & Color</p>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {HAIR_STYLES.map((hs) => (
                    <button
                      key={hs.id}
                      type="button"
                      onClick={() => updateAvatar({ hairStyle: hs.id })}
                      className={`px-2.5 py-1 rounded-lg border ${
                        me.avatar.hairStyle === hs.id
                          ? 'bg-[#c86d3b] border-[#f2a65a] text-[#1a100c] font-bold'
                          : 'bg-[#1a100c] border-[#543426] text-[#ebd7c3]'
                      }`}
                    >
                      {hs.label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  {HAIR_COLORS.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => updateAvatar({ hairColor: col })}
                      style={{ backgroundColor: col }}
                      className={`w-6 h-6 rounded-full border-2 ${
                        me.avatar.hairColor === col ? 'border-[#ffd875] scale-110' : 'border-[#543426]'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <p className="font-pixel text-[10px] text-[#f2a65a] mb-2">Outfit Style & Palette</p>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {OUTFIT_STYLES.map((os) => (
                    <button
                      key={os.id}
                      type="button"
                      onClick={() => updateAvatar({ outfitStyle: os.id })}
                      className={`px-2.5 py-1 rounded-lg border ${
                        me.avatar.outfitStyle === os.id
                          ? 'bg-[#c86d3b] border-[#f2a65a] text-[#1a100c] font-bold'
                          : 'bg-[#1a100c] border-[#543426] text-[#ebd7c3]'
                      }`}
                    >
                      {os.label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 mb-2">
                  {OUTFIT_COLORS.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => updateAvatar({ outfitColor: col })}
                      style={{ backgroundColor: col }}
                      className={`w-6 h-6 rounded-full border-2 ${
                        me.avatar.outfitColor === col ? 'border-[#ffd875] scale-110' : 'border-[#543426]'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] text-[#d9b99b]">Bottoms:</span>
                  {BOTTOM_COLORS.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => updateAvatar({ bottomColor: col })}
                      style={{ backgroundColor: col }}
                      className={`w-5 h-5 rounded-full border-2 ${
                        me.avatar.bottomColor === col ? 'border-[#ffd875] scale-110' : 'border-[#543426]'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div>
                <p className="font-pixel text-[10px] text-[#f2a65a] mb-2">Accessories & Color</p>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {ACCESSORY_OPTIONS.map((acc) => {
                    const def = UNLOCKABLE_ITEMS.find((u) => u.id === acc.unlockId);
                    const cost = def?.costBeans ?? 0;
                    const unlocked = me.unlockedItems.includes(acc.unlockId) || cost === 0;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => {
                          if (unlocked) {
                            updateAvatar({ accessory: acc.id });
                          } else if (me.cozyBeans >= cost) {
                            handleUnlockAndEquip(acc.unlockId);
                          } else {
                            setTab('decor');
                          }
                        }}
                        className={`px-2.5 py-1 rounded-lg border flex items-center gap-1 ${
                          me.avatar.accessory === acc.id
                            ? 'bg-[#c86d3b] border-[#f2a65a] text-[#1a100c] font-bold'
                            : 'bg-[#1a100c] border-[#543426] text-[#ebd7c3] hover:border-[#e08e45]'
                        }`}
                      >
                        {!unlocked && <Lock className="w-3 h-3 text-[#f2a65a]" />}
                        {acc.label}
                        {!unlocked && <span className="text-[10px] text-[#f2a65a]">({cost}🫘)</span>}
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] text-[#d9b99b]">Accent:</span>
                  {ACCESSORY_COLORS.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => updateAvatar({ accessoryColor: col })}
                      style={{ backgroundColor: col }}
                      className={`w-5 h-5 rounded-full border-2 ${
                        (me.avatar.accessoryColor ?? '#c8534b') === col ? 'border-[#ffd875] scale-110' : 'border-[#543426]'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Café & Table Decorations + Unlockables */}
        {tab === 'decor' && (
          <div className="cafe-panel rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-pixel text-sm text-[#f5e8da]">Café & Wardrobe Shop</h2>
                <p className="text-xs text-[#d9b99b]">
                  Earn Cozy Beans by playing mini-games & completing Daily Moments together!
                </p>
              </div>
              <span className="px-3 py-1.5 rounded-xl bg-[#180f0b] border border-[#f2a65a]/60 font-pixel text-xs text-[#f2a65a]">
                🫘 {me.cozyBeans} Cozy Beans
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {UNLOCKABLE_ITEMS.map((item) => {
                const unlocked = me.unlockedItems.includes(item.id) || item.costBeans === 0;
                const equipped =
                  room.cafeConfig.tableDecor === item.id ||
                  room.cafeConfig.activeTrack === item.id ||
                  (item.id === 'decor_fireplace_cat' && room.cafeConfig.fireplaceCat) ||
                  (item.id === 'decor_fairy_lights' && room.cafeConfig.fairyLights) ||
                  (item.id === 'decor_extra_plants' && room.cafeConfig.extraPlants) ||
                  (item.category === 'accessory' &&
                    ACCESSORY_OPTIONS.find((a) => a.unlockId === item.id)?.id === me.avatar.accessory);

                return (
                  <div
                    key={item.id}
                    className={`rounded-xl p-3.5 border flex flex-col justify-between gap-3 ${equipped ? 'bg-[#3a231a] border-[#f2a65a]' : 'bg-[#180f0b] border-[#543426]'
                      }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xl">{item.previewEmoji}</span>
                        <span className="text-[10px] font-pixel uppercase text-[#d9b99b]">{item.category}</span>
                      </div>
                      <h3 className="text-sm font-semibold text-[#f5e8da]">{item.name}</h3>
                      <p className="text-[11px] text-[#d9b99b]">{item.description}</p>
                    </div>

                    <button
                      type="button"
                      disabled={!unlocked && me.cozyBeans < item.costBeans}
                      onClick={() => handleUnlockAndEquip(item.id)}
                      className={`rounded-lg py-1.5 text-xs font-pixel flex items-center justify-center gap-1 ${equipped
                          ? 'bg-[#35664c] text-[#f5e8da]'
                          : unlocked
                            ? 'cafe-btn'
                            : 'cafe-btn-primary disabled:opacity-45'
                        }`}
                    >
                      {equipped ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Active
                        </>
                      ) : unlocked ? (
                        'Equip / Toggle'
                      ) : (
                        `Unlock (${item.costBeans} 🫘)`
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab: World Expansions, Mood Corner & Dynamic Time-of-Day */}
        {tab === 'world' && (
          <div className="space-y-5">
            {/* Emotion / Mood Corner */}
            <div className="cafe-panel rounded-2xl p-5 space-y-3">
              <h2 className="font-pixel text-sm text-[#f5e8da]">Your Current Mood Corner</h2>
              <p className="text-xs text-[#d9b99b]">
                Share how you&apos;re feeling right now — synced gently into your café presence.
              </p>
              <div className="flex flex-wrap gap-2">
                {MOOD_OPTIONS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      soundManager.playClick();
                      void onUpdateProfile({ mood: m.id as MoodType });
                    }}
                    className={`px-3 py-2 rounded-xl border text-xs flex items-center gap-1.5 cursor-pointer ${
                      me.mood === m.id
                        ? 'bg-[#c86d3b] text-[#1a100c] font-bold border-[#ffd875]'
                        : 'bg-[#180f0b] text-[#f5e8da] border-[#543426] hover:border-[#f2a65a]'
                    }`}
                  >
                    <span>{m.emoji}</span>
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Dynamic Time of Day Cycle */}
            <div className="cafe-panel rounded-2xl p-5 space-y-3">
              <h2 className="font-pixel text-sm text-[#f5e8da]">Café Sky &amp; Time of Day</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {TIME_OF_DAY_OPTIONS.map((tod) => {
                  const active = (room.cafeConfig.timeOfDay ?? 'midnight') === tod.id;
                  return (
                    <button
                      key={tod.id}
                      type="button"
                      onClick={() => {
                        soundManager.playChime();
                        void onUpdateRoomConfig({ ...room.cafeConfig, timeOfDay: tod.id as TimeOfDay });
                      }}
                      className={`p-3 rounded-xl border text-xs flex items-center gap-2 cursor-pointer ${
                        active
                          ? 'bg-[#3a231a] border-[#ffd875] text-[#ffd875] font-semibold'
                          : 'bg-[#180f0b] border-[#543426] text-[#e3cbb1]'
                      }`}
                    >
                      <span className="text-base">{tod.emoji}</span>
                      <span>{tod.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Unlockable Café Wings & Expansions */}
            <div className="cafe-panel rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-pixel text-sm text-[#f5e8da]">Café Wings &amp; Expansions</h2>
                <span className="text-xs text-[#ffd875]">Balance: {me.cozyBeans} 🪙</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {CAFE_EXPANSIONS.map((exp) => {
                  const unlocked = (room.unlockedRooms ?? []).includes(exp.id);
                  return (
                    <div
                      key={exp.id}
                      className={`rounded-xl p-4 border flex flex-col justify-between gap-3 ${
                        unlocked ? 'bg-[#253629]/50 border-[#7eb088]' : 'bg-[#180f0b] border-[#543426]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xl">{exp.emoji}</span>
                          <span className="text-[11px] font-semibold text-[#ffd875]">
                            {unlocked ? 'Unlocked ✓' : `${exp.costCoins} 🪙`}
                          </span>
                        </div>
                        <h3 className="font-semibold text-xs text-[#f5e8da]">{exp.name}</h3>
                        <p className="text-[11px] text-[#c4a78e] mt-1">{exp.description}</p>
                      </div>
                      {!unlocked && onUnlockExpansion && (
                        <button
                          type="button"
                          disabled={me.cozyBeans < exp.costCoins}
                          onClick={() => {
                            soundManager.playGameWin();
                            void onUnlockExpansion(exp.id, exp.costCoins);
                          }}
                          className="w-full py-2 rounded-lg bg-[#f2a65a] text-[#1a100c] font-bold text-xs disabled:opacity-45 flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          {me.cozyBeans >= exp.costCoins ? 'Unlock Wing' : `Need ${exp.costCoins} 🪙`}
                        </button>
                      )}
                      {unlocked && (
                        <div className="text-xs text-[#9ce5b4] flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> Open to walk &amp; explore!
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Audio Mixer & Music Selector */}
        {tab === 'audio' && (
          <div className="cafe-panel rounded-2xl p-5 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-pixel text-sm text-[#f5e8da]">Café Soundscape Mixer</h2>
                <p className="text-xs text-[#d9b99b]">Layer lo-fi music, rainy windows, fireplace crackle & room murmur</p>
              </div>
              <button
                type="button"
                onClick={() => onUpdateVolumes({ muted: !volumes.muted })}
                className="cafe-btn rounded-lg px-3 py-1.5 text-xs font-pixel"
              >
                {volumes.muted ? 'Unmute All' : 'Mute All'}
              </button>
            </div>

            {/* Track Picker */}
            <div>
              <p className="font-pixel text-[10px] text-[#f2a65a] mb-2">Lo-Fi Vinyl Track</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {MUSIC_TRACKS.map((trk) => {
                  const unlocked = me.unlockedItems.includes(trk.id) || trk.id === 'track_midnight';
                  const active = room.cafeConfig.activeTrack === trk.id;
                  return (
                    <button
                      key={trk.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        soundManager.unlockAndStart(trk.id);
                        soundManager.setTrack(trk.id);
                        onUpdateRoomConfig({ ...room.cafeConfig, activeTrack: trk.id });
                      }}
                      className={`text-left rounded-xl p-3 border transition ${active ? 'bg-[#3a231a] border-[#f2a65a]' : 'bg-[#180f0b] border-[#543426]'
                        } disabled:opacity-45`}
                    >
                      <p className="text-xs font-semibold text-[#f5e8da] flex items-center gap-1.5">
                        {!unlocked && <Lock className="w-3 h-3 text-[#f2a65a]" />}
                        {trk.title}
                      </p>
                      <p className="text-[11px] text-[#d9b99b]">{trk.subtitle}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Spotify Soundtracks Integration */}
            <div className="pt-2 border-t border-[#543426] space-y-3">
              <div className="flex items-center gap-2">
                <Disc3 className="w-4 h-4 text-[#1db954]" />
                <p className="font-pixel text-[10px] text-[#1db954] uppercase">Spotify Shared Soundtrack</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {SPOTIFY_PRESETS.map((preset) => {
                  const active = room.cafeConfig.spotifyUrl === preset.url;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setSpotifyInput(preset.url);
                        onUpdateRoomConfig({
                          ...room.cafeConfig,
                          spotifyUrl: preset.url,
                          spotifyTitle: preset.title,
                        });
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs border transition ${active ? 'bg-[#3a231a] border-[#1db954] text-[#f5e8da]' : 'bg-[#180f0b] border-[#543426] text-[#ebd7c3]'
                        }`}
                    >
                      {preset.emoji} {preset.title}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={spotifyInput}
                  onChange={(e) => setSpotifyInput(e.target.value)}
                  placeholder="Paste any Spotify track, album, or playlist link..."
                  className="flex-1 min-w-[200px] rounded-lg bg-[#140c09] border border-[#543426] px-3 py-2 text-xs text-[#f5e8da]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const parsed = parseSpotifyEmbed(spotifyInput);
                    if (!parsed) {
                      setSpotifyError('Enter a valid Spotify URL (https://open.spotify.com/...)');
                      return;
                    }
                    setSpotifyError(null);
                    onUpdateRoomConfig({
                      ...room.cafeConfig,
                      spotifyUrl: parsed.openUrl,
                      spotifyTitle: `Shared Spotify ${parsed.kind}`,
                    });
                  }}
                  className="cafe-btn-primary rounded-lg px-4 py-2 text-xs font-pixel"
                >
                  Set Spotify Link
                </button>
              </div>
              {spotifyError && <p className="text-xs text-[#ffd7db]">{spotifyError}</p>}
            </div>

            {/* Sliders */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { key: 'master' as const, label: 'Master Volume' },
                { key: 'music' as const, label: 'Lo-Fi Background Music' },
                { key: 'rain' as const, label: 'Rain Against Windows' },
                { key: 'fireplace' as const, label: 'Fireplace Crackle' },
                { key: 'chatter' as const, label: 'Soft Café Chatter' },
                { key: 'sfx' as const, label: 'Espresso & UI Chimes' },
              ].map(({ key, label }) => (
                <label key={key} className="block rounded-xl bg-[#180f0b] border border-[#543426] p-3">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-[#f5e8da]">{label}</span>
                    <span className="font-pixel text-[10px] text-[#f2a65a]">{Math.round(volumes[key] * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={volumes[key]}
                    onChange={(e) => onUpdateVolumes({ [key]: parseFloat(e.target.value) })}
                    className="w-full accent-[#e08e45]"
                  />
                </label>
              ))}
            </div>
          </div>
        )}

        {/* Tab 4: Profile, City/Timezone & Room Controls */}
        {tab === 'profile' && (
          <div className="cafe-panel rounded-2xl p-5 space-y-5">
            <form onSubmit={saveProfileInfo} className="space-y-3.5 max-w-md">
              <h2 className="font-pixel text-sm text-[#f5e8da]">Your Details</h2>
              <div>
                <label className="block text-xs text-[#d9b99b] mb-1">Display Name</label>
                <input
                  type="text"
                  required
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full rounded-lg bg-[#160d0a] border border-[#543426] px-3 py-2 text-xs text-[#f5e8da]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#d9b99b] mb-1">City (Shown at the Rainy Window)</label>
                <input
                  type="text"
                  required
                  value={cityInput}
                  onChange={(e) => setCityInput(e.target.value)}
                  className="w-full rounded-lg bg-[#160d0a] border border-[#543426] px-3 py-2 text-xs text-[#f5e8da]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#d9b99b] mb-1">IANA Timezone</label>
                <input
                  type="text"
                  required
                  value={tzInput}
                  onChange={(e) => setTzInput(e.target.value)}
                  placeholder="America/New_York"
                  className="w-full rounded-lg bg-[#160d0a] border border-[#543426] px-3 py-2 text-xs text-[#f5e8da]"
                />
              </div>
              <div className="flex items-center gap-3">
                <button type="submit" className="cafe-btn-primary rounded-lg px-4 py-2 text-xs font-pixel">
                  Save Profile
                </button>
                {savedNotice && <span className="text-xs text-[#7eb088]">Saved!</span>}
              </div>
            </form>

            <div className="pt-4 border-t border-[#543426] flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs text-[#ebd7c3] cursor-pointer">
                <input
                  type="checkbox"
                  checked={forceTouchControls}
                  onChange={(e) => onToggleForceTouch(e.target.checked)}
                  className="accent-[#e08e45]"
                />
                <Smartphone className="w-4 h-4 text-[#f2a65a]" />
                Always show mobile touch joystick
              </label>

              <div className="flex items-center gap-2">
                <button type="button" onClick={onSwitchRoom} className="cafe-btn rounded-lg px-3.5 py-2 text-xs flex items-center gap-1.5">
                  <DoorOpen className="w-3.5 h-3.5" />
                  Switch Café
                </button>
                <button type="button" onClick={onSignOut} className="cafe-btn rounded-lg px-3.5 py-2 text-xs flex items-center gap-1.5 text-[#ffd7db]">
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
