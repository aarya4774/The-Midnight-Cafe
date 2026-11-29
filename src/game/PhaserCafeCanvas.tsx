import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import Phaser from 'phaser';
import type {
  AvatarConfig,
  BroadcastEmoteEvent,
  CafeConfig,
  CafeZone,
  DrinkOrder,
  DrinkType,
  PlayerRealtimeState,
  ProjectedNameplate,
  VirtualPetState,
} from '../types/cafe';
import { CafeScene, type SceneCallbacks } from './CafeScene';
import type { InteractableDef } from './cafeLayout';

export interface CafeCanvasHandle {
  applyRemoteState: (state: PlayerRealtimeState) => void;
  setPartnerOnline: (online: boolean) => void;
  showSpeechBubble: (userId: string, text: string) => void;
  triggerEmote: (event: BroadcastEmoteEvent) => void;
  walkBesidePartner: () => void;
  focusZone: (zone: CafeZone) => void;
  triggerDrinkPrep: (drink: DrinkOrder) => void;
  deliverOrderToTable: (order: DrinkOrder, tableId: string) => void;
  showBaristaNotice: (message: string, durationMs?: number) => void;
  syncServedTableItems: (orders: DrinkOrder[]) => void;
  triggerConsumeAnim: (userId: string, drinkType: DrinkType, isFinal: boolean) => void;
  setLocalHeldDrink: (drink: DrinkType | null) => void;
  setLocalTyping: (typing: boolean) => void;
  setJoystickVector: (vx: number, vy: number) => void;
  triggerInteract: () => void;
  standUp: () => void;
}

interface PhaserCafeCanvasProps {
  active: boolean;
  localUserId: string;
  localName: string;
  localAvatar: AvatarConfig;
  partnerUserId: string | null;
  partnerName: string;
  partnerAvatar: AvatarConfig | null;
  partnerOnline: boolean;
  cafeConfig: CafeConfig;
  pet?: VirtualPetState | null;
  unlockedRooms?: string[];
  servedOrders: DrinkOrder[];
  onLocalPlayerMove: SceneCallbacks['onLocalPlayerMove'];
  onInteract: (kind: InteractableDef['kind']) => void;
  onNearbyPrompt: SceneCallbacks['onNearbyPrompt'];
  onCozyTableState: (state: { sameTable: boolean; bothAtWindow: boolean; zone: CafeZone }) => void;
  onOrderDelivered: (orderId: string, tableId: string) => void;
  onConsumeKey: () => void;
  onThunderFlash: () => void;
}

export const PhaserCafeCanvas = forwardRef<CafeCanvasHandle, PhaserCafeCanvasProps>(function PhaserCafeCanvas(
  props,
  ref
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<CafeScene | null>(null);
  const plateRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const callbacksRef = useRef<Omit<SceneCallbacks, 'onNameplates'>>({
    onLocalPlayerMove: props.onLocalPlayerMove,
    onInteract: props.onInteract,
    onNearbyPrompt: props.onNearbyPrompt,
    onCozyTableState: props.onCozyTableState,
    onOrderDelivered: props.onOrderDelivered,
    onConsumeKey: props.onConsumeKey,
    onThunderFlash: props.onThunderFlash,
  });

  callbacksRef.current = {
    onLocalPlayerMove: props.onLocalPlayerMove,
    onInteract: props.onInteract,
    onNearbyPrompt: props.onNearbyPrompt,
    onCozyTableState: props.onCozyTableState,
    onOrderDelivered: props.onOrderDelivered,
    onConsumeKey: props.onConsumeKey,
    onThunderFlash: props.onThunderFlash,
  };

  const updateDomNameplates = (plates: ProjectedNameplate[]) => {
    const map = new Map(plates.map((p) => [p.id, p]));
    (['self', 'partner', 'barista', 'pet'] as const).forEach((key) => {
      const node = plateRefs.current[key];
      if (!node) return;
      const p = map.get(key);
      if (!p || !p.visible) {
        node.style.opacity = '0';
        return;
      }
      node.style.opacity = '1';
      node.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
      const textSpan = node.querySelector('[data-name]');
      if (textSpan && textSpan.textContent !== p.name) {
        textSpan.textContent = p.name;
      }
    });
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.innerHTML = '';

    const scene = new CafeScene({
      onLocalPlayerMove: (s) => callbacksRef.current.onLocalPlayerMove(s),
      onInteract: (k) => callbacksRef.current.onInteract(k),
      onNearbyPrompt: (p) => callbacksRef.current.onNearbyPrompt(p),
      onCozyTableState: (c) => callbacksRef.current.onCozyTableState(c),
      onOrderDelivered: (orderId, tableId) => callbacksRef.current.onOrderDelivered(orderId, tableId),
      onConsumeKey: () => callbacksRef.current.onConsumeKey(),
      onThunderFlash: () => callbacksRef.current.onThunderFlash(),
      onNameplates: updateDomNameplates,
    });
    scene.setInputEnabled(props.active);
    scene.syncLocalPlayer(props.localUserId, props.localName, props.localAvatar);
    scene.syncPartnerIdentity(props.partnerUserId, props.partnerName, props.partnerAvatar);
    scene.setPartnerOnline(props.partnerOnline);
    scene.applyCafeConfig(props.cafeConfig);
    scene.syncVirtualPet(props.pet ?? null);
    scene.applyUnlockedRooms(props.unlockedRooms ?? ['main_cafe']);
    sceneRef.current = scene;

    const game = new Phaser.Game({
      type: Phaser.CANVAS,
      parent: el,
      width: el.clientWidth || window.innerWidth,
      height: el.clientHeight || window.innerHeight,
      backgroundColor: '#080c19',
      pixelArt: true,
      roundPixels: true,
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      scene: [scene],
    });

    let destroyed = false;

    const resizeObserver = new ResizeObserver(() => {
      if (destroyed || !game.isBooted) return;
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w > 0 && h > 0) {
        game.scale.resize(w, h);
      }
    });
    resizeObserver.observe(el);

    const onVisibilityChange = () => {
      if (destroyed || !game.isBooted) return;
      if (document.visibilityState === 'visible') {
        const w = el.clientWidth || window.innerWidth;
        const h = el.clientHeight || window.innerHeight;
        if (w > 0 && h > 0) {
          game.scale.resize(w, h);
          game.scale.refresh();
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      destroyed = true;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      resizeObserver.disconnect();
      sceneRef.current = null;
      game.destroy(true);
      el.innerHTML = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    sceneRef.current?.setInputEnabled(props.active);
  }, [props.active]);

  useEffect(() => {
    sceneRef.current?.syncLocalPlayer(props.localUserId, props.localName, props.localAvatar);
  }, [props.localUserId, props.localName, props.localAvatar]);

  useEffect(() => {
    sceneRef.current?.syncPartnerIdentity(props.partnerUserId, props.partnerName, props.partnerAvatar);
  }, [props.partnerUserId, props.partnerName, props.partnerAvatar]);

  useEffect(() => {
    sceneRef.current?.setPartnerOnline(props.partnerOnline);
  }, [props.partnerOnline]);

  useEffect(() => {
    sceneRef.current?.applyCafeConfig(props.cafeConfig);
  }, [props.cafeConfig]);

  useEffect(() => {
    sceneRef.current?.syncVirtualPet(props.pet ?? null);
  }, [props.pet]);

  useEffect(() => {
    sceneRef.current?.applyUnlockedRooms(props.unlockedRooms ?? ['main_cafe']);
  }, [props.unlockedRooms]);

  useEffect(() => {
    sceneRef.current?.syncServedTableItems(props.servedOrders);
  }, [props.servedOrders]);

  useImperativeHandle(ref, () => ({
    applyRemoteState: (state) => sceneRef.current?.applyRemoteState(state),
    setPartnerOnline: (online) => sceneRef.current?.setPartnerOnline(online),
    showSpeechBubble: (uid, text) => sceneRef.current?.showSpeechBubble(uid, text),
    triggerEmote: (ev) => sceneRef.current?.triggerEmoteEffect(ev),
    walkBesidePartner: () => sceneRef.current?.walkBesidePartner(),
    focusZone: (zone) => sceneRef.current?.focusZone(zone),
    triggerDrinkPrep: (drink) => sceneRef.current?.triggerDrinkPreparation(drink),
    deliverOrderToTable: (order, tableId) => sceneRef.current?.deliverOrderToTable(order, tableId),
    showBaristaNotice: (msg, durationMs) => sceneRef.current?.showBaristaNotice(msg, durationMs),
    syncServedTableItems: (orders) => sceneRef.current?.syncServedTableItems(orders),
    triggerConsumeAnim: (uid, drinkType, isFinal) => sceneRef.current?.triggerConsumeAnimation(uid, drinkType, isFinal),
    setLocalHeldDrink: (drink) => sceneRef.current?.setLocalHeldDrink(drink),
    setLocalTyping: (typing) => sceneRef.current?.setLocalTyping(typing),
    setJoystickVector: (vx, vy) => sceneRef.current?.setJoystickVector(vx, vy),
    triggerInteract: () => sceneRef.current?.triggerContextualInteract(),
    standUp: () => sceneRef.current?.standUpLocal(),
  }));

  return (
    <div className="relative w-full h-full overflow-hidden select-none">
      <div ref={containerRef} className="w-full h-full" />

      {/* Crisp Native-DPI DOM Nameplates (never blurry under pixel-art canvas zoom!) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          ref={(el) => {
            plateRefs.current.self = el;
          }}
          style={{ opacity: 0, willChange: 'transform' }}
          className="absolute top-0 left-0 px-2 py-0.5 rounded-md bg-[#160d0a]/85 border border-[#f2a65a]/70 shadow-md"
        >
          <span data-name className="text-[11px] font-semibold tracking-wide text-[#f5e8da] whitespace-nowrap">
            {props.localName}
          </span>
        </div>

        <div
          ref={(el) => {
            plateRefs.current.partner = el;
          }}
          style={{ opacity: 0, willChange: 'transform' }}
          className="absolute top-0 left-0 px-2 py-0.5 rounded-md bg-[#160d0a]/85 border border-[#7eb088]/75 shadow-md"
        >
          <span data-name className="text-[11px] font-semibold tracking-wide text-[#f5e8da] whitespace-nowrap">
            {props.partnerName}
          </span>
        </div>

        <div
          ref={(el) => {
            plateRefs.current.barista = el;
          }}
          style={{ opacity: 0, willChange: 'transform' }}
          className="absolute top-0 left-0 px-2 py-0.5 rounded-md bg-[#1b2b22]/85 border border-[#7eb088]/60 shadow"
        >
          <span data-name className="text-[10px] font-semibold tracking-wide text-[#d9edd2] whitespace-nowrap">
            Barista
          </span>
        </div>

        <div
          ref={(el) => {
            plateRefs.current.pet = el;
          }}
          style={{ opacity: 0, willChange: 'transform' }}
          className="absolute top-0 left-0 px-2 py-0.5 rounded-md bg-[#291a16]/85 border border-[#f28ca6]/70 shadow"
        >
          <span data-name className="text-[10px] font-semibold tracking-wide text-[#ffd875] whitespace-nowrap">
            🐾 Pet
          </span>
        </div>
      </div>
    </div>
  );
});
