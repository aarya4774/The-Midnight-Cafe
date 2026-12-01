import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Coffee, Sparkles } from 'lucide-react';
import { DRINKS_CATALOG, SPECIAL_ACTIONS, WEATHER_PRESETS } from './data/catalog';
import { backend, type RoomChannelHandle } from './lib/backend';
import { DEFAULT_MAP_CONFIG, createDefaultMediaSession } from './lib/backend/worldHelpers';
import { soundManager } from './lib/audio/soundManager';
import { useCafeStore } from './store/useCafeStore';
import { PhaserCafeCanvas, type CafeCanvasHandle } from './game/PhaserCafeCanvas';
import { CAFE_SEATS, type InteractableDef } from './game/cafeLayout';
import { AuthGate } from './components/auth/AuthGate';
import { RoomLobby } from './components/auth/RoomLobby';
import { TopNavBar } from './components/hud/TopNavBar';
import { QuickActionsDock } from './components/hud/QuickActionsDock';
import { WindowTogetherOverlay } from './components/hud/WindowTogetherOverlay';
import { TouchControls } from './components/hud/TouchControls';
import { NotificationsDrawer } from './components/hud/NotificationsDrawer';
import { DrinkMenuModal } from './components/cafe/DrinkMenuModal';
import { OrderStatusBanner } from './components/cafe/OrderStatusBanner';
import { StargazingOverlay } from './components/cafe/StargazingOverlay';
import { PetPanel } from './components/cafe/PetPanel';
import { EventsAchievementsModal } from './components/cafe/EventsAchievementsModal';
import { SurpriseArrivalModal } from './components/cafe/SurpriseArrivalModal';
import { SpotifyPlayerDrawer } from './components/audio/SpotifyPlayerDrawer';
import { MovieRoomModal } from './components/media/MovieRoomModal';
import { CassettePlayerModal } from './components/media/CassettePlayerModal';
import { ChatPanel } from './components/chat/ChatPanel';
import { GamesHub } from './components/games/GamesHub';
import { DailyMomentsView } from './components/daily/DailyMomentsView';
import { MemoriesWallView } from './components/memories/MemoriesWallView';
import { LettersView } from './components/letters/LettersView';
import { WishBoardView } from './components/wishboard/WishBoardView';
import { DistanceMapView } from './components/map/DistanceMapView';
import { SettingsView } from './components/settings/SettingsView';
import type {
  AudioVolumes,
  CafeConfig,
  DrinkCustomization,
  DrinkOrder,
  DrinkType,
  EmoteAction,
  MiniGameType,
  NavSection,
  PlayerRealtimeState,
  UserProfile,
  WeatherType,
} from './types/cafe';

const ACTIVE_ROOM_SESSION_KEY = 'midnight_cafe_active_room_v1';

const ROUTE_BY_SECTION: Record<NavSection, string> = {
  cafe: '/',
  arcade: '/arcade',
  daily: '/daily',
  memories: '/memories',
  letters: '/letters',
  wishboard: '/wishboard',
  map: '/map',
  settings: '/settings',
};

function sectionFromPathname(pathname: string): NavSection {
  const match = (Object.entries(ROUTE_BY_SECTION) as Array<[NavSection, string]>).find(
    ([, route]) => route === pathname
  );
  return match ? match[0] : 'cafe';
}

interface ToastBanner {
  id: string;
  text: string;
}

export function App() {
  const location = useLocation();
  const navigate = useNavigate();

  const {
    booting,
    session,
    me,
    activeRoom,
    loadingRoom,
    roomError,
    connectionStatus,
    members,
    messages,
    drinks,
    games,
    triviaQuestions,
    dailyEntries,
    memories,
    timelineEntries,
    letters,
    memoryJar,
    voiceMessages,
    wishItems,
    events,
    pet,
    achievements,
    surprises,
    mediaSession,
    presenceByUser,
    partnerTyping,
    localSeatId,
    cozyState,
    notifications,
    setBooting,
    setSession,
    setMe,
    setActiveRoom,
    setLoadingRoom,
    setRoomError,
    setConnectionStatus,
    setMembers,
    setMessages,
    setDrinks,
    setGames,
    setTriviaQuestions,
    setDailyEntries,
    setMemories,
    setTimelineEntries,
    setLetters,
    setMemoryJar,
    setVoiceMessages,
    setWishItems,
    setEvents,
    setPet,
    setAchievements,
    setSurprises,
    setMediaSession,
    setPresenceByUser,
    setPartnerTyping,
    setLocalSeatId,
    setPartnerSeatId,
    setCozyState,
    pushNotification,
    markNotificationsRead,
    resetRoomState,
  } = useCafeStore();

  const activeSection = sectionFromPathname(location.pathname);
  const navigateToSection = useCallback(
    (section: NavSection) => {
      navigate(ROUTE_BY_SECTION[section] ?? '/');
    },
    [navigate]
  );

  const [activeGameId, setActiveGameId] = useState<string | null>(null);
  const [drinkModalOpen, setDrinkModalOpen] = useState(false);
  const [spotifyOpen, setSpotifyOpen] = useState(false);
  const [stargazeOpen, setStargazeOpen] = useState(false);
  const [petOpen, setPetOpen] = useState(false);
  const [cassetteOpen, setCassetteOpen] = useState(false);
  const [movieOpen, setMovieOpen] = useState(false);
  const [eventsModalOpen, setEventsModalOpen] = useState(false);
  const [surpriseModalOpen, setSurpriseModalOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const [nearbyPrompt, setNearbyPrompt] = useState<{
    label: string;
    actionLabel: string;
    kind: string;
    seatId?: string;
  } | null>(null);

  const [volumes, setVolumes] = useState<AudioVolumes>(() => soundManager.getVolumes());
  const [forceTouchControls, setForceTouchControls] = useState(false);
  const [toasts, setToasts] = useState<ToastBanner[]>([]);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  const canvasRef = useRef<CafeCanvasHandle | null>(null);
  const channelRef = useRef<RoomChannelHandle | null>(null);
  const prevSameTableRef = useRef(false);

  const initialInviteCode = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('room')?.toUpperCase() ?? '';
  }, []);

  const pushToast = useCallback((text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const maybeUnlockAchievement = useCallback(
    async (achievementId: string) => {
      if (!activeRoom || !me) return;
      if (achievements.some((a) => a.achievementId === achievementId)) return;
      const unlocked = await backend.unlockAchievement(activeRoom.id, me.id, achievementId);
      if (unlocked) {
        setAchievements((prev) =>
          prev.some((a) => a.achievementId === unlocked.achievementId) ? prev : [...prev, unlocked]
        );
        soundManager.playGameWin();
        pushToast('🏆 Achievement Unlocked!');
        pushNotification({
          kind: 'achievement',
          title: 'Achievement Unlocked!',
          body: `Earned "${achievementId.replace(/_/g, ' ')}" together`,
        });
      }
    },
    [achievements, activeRoom, me, pushNotification, pushToast, setAchievements]
  );

  // Detect touch device
  useEffect(() => {
    const coarse = window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window;
    setIsTouchDevice(Boolean(coarse));
  }, []);

  // Unlock Howler audio strictly after user interaction
  useEffect(() => {
    const unlock = () => {
      soundManager.unlockAndStart(activeRoom?.cafeConfig.activeTrack);
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [activeRoom?.cafeConfig.activeTrack]);

  // Restore session & active room on refresh
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const s = await backend.getSession();
        if (!mounted || !s) return;
        const prof = await backend.getProfile(s.userId);
        if (!mounted || !prof) return;
        setSession(s);
        setMe(prof);

        const savedRoomId = sessionStorage.getItem(ACTIVE_ROOM_SESSION_KEY);
        const myRooms = await backend.listMyRooms(s.userId);
        if (savedRoomId) {
          const match = myRooms.find((r) => r.id === savedRoomId);
          if (match) setActiveRoom(match);
        } else if (initialInviteCode) {
          try {
            const joined = await backend.joinRoomByCode(s.userId, initialInviteCode);
            setActiveRoom(joined);
          } catch {
            // Let lobby display error if user enters manually
          }
        }
      } finally {
        if (mounted) setBooting(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [initialInviteCode, setActiveRoom, setBooting, setMe, setSession]);

  const partnerMember = useMemo(
    () => members.find((m) => m.userId !== me?.id) ?? null,
    [members, me?.id]
  );
  const partner = partnerMember?.profile ?? null;
  const partnerPresence = partner ? presenceByUser[partner.id] ?? null : null;

  // Load full world snapshot & subscribe to real-time sync whenever activeRoom changes
  useEffect(() => {
    if (!activeRoom || !me) return;

    sessionStorage.setItem(ACTIVE_ROOM_SESSION_KEY, activeRoom.id);
    let cancelled = false;
    setLoadingRoom(true);
    setRoomError(null);

    const hydrateSnapshot = async (silent = false) => {
      try {
        const snap = await backend.getRoomSnapshot(activeRoom.id, me.id);
        if (cancelled) return;
        setActiveRoom(snap.room);
        setMembers(snap.members);
        setMessages(snap.messages);
        setDrinks(snap.drinks);
        setGames(snap.games);
        setTriviaQuestions(snap.triviaQuestions);
        setDailyEntries(snap.dailyEntries);
        setMemories(snap.memories);
        setTimelineEntries(snap.timelineEntries);
        setLetters(snap.letters);
        setMemoryJar(snap.memoryJar);
        setVoiceMessages(snap.voiceMessages);
        setWishItems(snap.wishItems);
        setEvents(snap.events);
        setPet(snap.pet);
        setAchievements(snap.achievements);
        setSurprises(snap.surprises);
        setMediaSession(snap.mediaSession);
        soundManager.setTrack(snap.room.cafeConfig.activeTrack);
        soundManager.setWeather(snap.room.cafeConfig.weather ?? 'gentle_rain');

        // Auto unlock First Midnight Visit achievement
        if (!snap.achievements.some((a) => a.achievementId === 'first_midnight_visit')) {
          const rec = await backend.unlockAchievement(snap.room.id, me.id, 'first_midnight_visit');
          if (rec) setAchievements((prev) => [...prev, rec]);
        }
      } catch (err) {
        if (!cancelled && !silent) {
          setRoomError(err instanceof Error ? err.message : 'Could not enter private café.');
        }
      } finally {
        if (!cancelled && !silent) setLoadingRoom(false);
      }
    };

    hydrateSnapshot(false);

    let lastConnStatus: string = 'connecting';
    const handle = backend.subscribeRoom(activeRoom.id, me.id, {
      onConnectionChange: (status) => {
        const prev = lastConnStatus;
        lastConnStatus = status;
        setConnectionStatus(status);
        if (status === 'connected' && prev !== 'connected') {
          hydrateSnapshot(true);
        }
      },
      onPresenceChange: (map) => setPresenceByUser(map),
      onRemotePlayerState: (remoteState) => {
        setPartnerTyping(remoteState.isTyping);
        setPartnerSeatId(remoteState.sittingSeatId);
        canvasRef.current?.applyRemoteState(remoteState);
      },
      onEmote: (ev) => {
        canvasRef.current?.triggerEmote(ev);
        soundManager.playEmote(ev.action);
        if (ev.toUserId === me.id && ev.fromUserId !== me.id) {
          const def = SPECIAL_ACTIONS.find((a) => a.id === ev.action);
          pushToast(`${def?.emoji ?? '✨'} Your partner ${def?.toastText ?? 'sent love'}`);
        }
      },
      onConsumeAnim: (ev) => {
        if (ev.userId !== me.id) {
          canvasRef.current?.triggerConsumeAnim(ev.userId, ev.drinkType, ev.isFinal);
          const def = DRINKS_CATALOG.find((d) => d.id === ev.drinkType);
          if (ev.isFinal) {
            pushToast(`✨ ${partner?.displayName ?? 'Partner'} finished their ${def?.name ?? 'treat'}!`);
          }
        }
      },
      onRoomUpdated: (updated) => {
        setActiveRoom(updated);
        soundManager.setTrack(updated.cafeConfig.activeTrack);
        soundManager.setWeather(updated.cafeConfig.weather ?? 'gentle_rain');
      },
      onMembersUpdated: (updatedMembers) => {
        setMembers(updatedMembers);
        const mine = updatedMembers.find((m) => m.userId === me.id)?.profile;
        if (mine) setMe(mine);
      },
      onMessage: (msg) => {
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev.map((m) => (m.id === msg.id ? msg : m)) : [...prev, msg]));
        if (msg.type === 'text' || msg.type === 'quick') {
          canvasRef.current?.showSpeechBubble(msg.senderId, msg.content);
        }
        if (msg.senderId !== me.id) {
          soundManager.playMessage();
        }
      },
      onDrink: (drink) => {
        setDrinks((prev) => (prev.some((d) => d.id === drink.id) ? prev.map((d) => (d.id === drink.id ? drink : d)) : [drink, ...prev]));
        const drinkInfo = DRINKS_CATALOG.find((d) => d.id === drink.drinkType);
        if (drink.status === 'preparing') {
          canvasRef.current?.triggerDrinkPrep(drink);
          if (drink.recipientId === me.id && drink.orderedBy !== me.id) {
            soundManager.playDrinkPreparation();
            pushToast(`☕ Partner ordered ${drinkInfo?.name ?? 'a treat'} for you (${drink.prepSeconds}s)`);
          }
        } else if (drink.status === 'delivering' && drink.tableId) {
          canvasRef.current?.deliverOrderToTable(drink, drink.tableId);
        } else if (drink.status === 'served' && drink.recipientId === me.id && !drinkInfo?.isPastry) {
          canvasRef.current?.setLocalHeldDrink(drink.drinkType);
        }
      },
      onGame: (game) => {
        setGames((prev) => {
          const next = prev.some((g) => g.id === game.id) ? prev.map((g) => (g.id === game.id ? game : g)) : [game, ...prev];
          return next.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        });
        if (game.status === 'invited' && game.invitedBy !== me.id) {
          soundManager.playChime();
          pushToast('🎮 Your partner invited you to play a mini-game!');
        }
      },
      onTriviaQuestion: (q) => setTriviaQuestions((prev) => (prev.some((x) => x.id === q.id) ? prev : [...prev, q])),
      onDailyEntry: (entry) =>
        setDailyEntries((prev) =>
          prev.some((e) => e.id === entry.id || e.entryDate === entry.entryDate)
            ? prev.map((e) => (e.entryDate === entry.entryDate ? entry : e))
            : [entry, ...prev]
        ),
      onMemoryUpsert: (mem) =>
        setMemories((prev) => (prev.some((m) => m.id === mem.id) ? prev.map((m) => (m.id === mem.id ? mem : m)) : [...prev, mem])),
      onMemoryDelete: (memId) => setMemories((prev) => prev.filter((m) => m.id !== memId)),
      onTimeline: (entry) => setTimelineEntries((prev) => (prev.some((x) => x.id === entry.id) ? prev : [entry, ...prev])),
      onLetter: (letter) => {
        setLetters((prev) => (prev.some((l) => l.id === letter.id) ? prev.map((l) => (l.id === letter.id ? letter : l)) : [letter, ...prev]));
        if (letter.recipientId === me.id && !letter.openedAt) {
          pushNotification({ kind: 'letter', title: 'New Open When Letter', body: letter.title });
          pushToast('💌 A sealed letter arrived in your mailbox!');
        }
      },
      onMemoryJar: (entry) => setMemoryJar((prev) => (prev.some((x) => x.id === entry.id) ? prev : [entry, ...prev])),
      onVoiceMessage: (v) => {
        setVoiceMessages((prev) => (prev.some((x) => x.id === v.id) ? prev : [v, ...prev]));
        if (v.senderId !== me.id) {
          pushNotification({ kind: 'voice', title: 'New Voice Cassette', body: v.title });
          pushToast('🎙️ Partner recorded a voice cassette!');
        }
      },
      onVoiceDelete: (vid) => setVoiceMessages((prev) => prev.filter((v) => v.id !== vid)),
      onWishUpsert: (wish) =>
        setWishItems((prev) => (prev.some((w) => w.id === wish.id) ? prev.map((w) => (w.id === wish.id ? wish : w)) : [wish, ...prev])),
      onWishDelete: (wid) => setWishItems((prev) => prev.filter((w) => w.id !== wid)),
      onEventUpsert: (ev) => setEvents((prev) => (prev.some((e) => e.id === ev.id) ? prev.map((e) => (e.id === ev.id ? ev : e)) : [...prev, ev])),
      onEventDelete: (eid) => setEvents((prev) => prev.filter((e) => e.id !== eid)),
      onPetUpdated: (p) => setPet(p),
      onAchievement: (ach) => setAchievements((prev) => (prev.some((a) => a.achievementId === ach.achievementId) ? prev : [...prev, ach])),
      onSurprise: (surp) => {
        setSurprises((prev) => (prev.some((s) => s.id === surp.id) ? prev.map((s) => (s.id === surp.id ? surp : s)) : [surp, ...prev]));
        if (surp.recipientId === me.id && !surp.openedAt) {
          soundManager.playChime();
          pushNotification({ kind: 'gift', title: 'Surprise Arrival!', body: surp.title });
        }
      },
      onMediaSession: (media) => setMediaSession(media),
    });

    channelRef.current = handle;
    return () => {
      handle.unsubscribe();
      channelRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRoom?.id, me?.id]);

  // Sync Phaser partner visibility when members/presence change
  useEffect(() => {
    if (!partner) return;
    canvasRef.current?.setPartnerOnline(Boolean(presenceByUser[partner.id]?.online));
  }, [partner, presenceByUser]);

  // Handle window rain sound boost & table-together achievement
  useEffect(() => {
    soundManager.setWindowRainBoost(cozyState.bothAtWindow);
    if (cozyState.sameTable && !prevSameTableRef.current) {
      soundManager.playChime();
      pushToast(
        cozyState.bothAtWindow
          ? '🌧️ Sitting together by the rainy window...'
          : '✨ Sitting together at the café table'
      );
      if (cozyState.bothAtWindow) {
        void maybeUnlockAchievement('rainy_soulmates');
      }
    }
    prevSameTableRef.current = cozyState.sameTable;
  }, [cozyState.sameTable, cozyState.bothAtWindow, maybeUnlockAchievement, pushToast]);

  const handleLocalPlayerMove = useCallback(
    (state: Omit<PlayerRealtimeState, 'updatedAt'>) => {
      setLocalSeatId(state.sittingSeatId);
      const payload: PlayerRealtimeState = { ...state, updatedAt: Date.now() };
      channelRef.current?.broadcastPlayerState(payload);
      channelRef.current?.updatePresence({
        userId: state.userId,
        online: true,
        zone: state.zone,
        sittingSeatId: state.sittingSeatId,
      });
    },
    [setLocalSeatId]
  );

  const handleCanvasInteract = useCallback(
    (kind: InteractableDef['kind']) => {
      soundManager.playClick();
      if (kind === 'counter') setDrinkModalOpen(true);
      else if (kind === 'memories') navigateToSection('memories');
      else if (kind === 'games' || kind === 'garden_pond') navigateToSection('arcade');
      else if (kind === 'jukebox') setSpotifyOpen((v) => !v);
      else if (kind === 'mailbox') navigateToSection('letters');
      else if (kind === 'wishboard') navigateToSection('wishboard');
      else if (kind === 'map') navigateToSection('map');
      else if (kind === 'movie_screen') {
        setMovieOpen(true);
        void maybeUnlockAchievement('first_movie_night');
      } else if (kind === 'pet') setPetOpen(true);
    },
    [maybeUnlockAchievement, navigateToSection]
  );

  // Dynamic Order Timer & Table-Only Barista Delivery Engine
  const processingOrderIdsRef = useRef(new Set<string>());
  useEffect(() => {
    if (!activeRoom || !me) return;
    const hasPending = drinks.some((d) => d.status === 'preparing' || d.status === 'ready_for_table');
    if (!hasPending) return;

    const checkOrders = () => {
      const now = Date.now();
      for (const order of drinks) {
        if (order.recipientId !== me.id) continue;
        if (processingOrderIdsRef.current.has(order.id)) continue;

        const readyTime = new Date(order.readyAt).getTime();
        if (order.status === 'preparing' && now >= readyTime) {
          processingOrderIdsRef.current.add(order.id);
          const seat = localSeatId ? CAFE_SEATS.find((s) => s.id === localSeatId) : null;
          if (seat) {
            backend
              .updateDrinkOrder(activeRoom.id, order.id, { status: 'delivering', tableId: seat.tableId })
              .then((updated) => {
                setDrinks((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
                canvasRef.current?.deliverOrderToTable(updated, seat.tableId);
              })
              .finally(() => processingOrderIdsRef.current.delete(order.id));
          } else {
            const itemDef = DRINKS_CATALOG.find((d) => d.id === order.drinkType);
            backend
              .updateDrinkOrder(activeRoom.id, order.id, { status: 'ready_for_table' })
              .then((updated) => {
                setDrinks((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
                canvasRef.current?.showBaristaNotice(
                  `${itemDef?.name ?? 'Your order'} is ready — please have a seat!`,
                  4500
                );
                pushToast(`☕ ${itemDef?.name ?? 'Order'} is ready! Sit at any table for Barista delivery.`);
              })
              .finally(() => processingOrderIdsRef.current.delete(order.id));
          }
        } else if (order.status === 'ready_for_table' && localSeatId) {
          const seat = CAFE_SEATS.find((s) => s.id === localSeatId);
          if (seat) {
            processingOrderIdsRef.current.add(order.id);
            backend
              .updateDrinkOrder(activeRoom.id, order.id, { status: 'delivering', tableId: seat.tableId })
              .then((updated) => {
                setDrinks((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
                canvasRef.current?.deliverOrderToTable(updated, seat.tableId);
              })
              .finally(() => processingOrderIdsRef.current.delete(order.id));
          }
        }
      }
    };

    checkOrders();
    const timer = window.setInterval(checkOrders, 500);
    return () => window.clearInterval(timer);
  }, [activeRoom, drinks, localSeatId, me, pushToast, setDrinks]);

  // Automatic Dynamic Weather Cycle when Auto-Weather is enabled
  useEffect(() => {
    if (!activeRoom || !me) return;
    if (!activeRoom.cafeConfig.weatherAuto) return;
    if (activeRoom.createdBy !== me.id) return;

    const timer = window.setInterval(() => {
      const idx = WEATHER_PRESETS.findIndex((w) => w.id === (activeRoom.cafeConfig.weather ?? 'gentle_rain'));
      const next = WEATHER_PRESETS[(idx + 1) % WEATHER_PRESETS.length];
      soundManager.setWeather(next.id);
      backend
        .updateRoomConfig(activeRoom.id, {
          ...activeRoom.cafeConfig,
          weather: next.id,
          weatherAuto: true,
        })
        .then(setActiveRoom)
        .catch(() => {});
    }, 95000);
    return () => window.clearInterval(timer);
  }, [activeRoom, me, setActiveRoom]);

  const handleOrderDelivered = useCallback(
    async (orderId: string, tableId: string) => {
      if (!activeRoom || !me) return;
      const updated = await backend.updateDrinkOrder(activeRoom.id, orderId, {
        status: 'served',
        tableId,
        deliveredAt: new Date().toISOString(),
      });
      setDrinks((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      const itemDef = DRINKS_CATALOG.find((d) => d.id === updated.drinkType);
      soundManager.playChime();
      if (updated.recipientId === me.id && !itemDef?.isPastry) {
        canvasRef.current?.setLocalHeldDrink(updated.drinkType);
      }
      pushToast(`🍰 Delivered ${itemDef?.name ?? 'your order'} to your table!`);
      void maybeUnlockAchievement('first_coffee');
    },
    [activeRoom, maybeUnlockAchievement, me, pushToast, setDrinks]
  );

  const handleConsumeOrder = useCallback(
    async (order: DrinkOrder) => {
      if (!activeRoom || !me || order.recipientId !== me.id) return;
      const currentRem = order.sipsRemaining ?? 3;
      if (currentRem <= 0) return;
      const nextRem = currentRem - 1;
      const isFinal = nextRem <= 0;
      const itemDef = DRINKS_CATALOG.find((d) => d.id === order.drinkType);

      if (itemDef?.isPastry) soundManager.playBite();
      else soundManager.playEmote('coffee');

      canvasRef.current?.triggerConsumeAnim(me.id, order.drinkType, isFinal);
      channelRef.current?.broadcastConsumeAnim({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        userId: me.id,
        drinkType: order.drinkType,
        sipsRemaining: nextRem,
        isFinal,
        createdAt: Date.now(),
      });

      const updated = await backend.updateDrinkOrder(activeRoom.id, order.id, {
        sipsRemaining: nextRem,
        status: isFinal ? 'finished' : 'served',
        finishedAt: isFinal ? new Date().toISOString() : null,
      });
      setDrinks((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));

      if (isFinal) {
        soundManager.playChime();
        const prof = await backend.awardBeans(me.id, 3);
        setMe(prof);
        pushToast(`✨ Finished ${itemDef?.name ?? 'your treat'}! (+3 🪙)`);
      }
    },
    [activeRoom, me, pushToast, setDrinks, setMe]
  );

  const handleConsumeKey = useCallback(() => {
    if (!me) return;
    const served = drinks.find((d) => d.status === 'served' && d.recipientId === me.id && (d.sipsRemaining ?? 3) > 0);
    if (served) {
      void handleConsumeOrder(served);
    }
  }, [drinks, handleConsumeOrder, me]);

  const handleOrderDrink = async (params: {
    drinkType: DrinkType;
    recipientId: string;
    note?: string;
    customization?: DrinkCustomization;
  }) => {
    if (!activeRoom || !me) return;
    const drink = await backend.orderDrink({
      roomId: activeRoom.id,
      orderedBy: me.id,
      recipientId: params.recipientId,
      drinkType: params.drinkType,
      note: params.note,
      customization: params.customization,
    });
    setDrinks((prev) => [drink, ...prev.filter((d) => d.id !== drink.id)]);
    canvasRef.current?.triggerDrinkPrep(drink);
    const info = DRINKS_CATALOG.find((d) => d.id === params.drinkType);
    const targetName = params.recipientId === me.id ? 'themselves' : partner?.displayName ?? 'their partner';
    await backend.sendMessage({
      roomId: activeRoom.id,
      senderId: me.id,
      type: 'action',
      content: `ordered ${info?.name ?? 'a treat'} (${drink.prepSeconds}s) for ${targetName}${params.note ? ` (“${params.note}”)` : ''}`,
    });
    pushToast(`⏱️ Preparing ${info?.name ?? 'order'} (${drink.prepSeconds}s) — sit at any table for delivery!`);
  };

  const handleSendEmote = async (action: EmoteAction) => {
    if (!activeRoom || !me) return;
    soundManager.unlockAndStart();
    soundManager.playEmote(action);
    const actDef = SPECIAL_ACTIONS.find((a) => a.id === action);
    if (actDef?.requiresProximity || action === 'sit_together') {
      canvasRef.current?.walkBesidePartner();
    }
    const targetId = partner?.id ?? me.id;
    await backend.emitEmoteAction(activeRoom.id, me.id, targetId, action, channelRef.current);
  };

  const handleAwardBeans = async (beans: number) => {
    if (!me) return;
    const updated = await backend.awardBeans(me.id, beans);
    setMe(updated);
  };

  const handleUpdateProfile = async (patch: Partial<UserProfile>) => {
    if (!me) return;
    const updated = await backend.updateProfile(me.id, patch);
    setMe(updated);
  };

  const handleUpdateRoomConfig = async (config: CafeConfig) => {
    if (!activeRoom) return;
    const updated = await backend.updateRoomConfig(activeRoom.id, config);
    setActiveRoom(updated);
  };

  const handleUnlockExpansion = async (expansionId: string, costCoins: number) => {
    if (!activeRoom || !me) return;
    if (me.cozyBeans < costCoins) return;
    const currentRooms = activeRoom.unlockedRooms ?? [];
    if (currentRooms.includes(expansionId)) return;
    const nextProf = await backend.awardBeans(me.id, -costCoins);
    setMe(nextProf);
    const updatedRoom = await backend.updateRoomProgress(activeRoom.id, {
      unlockedRooms: [...currentRooms, expansionId],
    });
    setActiveRoom(updatedRoom);
    void maybeUnlockAchievement('first_expansion');
    pushToast(`🗝️ Unlocked ${expansionId.replace(/_/g, ' ')}! Step inside the café to explore!`);
  };

  const handleSignOut = async () => {
    channelRef.current?.unsubscribe();
    sessionStorage.removeItem(ACTIVE_ROOM_SESSION_KEY);
    await backend.signOut();
    resetRoomState();
    setSession(null);
    setMe(null);
  };

  if (booting) {
    return (
      <div className="h-full w-full bg-[#090d1c] flex flex-col items-center justify-center gap-3">
        <Coffee className="w-8 h-8 text-[#f2a65a] animate-pulse" />
        <p className="font-pixel text-xs text-[#ebd7c3]">Warming up the espresso machine...</p>
      </div>
    );
  }

  if (!session || !me) {
    return (
      <AuthGate
        onAuthenticated={(s, prof) => {
          setSession(s);
          setMe(prof);
        }}
      />
    );
  }

  if (!activeRoom) {
    return (
      <RoomLobby
        user={me}
        initialInviteCode={initialInviteCode}
        onEnterRoom={(room) => {
          sessionStorage.setItem(ACTIVE_ROOM_SESSION_KEY, room.id);
          setActiveRoom(room);
          navigateToSection('cafe');
        }}
        onSignOut={handleSignOut}
      />
    );
  }

  const pendingInvite = games.find((g) => g.status === 'invited' && g.invitedBy !== me.id) ?? null;
  const unopenedSurprise =
    surprises.find((s) => s.recipientId === me.id && !s.openedAt) ?? null;
  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  const anyModalOpen =
    drinkModalOpen ||
    spotifyOpen ||
    stargazeOpen ||
    petOpen ||
    cassetteOpen ||
    movieOpen ||
    eventsModalOpen ||
    surpriseModalOpen ||
    notificationsOpen ||
    Boolean(unopenedSurprise);

  const cafeInputActive = activeSection === 'cafe' && !anyModalOpen;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#080c19]">
      {/* Persistent Top Floating HUD */}
      <TopNavBar
        room={activeRoom}
        me={me}
        partner={partner}
        partnerPresence={partnerPresence}
        connectionStatus={connectionStatus}
        activeSection={activeSection}
        pendingGameInvite={Boolean(pendingInvite)}
        unreadNotifications={unreadNotifCount}
        muted={volumes.muted}
        onNavigate={(sec) => {
          soundManager.playClick();
          navigateToSection(sec);
        }}
        onToggleMute={() => {
          soundManager.unlockAndStart();
          setVolumes(soundManager.updateVolumes({ muted: !volumes.muted }));
        }}
        onSelectWeather={async (weather: WeatherType, auto: boolean) => {
          soundManager.setWeather(weather);
          await handleUpdateRoomConfig({
            ...activeRoom.cafeConfig,
            weather,
            weatherAuto: auto,
          });
        }}
        onOpenEventsAchievements={() => setEventsModalOpen(true)}
        onOpenNotifications={() => setNotificationsOpen(true)}
      />

      {loadingRoom && (
        <div className="fixed inset-0 z-50 bg-[#090d1c]/85 flex flex-col items-center justify-center gap-3">
          <Sparkles className="w-6 h-6 text-[#f2a65a] animate-spin" />
          <p className="font-pixel text-xs text-[#f5e8da]">Opening {activeRoom.name}...</p>
        </div>
      )}

      {roomError && (
        <div className="fixed inset-0 z-50 bg-[#090d1c]/90 flex items-center justify-center p-4">
          <div className="cafe-panel rounded-2xl p-6 max-w-md text-center space-y-4">
            <p className="text-sm text-[#ffd7db]">{roomError}</p>
            <button
              type="button"
              onClick={() => {
                sessionStorage.removeItem(ACTIVE_ROOM_SESSION_KEY);
                resetRoomState();
              }}
              className="cafe-btn-primary rounded-lg px-4 py-2 text-xs font-pixel"
            >
              Return to Lobby
            </button>
          </div>
        </div>
      )}

      {/* Main 2D Phaser Café Environment */}
      <div className={`fixed inset-0 z-0 ${cafeInputActive ? 'pointer-events-auto' : 'pointer-events-none'}`}>
        <PhaserCafeCanvas
          ref={canvasRef}
          active={cafeInputActive}
          localUserId={me.id}
          localName={me.displayName}
          localAvatar={me.avatar}
          partnerUserId={partner?.id ?? null}
          partnerName={partner?.displayName ?? 'Partner'}
          partnerAvatar={partner?.avatar ?? null}
          partnerOnline={Boolean(partnerPresence?.online)}
          cafeConfig={activeRoom.cafeConfig}
          pet={pet}
          unlockedRooms={activeRoom.unlockedRooms}
          servedOrders={drinks.filter((d) => d.status === 'served')}
          onLocalPlayerMove={handleLocalPlayerMove}
          onInteract={handleCanvasInteract}
          onNearbyPrompt={setNearbyPrompt}
          onCozyTableState={setCozyState}
          onOrderDelivered={handleOrderDelivered}
          onConsumeKey={handleConsumeKey}
          onThunderFlash={() => soundManager.playThunder()}
        />

        {activeSection === 'cafe' && (
          <>
            <div
              className="pointer-events-none fixed inset-0 z-10"
              style={{
                background:
                  'radial-gradient(ellipse at center, transparent 58%, rgba(6, 9, 20, 0.58) 100%)',
              }}
            />
            <OrderStatusBanner
              orders={drinks}
              me={me}
              partner={partner}
              onConsumeOrder={handleConsumeOrder}
            />

            <WindowTogetherOverlay active={cozyState.bothAtWindow} me={me} partner={partner} />

            <QuickActionsDock
              currentZone={cozyState.zone}
              sameTableTogether={cozyState.sameTable}
              nearbyPrompt={nearbyPrompt}
              pendingInvite={pendingInvite}
              partnerName={partner?.displayName ?? 'Partner'}
              hasSpotifyTrack={Boolean(activeRoom.cafeConfig.spotifyUrl)}
              petAdopted={Boolean(pet)}
              onTriggerInteract={() => canvasRef.current?.triggerInteract()}
              onStandUp={() => canvasRef.current?.standUp()}
              onOpenDrinkMenu={() => setDrinkModalOpen(true)}
              onToggleSpotify={() => setSpotifyOpen((v) => !v)}
              onOpenStargaze={() => {
                setStargazeOpen(true);
                void maybeUnlockAchievement('first_stargaze');
              }}
              onOpenPet={() => setPetOpen(true)}
              onOpenVoice={() => setCassetteOpen(true)}
              onOpenMovie={() => {
                setMovieOpen(true);
                void maybeUnlockAchievement('first_movie_night');
              }}
              onOpenSurprise={() => setSurpriseModalOpen(true)}
              onSendEmote={handleSendEmote}
              onAcceptInvite={async (inv) => {
                soundManager.playChime();
                await backend.updateGameSession(activeRoom.id, inv.id, { status: 'active' });
                setActiveGameId(inv.id);
                navigateToSection('arcade');
              }}
            />

            <SpotifyPlayerDrawer
              open={spotifyOpen}
              spotifyUrl={activeRoom.cafeConfig.spotifyUrl}
              spotifyTitle={activeRoom.cafeConfig.spotifyTitle}
              builtInMusicMuted={volumes.music === 0 || volumes.muted}
              onClose={() => setSpotifyOpen(false)}
              onSelectSpotify={async (url, title) => {
                await handleUpdateRoomConfig({
                  ...activeRoom.cafeConfig,
                  spotifyUrl: url,
                  spotifyTitle: title,
                });
              }}
              onPauseBuiltInMusic={() => setVolumes(soundManager.updateVolumes({ music: 0 }))}
            />

            <TouchControls
              visible={isTouchDevice || forceTouchControls}
              alwaysShow={forceTouchControls}
              onVectorChange={(vx, vy) => canvasRef.current?.setJoystickVector(vx, vy)}
              onInteract={() => {
                if (nearbyPrompt?.label === 'Seated') canvasRef.current?.standUp();
                else canvasRef.current?.triggerInteract();
              }}
              interactLabel={nearbyPrompt ? (nearbyPrompt.label === 'Seated' ? 'Stand' : 'Interact') : null}
            />
          </>
        )}
      </div>

      {/* Sub-views routed above mounted canvas */}
      {activeSection === 'arcade' && (
        <div className="fixed inset-0 z-20">
          <GamesHub
            me={me}
            partner={partner}
            games={games}
            activeGameId={activeGameId}
            triviaQuestions={triviaQuestions}
            unlockedRecipes={activeRoom.unlockedRecipes}
            fishCollection={activeRoom.fishCollection}
            plushies={activeRoom.plushies}
            onUnlockRecipe={async (recipeId, cost) => {
              if (me.cozyBeans < cost) return;
              const nextProf = await backend.awardBeans(me.id, -cost);
              setMe(nextProf);
              const updated = await backend.updateRoomProgress(activeRoom.id, {
                unlockedRecipes: [...(activeRoom.unlockedRecipes ?? ['pizza', 'pasta', 'pancakes']), recipeId],
              });
              setActiveRoom(updated);
            }}
            onCatchFish={async (fishId) => {
              const cur = activeRoom.fishCollection ?? [];
              if (!cur.includes(fishId)) {
                const updated = await backend.updateRoomProgress(activeRoom.id, { fishCollection: [...cur, fishId] });
                setActiveRoom(updated);
              }
            }}
            onWinPlushie={async (plushieId) => {
              const cur = activeRoom.plushies ?? [];
              if (!cur.includes(plushieId)) {
                const updated = await backend.updateRoomProgress(activeRoom.id, { plushies: [...cur, plushieId] });
                setActiveRoom(updated);
              }
            }}
            onSelectGame={setActiveGameId}
            onCreateInvite={(gameType: MiniGameType, initialState) =>
              backend.createGameInvite({
                roomId: activeRoom.id,
                invitedBy: me.id,
                partnerId: partner?.id ?? me.id,
                gameType,
                initialState,
              })
            }
            onUpdateGame={async (gameId, patch) => {
              const updated = await backend.updateGameSession(activeRoom.id, gameId, patch);
              if (updated.status === 'finished' && updated.winnerId === me.id) {
                void maybeUnlockAchievement('first_game_won');
              }
              if (games.length >= 9) {
                void maybeUnlockAchievement('ten_games_played');
              }
            }}
            onAddTriviaQuestion={async (q) => {
              await backend.addTriviaQuestion({
                roomId: activeRoom.id,
                createdBy: me.id,
                question: q.question,
                options: q.options,
                correctIndex: null,
                category: q.category,
              });
            }}
            onWinBeans={handleAwardBeans}
          />
        </div>
      )}

      {activeSection === 'daily' && (
        <div className="fixed inset-0 z-20">
          <DailyMomentsView
            room={activeRoom}
            me={me}
            partner={partner}
            entries={dailyEntries}
            onSaveResponse={async ({ entryDate, promptIndex, patch, markCompleted }) => {
              const memberIds = members.map((m) => m.userId);
              const res = await backend.saveDailyResponse({
                roomId: activeRoom.id,
                userId: me.id,
                entryDate,
                promptIndex,
                memberIds,
                patch,
                markCompleted,
              });
              setActiveRoom(res.room);
              setDailyEntries((prev) =>
                prev.some((e) => e.entryDate === res.entry.entryDate)
                  ? prev.map((e) => (e.entryDate === res.entry.entryDate ? res.entry : e))
                  : [res.entry, ...prev]
              );
            }}
            onRewardBeans={handleAwardBeans}
          />
        </div>
      )}

      {activeSection === 'memories' && (
        <div className="fixed inset-0 z-20">
          <MemoriesWallView
            me={me}
            partner={partner}
            memories={memories}
            timelineEntries={timelineEntries}
            onUploadMemory={async (params) => {
              await backend.uploadMemory({
                roomId: activeRoom.id,
                uploadedBy: me.id,
                ...params,
              });
              void maybeUnlockAchievement('first_memory');
            }}
            onMoveMemory={async (memoryId, posX, posY, rotation) => {
              await backend.updateMemoryPosition(activeRoom.id, memoryId, posX, posY, rotation);
            }}
            onDeleteMemory={async (memoryId, imagePath) => {
              await backend.deleteMemory(activeRoom.id, memoryId, imagePath);
            }}
            onAddTimelineEntry={async (params) => {
              await backend.addTimelineEntry({
                roomId: activeRoom.id,
                authorId: me.id,
                ...params,
              });
            }}
          />
        </div>
      )}

      {activeSection === 'letters' && (
        <div className="fixed inset-0 z-20">
          <LettersView
            me={me}
            partner={partner}
            letters={letters}
            memoryJar={memoryJar}
            onSendLetter={async (params) => {
              await backend.sendLetter({
                roomId: activeRoom.id,
                senderId: me.id,
                recipientId: partner?.id ?? me.id,
                ...params,
              });
              void maybeUnlockAchievement('first_letter');
            }}
            onOpenLetter={async (letterId) => {
              await backend.markLetterOpened(activeRoom.id, letterId);
            }}
            onAddJarEntry={async (content) => {
              await backend.addMemoryJarEntry({
                roomId: activeRoom.id,
                authorId: me.id,
                content,
              });
            }}
          />
        </div>
      )}

      {activeSection === 'wishboard' && (
        <div className="fixed inset-0 z-20">
          <WishBoardView
            me={me}
            partner={partner}
            wishes={wishItems}
            onCreateWish={async (params) => {
              await backend.createWishItem({
                roomId: activeRoom.id,
                authorId: me.id,
                ...params,
              });
            }}
            onUpdateWish={async (wishId, patch) => {
              await backend.updateWishItem(activeRoom.id, wishId, patch);
            }}
            onDeleteWish={async (wishId) => {
              await backend.deleteWishItem(activeRoom.id, wishId);
            }}
          />
        </div>
      )}

      {activeSection === 'map' && (
        <div className="fixed inset-0 z-20">
          <DistanceMapView
            me={me}
            partner={partner}
            mapConfig={activeRoom.mapConfig ?? DEFAULT_MAP_CONFIG}
            onUpdateMapConfig={async (nextMap) => {
              const updated = await backend.updateRoomProgress(activeRoom.id, { mapConfig: nextMap });
              setActiveRoom(updated);
            }}
            onWinBeans={handleAwardBeans}
            onCompleteTrainTrip={() => maybeUnlockAchievement('first_virtual_trip')}
          />
        </div>
      )}

      {activeSection === 'settings' && (
        <div className="fixed inset-0 z-20">
          <SettingsView
            me={me}
            room={activeRoom}
            volumes={volumes}
            forceTouchControls={forceTouchControls}
            onUpdateProfile={handleUpdateProfile}
            onUpdateRoomConfig={handleUpdateRoomConfig}
            onUnlockExpansion={handleUnlockExpansion}
            onUpdateVolumes={(patch) => setVolumes(soundManager.updateVolumes(patch))}
            onToggleForceTouch={setForceTouchControls}
            onSwitchRoom={() => {
              channelRef.current?.unsubscribe();
              sessionStorage.removeItem(ACTIVE_ROOM_SESSION_KEY);
              resetRoomState();
            }}
            onSignOut={handleSignOut}
          />
        </div>
      )}

      {/* Persistent Collapsible Chat Drawer */}
      <ChatPanel
        messages={messages}
        me={me}
        partner={partner}
        partnerTyping={partnerTyping}
        windowTogether={cozyState.bothAtWindow}
        onSendMessage={async (content, type = 'text', metadata) => {
          await backend.sendMessage({
            roomId: activeRoom.id,
            senderId: me.id,
            type,
            content,
            metadata,
          });
        }}
        onToggleReaction={async (messageId, emoji) => {
          await backend.toggleReaction(activeRoom.id, messageId, emoji, me.id);
        }}
        onTypingChange={(typing) => canvasRef.current?.setLocalTyping(typing)}
      />

      {/* World Modals & Overlays */}
      <DrinkMenuModal
        open={drinkModalOpen}
        me={me}
        partner={partner}
        recentDrinks={drinks}
        onClose={() => setDrinkModalOpen(false)}
        onOrderDrink={handleOrderDrink}
      />

      <StargazingOverlay
        open={stargazeOpen}
        onClose={() => setStargazeOpen(false)}
        onSendPromptReply={async (content) => {
          await backend.sendMessage({ roomId: activeRoom.id, senderId: me.id, type: 'text', content });
        }}
      />

      <PetPanel
        open={petOpen}
        pet={pet}
        onClose={() => setPetOpen(false)}
        onAdoptOrUpdate={async (params) => {
          const updated = await backend.adoptOrUpdatePet({ roomId: activeRoom.id, ...params });
          setPet(updated);
        }}
        onAction={async (action) => {
          const updated = await backend.performPetAction(activeRoom.id, me.id, action);
          setPet(updated);
        }}
      />

      <MovieRoomModal
        open={movieOpen}
        me={me}
        partner={partner}
        session={mediaSession ?? createDefaultMediaSession(activeRoom.id)}
        messages={messages}
        onClose={() => setMovieOpen(false)}
        onSyncMedia={async (patch) => {
          const updated = await backend.updateMediaSession(activeRoom.id, me.id, patch);
          setMediaSession(updated);
        }}
        onSendChat={async (content) => {
          await backend.sendMessage({ roomId: activeRoom.id, senderId: me.id, type: 'text', content });
        }}
      />

      <CassettePlayerModal
        open={cassetteOpen}
        me={me}
        partner={partner}
        tapes={voiceMessages}
        onClose={() => setCassetteOpen(false)}
        onUploadTape={async (params) => {
          await backend.uploadVoiceMessage({ roomId: activeRoom.id, senderId: me.id, ...params });
        }}
        onDeleteTape={async (vid, audioPath) => {
          await backend.deleteVoiceMessage(activeRoom.id, vid, audioPath);
        }}
      />

      <EventsAchievementsModal
        open={eventsModalOpen}
        achievements={achievements}
        events={events}
        celebrationActive={Boolean(activeRoom.cafeConfig.celebrationPreview)}
        onToggleCelebration={async () => {
          await handleUpdateRoomConfig({
            ...activeRoom.cafeConfig,
            celebrationPreview: !activeRoom.cafeConfig.celebrationPreview,
          });
        }}
        onAddEvent={async (params) => {
          await backend.addSpecialEvent({ roomId: activeRoom.id, createdBy: me.id, ...params });
        }}
        onDeleteEvent={async (evId) => {
          await backend.deleteSpecialEvent(activeRoom.id, evId);
        }}
        onClose={() => setEventsModalOpen(false)}
      />

      <SurpriseArrivalModal
        open={surpriseModalOpen}
        me={me}
        partner={partner}
        incomingSurprise={unopenedSurprise}
        onClose={() => setSurpriseModalOpen(false)}
        onOpenSurprise={async (sid) => {
          await backend.markSurpriseOpened(activeRoom.id, sid);
        }}
        onSendSurprise={async (params) => {
          await backend.sendSurpriseDelivery({
            roomId: activeRoom.id,
            senderId: me.id,
            recipientId: partner?.id ?? me.id,
            ...params,
          });
          pushToast('🎁 Surprise gift box sent!');
        }}
      />

      <NotificationsDrawer
        open={notificationsOpen}
        notifications={notifications}
        onMarkAllRead={markNotificationsRead}
        onClearAll={() => {
          markNotificationsRead();
          setNotificationsOpen(false);
        }}
        onClose={() => setNotificationsOpen(false)}
      />

      {/* Floating Cozy Toasts */}
      <div className="pointer-events-none fixed top-16 right-3 z-50 flex flex-col items-end gap-2">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="cafe-panel rounded-xl px-3.5 py-2 text-xs text-[#f5e8da] border-[#f2a65a]/70 shadow-xl max-w-xs"
            >
              {t.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default App;
