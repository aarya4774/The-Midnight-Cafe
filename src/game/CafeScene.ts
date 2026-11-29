import Phaser from 'phaser';
import { DRINKS_CATALOG, PET_BREEDS, SPECIAL_ACTIONS } from '../data/catalog';
import type {
  AvatarConfig,
  BroadcastEmoteEvent,
  CafeConfig,
  CafeZone,
  Direction,
  DrinkOrder,
  DrinkType,
  PlayerRealtimeState,
  ProjectedNameplate,
  TimeOfDay,
  VirtualPetState,
  WeatherType,
} from '../types/cafe';
import {
  CAFE_INTERACTABLES,
  CAFE_SEATS,
  CAFE_TABLES,
  detectZoneFromPosition,
  MAP_COLS,
  TILE_SIZE,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type InteractableDef,
  type SeatDef,
} from './cafeLayout';
import { AVATAR_FRAME_H, AVATAR_FRAME_W, buildAvatarSpriteSheet } from './pixelArt/avatarRenderer';
import { generateCafePixelTextures } from './pixelArt/cafeAssets';
import { ensurePetTexture, generateWorldExtraAssets } from './pixelArt/worldProps';

export interface SceneCallbacks {
  onLocalPlayerMove: (state: Omit<PlayerRealtimeState, 'updatedAt'>) => void;
  onInteract: (kind: InteractableDef['kind']) => void;
  onNearbyPrompt: (prompt: { label: string; actionLabel: string; kind: 'seat' | InteractableDef['kind']; seatId?: string } | null) => void;
  onCozyTableState: (state: { sameTable: boolean; bothAtWindow: boolean; zone: CafeZone }) => void;
  onNameplates: (plates: ProjectedNameplate[]) => void;
  onOrderDelivered: (orderId: string, tableId: string) => void;
  onConsumeKey: () => void;
  onThunderFlash: () => void;
}

interface PlayerVisual {
  userId: string;
  name: string;
  sprite: Phaser.GameObjects.Sprite;
  bubbleBg: Phaser.GameObjects.Graphics;
  bubbleText: Phaser.GameObjects.Text;
  bubbleKind: 'none' | 'speech' | 'typing';
  bubbleTimer?: Phaser.Time.TimerEvent;
  avatarHash: string;
  textureKey: string;
  direction: Direction;
  sittingSeatId: string | null;
  heldDrink: DrinkType | null;
  isTyping: boolean;
  lastSteamAt: number;
}

interface CollisionRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export class CafeScene extends Phaser.Scene {
  private callbacks: SceneCallbacks;
  private localUserId = '';
  private partnerUserId: string | null = null;
  private localName = 'You';
  private partnerName = 'Partner';

  private localVisual: PlayerVisual | null = null;
  private remoteVisual: PlayerVisual | null = null;
  private partnerIsOnline = false;
  private sceneReady = false;
  private inputEnabled = true;
  private localPos = new Phaser.Math.Vector2(18 * TILE_SIZE, 11 * TILE_SIZE);
  private remoteTarget = new Phaser.Math.Vector2(20 * TILE_SIZE, 11 * TILE_SIZE);
  private remoteCurrent = new Phaser.Math.Vector2(20 * TILE_SIZE, 11 * TILE_SIZE);
  private remoteIsMoving = false;
  private walkTarget: { x: number; y: number; seat?: SeatDef; stuckMs?: number } | null = null;
  private walkMarker?: Phaser.GameObjects.Arc;

  private joystickVec = new Phaser.Math.Vector2(0, 0);
  private pressedKeys = new Set<string>();
  private keyDownHandler?: (e: KeyboardEvent) => void;
  private keyUpHandler?: (e: KeyboardEvent) => void;
  private blurHandler?: () => void;

  private colliders: CollisionRect[] = [];
  private seatSprites = new Map<string, Phaser.GameObjects.Sprite>();
  private tableDecorSprites: Phaser.GameObjects.Image[] = [];
  private fairyLightsGroup?: Phaser.GameObjects.Group;
  private extraPlantsGroup?: Phaser.GameObjects.Group;
  private catSprite?: Phaser.GameObjects.Sprite;
  private baristaSprite?: Phaser.GameObjects.Sprite;
  private baristaTray?: Phaser.GameObjects.Image;
  private baristaBubbleBg?: Phaser.GameObjects.Graphics;
  private baristaBubbleText?: Phaser.GameObjects.Text;
  private baristaBubbleTimer?: Phaser.Time.TimerEvent;
  private baristaState: {
    mode: 'idle' | 'delivering' | 'returning';
    waypoints: Array<{ x: number; y: number }>;
    order?: DrinkOrder;
    tableId?: string;
    pauseUntil?: number;
  } = { mode: 'idle', waypoints: [] };
  private baristaQueue: Array<{ order: DrinkOrder; tableId: string }> = [];
  private tableServedGroup?: Phaser.GameObjects.Group;
  private tableHotSpots: Array<{ x: number; y: number }> = [];
  private lastTableSteamAt = 0;

  // Terrace animated objects
  private stars: Array<{ dot: Phaser.GameObjects.Rectangle; phase: number; speed: number }> = [];
  private cityLights: Array<{ rect: Phaser.GameObjects.Rectangle; baseAlpha: number; phase: number }> = [];
  private fireflies: Array<{ dot: Phaser.GameObjects.Rectangle; baseX: number; baseY: number; phase: number }> = [];
  private raindrops: Array<{ line: Phaser.GameObjects.Rectangle; speed: number; isOutside: boolean }> = [];
  private snowflakes: Array<{ img: Phaser.GameObjects.Image; speedY: number; phase: number; isOutside: boolean }> = [];
  private fogBands: Array<{ rect: Phaser.GameObjects.Rectangle; speedX: number }> = [];
  private lightningOverlay?: Phaser.GameObjects.Rectangle;
  private timeOverlay?: Phaser.GameObjects.Rectangle;
  private wallpaperTint?: Phaser.GameObjects.Rectangle;
  private activeWeather: WeatherType = 'gentle_rain';
  private windLeaves: Array<{ img: Phaser.GameObjects.Image; vx: number; vy: number }> = [];
  private nextLightningAt = 0;
  private nextShootingStarAt = 0;
  private warmGlows: Array<{ img: Phaser.GameObjects.Image; baseScale: number; phase: number }> = [];

  private celebrationGroup?: Phaser.GameObjects.Group;
  private virtualPetSprite?: Phaser.GameObjects.Sprite;
  private virtualPetData: VirtualPetState | null = null;
  private unlockedRooms = new Set<string>(['main_cafe']);
  private wingLocks = new Map<string, { badge: Phaser.GameObjects.Text; collider: CollisionRect }>();

  private pendingConfig: CafeConfig | null = null;
  private pendingLocalAvatar: AvatarConfig | null = null;
  private pendingPartnerAvatar: AvatarConfig | null = null;
  private pendingPet: VirtualPetState | null = null;
  private pendingUnlockedRooms: string[] | null = null;

  private lastBroadcastAt = 0;
  private lastCozySig = '';
  private lastCozySparkleAt = 0;
  private activeNearby: { label: string; actionLabel: string; kind: 'seat' | InteractableDef['kind']; seatId?: string } | null = null;

  constructor(callbacks: SceneCallbacks) {
    super({ key: 'CafeScene' });
    this.callbacks = callbacks;
  }

  create(): void {
    generateCafePixelTextures(this);
    generateWorldExtraAssets(this);
    this.createAnimations();
    this.buildWorldMap();
    this.buildWorldExtensions();
    this.buildTerraceBackdrop();
    this.buildArchitectureAndDecor();
    this.buildFurniture();
    this.buildRainOverlay();
    this.setupInput();

    this.walkMarker = this.add.circle(0, 0, 5, 0xf2a65a, 0).setStrokeStyle(1.5, 0xf2a65a, 0.85).setDepth(20).setVisible(false);

    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.updateCameraZoom();
    this.scale.on('resize', () => this.updateCameraZoom());

    this.sceneReady = true;

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanupInputListeners());
    this.events.once(Phaser.Scenes.Events.DESTROY, () => this.cleanupInputListeners());

    if (this.localUserId && this.pendingLocalAvatar) {
      this.syncLocalPlayer(this.localUserId, this.localName, this.pendingLocalAvatar);
    }
    if (this.partnerUserId && this.pendingPartnerAvatar) {
      this.syncPartnerIdentity(this.partnerUserId, this.partnerName, this.pendingPartnerAvatar);
    }
    if (this.pendingConfig) {
      this.applyCafeConfig(this.pendingConfig);
    }
    if (this.pendingPet) {
      this.syncVirtualPet(this.pendingPet);
    }
    if (this.pendingUnlockedRooms) {
      this.applyUnlockedRooms(this.pendingUnlockedRooms);
    }
  }

  private updateCameraZoom(): void {
    const cam = this.cameras.main;
    if (!cam) return;
    const vw = this.scale.width;
    const vh = this.scale.height;
    // Responsive zoom so the cozy café feels crisp on desktop & comfortable on mobile
    const zoomX = vw / (WORLD_WIDTH * 0.72);
    const zoomY = vh / (WORLD_HEIGHT * 0.72);
    const ideal = Math.max(1.45, Math.min(2.6, Math.min(zoomX, zoomY)));
    cam.setZoom(ideal);
  }

  private createAnimations(): void {
    const ensureAnim = (key: string, texture: string, frames: number[], frameRate: number) => {
      if (this.anims.exists(key)) return;
      this.anims.create({
        key,
        frames: frames.map((frame) => ({ key: texture, frame })),
        frameRate,
        repeat: -1,
      });
    };

    ensureAnim('anim_window', 'prop_window', [0, 1, 2], 3);
    ensureAnim('anim_curtain', 'prop_curtain', [0, 1], 1.3);
    ensureAnim('anim_fireplace', 'prop_fireplace', [0, 1, 2], 6);
    ensureAnim('anim_barista', 'prop_barista', [0, 1, 0, 2], 1.6);
    ensureAnim('anim_espresso', 'prop_espresso', [0, 1], 1.5);
    ensureAnim('anim_cat', 'prop_cat', [0, 1], 1.2);
  }

  private buildWorldMap(): void {
    // Deep midnight sky canvas background
    this.add.rectangle(WORLD_WIDTH / 2, WORLD_HEIGHT / 2, WORLD_WIDTH, WORLD_HEIGHT, 0x080c19).setDepth(0);

    // Café interior floor (32x32 rich staggered planks across cols 1..42, rows 4..20)
    for (let r = 4; r <= 18; r += 2) {
      for (let c = 1; c <= 41; c += 2) {
        this.add.image(c * TILE_SIZE + 16, r * TILE_SIZE + 16, 'tile_wood').setDepth(1);
      }
    }

    // Subtle interior wallpaper overlay tint
    this.wallpaperTint = this.add
      .rectangle(22 * TILE_SIZE, 2 * TILE_SIZE, 44 * TILE_SIZE, 4 * TILE_SIZE, 0x000000, 0)
      .setDepth(2.5);

    // North brick wall (rows 0..3, cols 0..57)
    for (let r = 0; r <= 3; r++) {
      for (let c = 0; c < MAP_COLS; c++) {
        this.add.image(c * TILE_SIZE + 8, r * TILE_SIZE + 8, 'tile_wall').setDepth(2);
      }
    }
    // Side walls: West wall (col 0), East Library Archway (col 43 with door rows 9..13 open!), and East outer wall (col 57)
    for (let r = 4; r <= 20; r++) {
      this.add.image(8, r * TILE_SIZE + 8, 'tile_wall').setDepth(2);
      this.add.image(57 * TILE_SIZE + 8, r * TILE_SIZE + 8, 'tile_wall').setDepth(2);
      if (r < 9 || r > 13) {
        this.add.image(43 * TILE_SIZE + 8, r * TILE_SIZE + 8, 'tile_wall').setDepth(2);
      } else {
        this.add.rectangle(43 * TILE_SIZE + 8, r * TILE_SIZE + 8, TILE_SIZE, TILE_SIZE, 0x5c3a28).setDepth(2);
      }
    }

    // Separating wall between interior & south wings with French Door (cols 18..25) and Movie Room Arch (cols 37..40)
    for (let c = 1; c <= 56; c++) {
      if ((c >= 18 && c <= 25) || (c >= 37 && c <= 40)) {
        this.add.rectangle(c * TILE_SIZE + 8, 20 * TILE_SIZE + 8, TILE_SIZE, TILE_SIZE, 0x5c3a28).setDepth(2);
      } else {
        this.add.image(c * TILE_SIZE + 8, 20 * TILE_SIZE + 8, 'tile_wall').setDepth(4);
      }
    }

    // Outdoor Terrace cedar deck (cols 15..35, rows 21..26)
    for (let r = 21; r <= 26; r++) {
      for (let c = 15; c <= 35; c++) {
        this.add.image(c * TILE_SIZE + 8, r * TILE_SIZE + 8, 'tile_terrace').setDepth(1);
      }
    }
    // Clean timber framing trim on left/right of Terrace deck (keeping garden archway open rows 22..24)
    this.add.rectangle(15 * TILE_SIZE + 1, 21.3 * TILE_SIZE, 3, 12, 0x5c3a28).setDepth(4);
    this.add.rectangle(15 * TILE_SIZE + 1, 25.6 * TILE_SIZE, 3, 28, 0x5c3a28).setDepth(4);
    this.colliders.push({ x: 14.5 * TILE_SIZE, y: 24.8 * TILE_SIZE, w: 0.7 * TILE_SIZE, h: 2.2 * TILE_SIZE });

    // Cozy Vintage Woven Rugs
    const drawRug = (x: number, y: number, w: number, h: number, baseCol: number, borderCol: number) => {
      this.add.rectangle(x, y, w, h, baseCol).setDepth(2);
      this.add.rectangle(x, y, w - 6, h - 6, 0x000000, 0).setStrokeStyle(1.5, borderCol).setDepth(2);
      this.add.rectangle(x, y, w - 14, h - 14, 0x000000, 0).setStrokeStyle(1, 0x2b3b5e).setDepth(2);
    };
    drawRug(6.5 * TILE_SIZE, 9 * TILE_SIZE, 124, 88, 0x5e2c26, 0xd9a452); // Window nook rug
    drawRug(15.5 * TILE_SIZE, 13.5 * TILE_SIZE, 108, 72, 0x452831, 0xc88c4b); // Main A rug
    drawRug(26.5 * TILE_SIZE, 14.5 * TILE_SIZE, 108, 72, 0x29374f, 0xd9b99b); // Main B rug
    drawRug(35.5 * TILE_SIZE, 14.5 * TILE_SIZE, 92, 86, 0x6b322b, 0xf2a65a); // Hearth rug

    // Outer world bounds colliders
    this.colliders.push({ x: 0, y: 0, w: WORLD_WIDTH, h: 4.1 * TILE_SIZE }); // North wall
    this.colliders.push({ x: 0, y: 0, w: TILE_SIZE, h: WORLD_HEIGHT }); // West perimeter
    this.colliders.push({ x: (MAP_COLS - 1) * TILE_SIZE, y: 0, w: TILE_SIZE, h: WORLD_HEIGHT }); // East perimeter
    this.colliders.push({ x: 0, y: 34.5 * TILE_SIZE, w: WORLD_WIDTH, h: 2 * TILE_SIZE }); // South perimeter
    // East divider walls around Secret Library doorway (rows 9..13 open)
    this.colliders.push({ x: 43 * TILE_SIZE, y: 4 * TILE_SIZE, w: TILE_SIZE, h: 5 * TILE_SIZE });
    this.colliders.push({ x: 43 * TILE_SIZE, y: 14 * TILE_SIZE, w: TILE_SIZE, h: 6 * TILE_SIZE });
    // South wall dividing main cafe & outdoor/movie wings (open cols 18..25 and 37..40)
    this.colliders.push({ x: 0, y: 20 * TILE_SIZE, w: 18 * TILE_SIZE, h: TILE_SIZE });
    this.colliders.push({ x: 26 * TILE_SIZE, y: 20 * TILE_SIZE, w: 11 * TILE_SIZE, h: TILE_SIZE });
    this.colliders.push({ x: 41 * TILE_SIZE, y: 20 * TILE_SIZE, w: 17 * TILE_SIZE, h: TILE_SIZE });
    // Terrace south rail collider ONLY along Terrace width (cols 15..35)
    this.colliders.push({ x: 15 * TILE_SIZE, y: 26.5 * TILE_SIZE, w: 20.5 * TILE_SIZE, h: 2.5 * TILE_SIZE });
  }

  private buildWorldExtensions(): void {
    // 1. East Wing: Secret Library (cols 44..56, rows 4..19)
    for (let r = 4; r <= 18; r += 2) {
      for (let c = 44; c <= 55; c += 2) {
        this.add.image(c * TILE_SIZE + 16, r * TILE_SIZE + 16, 'tile_wood').setDepth(1).setTint(0xd7bfa4);
      }
    }
    this.add.rectangle(50 * TILE_SIZE, 11.5 * TILE_SIZE, 130, 96, 0x3b212a).setDepth(2).setStrokeStyle(1.5, 0xd9a452);
    [46, 48.5, 51, 53.5].forEach((bx) => {
      this.add.image(bx * TILE_SIZE, 4.9 * TILE_SIZE, 'prop_bookshelf').setDepth(5);
    });
    this.colliders.push({ x: 44.5 * TILE_SIZE, y: 4.0 * TILE_SIZE, w: 11 * TILE_SIZE, h: 24 });
    const libLockCollider: CollisionRect = { x: 43 * TILE_SIZE, y: 9 * TILE_SIZE, w: TILE_SIZE, h: 5 * TILE_SIZE };
    this.colliders.push(libLockCollider);
    const libBadge = this.add
      .text(43.5 * TILE_SIZE, 11.5 * TILE_SIZE, '🔒 Library', { fontSize: '9px', backgroundColor: '#1a100c', color: '#ffd875' })
      .setScale(0.55)
      .setOrigin(0.5)
      .setDepth(25);
    this.wingLocks.set('secret_library', { badge: libBadge, collider: libLockCollider });

    // 2. South-West Wing: Secret Moonlight Garden (cols 0.5..14.8, rows 21..35)
    this.add.rectangle(7.6 * TILE_SIZE, 28 * TILE_SIZE, 14.4 * TILE_SIZE, 14 * TILE_SIZE, 0x152c1f).setDepth(1);
    // Subtle checkerboard moss pattern for hand-crafted stardew lawn feel
    for (let r = 21; r <= 34; r += 2) {
      for (let c = 1; c <= 13; c += 2) {
        this.add.rectangle(c * TILE_SIZE + 8, r * TILE_SIZE + 8, TILE_SIZE, TILE_SIZE, 0x193425, 0.55).setDepth(1.2);
      }
    }
    // Lush hedge wall bordering west, south & south-east edge of Garden (aligned cleanly to Terrace border!)
    this.add.rectangle(0.6 * TILE_SIZE, 28 * TILE_SIZE, TILE_SIZE, 14.5 * TILE_SIZE, 0x0f2117).setDepth(3);
    this.add.rectangle(7.6 * TILE_SIZE, 35 * TILE_SIZE, 14.4 * TILE_SIZE, TILE_SIZE, 0x0f2117).setDepth(3);
    this.add.rectangle(14.7 * TILE_SIZE, 30 * TILE_SIZE, 6, 10.5 * TILE_SIZE, 0x264430).setDepth(3);
    this.colliders.push({ x: 14.4 * TILE_SIZE, y: 25.0 * TILE_SIZE, w: TILE_SIZE, h: 10.5 * TILE_SIZE });

    // Cedar pergola mat under garden bench/table
    this.add.rectangle(7.5 * TILE_SIZE, 27.5 * TILE_SIZE, 7.2 * TILE_SIZE, 3.2 * TILE_SIZE, 0x3b261b).setDepth(1.5).setStrokeStyle(1, 0x754a36);

    // Stepping stones from terrace archway across garden down to pond
    for (let sx = 10; sx <= 15; sx++) {
      this.add.circle(sx * TILE_SIZE, 23 * TILE_SIZE, 4, 0x737d75).setDepth(2);
    }
    for (let sy = 24; sy <= 29; sy++) {
      if (sy !== 27) this.add.circle(7.5 * TILE_SIZE, sy * TILE_SIZE, 4, 0x737d75).setDepth(2);
    }
    this.add.image(4.2 * TILE_SIZE, 22.8 * TILE_SIZE, 'tex_flower_bed').setDepth(4);
    this.add.image(11.0 * TILE_SIZE, 22.8 * TILE_SIZE, 'tex_flower_bed').setDepth(4);
    this.add.image(3.2 * TILE_SIZE, 28.5 * TILE_SIZE, 'tex_flower_bed').setDepth(4);
    this.add.image(12.2 * TILE_SIZE, 28.5 * TILE_SIZE, 'tex_flower_bed').setDepth(4);
    this.add.image(13.8 * TILE_SIZE, 21.8 * TILE_SIZE, 'prop_lantern').setDepth(7);
    this.add.image(13.8 * TILE_SIZE, 24.4 * TILE_SIZE, 'prop_lantern').setDepth(7);

    const pond = this.add
      .image(7.5 * TILE_SIZE, 32.0 * TILE_SIZE, 'tex_garden_pond')
      .setDepth(3)
      .setInteractive({ useHandCursor: true });
    pond.on('pointerdown', () => this.callbacks.onInteract('garden_pond'));
    this.add.image(7.5 * TILE_SIZE, 32.0 * TILE_SIZE, 'fx_warm_glow').setScale(1.8).setAlpha(0.28).setDepth(2);
    this.colliders.push({ x: 5.2 * TILE_SIZE, y: 30.5 * TILE_SIZE, w: 4.6 * TILE_SIZE, h: 2.8 * TILE_SIZE });

    const gardenLockCollider: CollisionRect = { x: 14 * TILE_SIZE, y: 20.5 * TILE_SIZE, w: TILE_SIZE, h: 6 * TILE_SIZE };
    this.colliders.push(gardenLockCollider);
    const gardenBadge = this.add
      .text(13.8 * TILE_SIZE, 23 * TILE_SIZE, '🔒 Garden', { fontSize: '9px', backgroundColor: '#1a100c', color: '#ffd875' })
      .setScale(0.55)
      .setOrigin(0.5)
      .setDepth(25);
    this.wingLocks.set('secret_garden', { badge: gardenBadge, collider: gardenLockCollider });

    // 3. South-East Wing: Private Movie Room (cols 36..57, rows 21..35)
    this.add.rectangle(46.5 * TILE_SIZE, 28 * TILE_SIZE, 21.5 * TILE_SIZE, 14.5 * TILE_SIZE, 0x241117).setDepth(1);
    this.add
      .rectangle(46 * TILE_SIZE, 28 * TILE_SIZE, 15 * TILE_SIZE, 10.5 * TILE_SIZE, 0x451a25)
      .setDepth(2)
      .setStrokeStyle(1.5, 0xc88c4b);
    // Clean brick divider wall between Terrace & Movie Room + East/South outer Cinema walls
    for (let r = 21; r <= 35; r++) {
      this.add.image(35.5 * TILE_SIZE + 8, r * TILE_SIZE + 8, 'tile_wall').setDepth(4);
      this.add.image(57 * TILE_SIZE + 8, r * TILE_SIZE + 8, 'tile_wall').setDepth(4);
    }
    for (let c = 36; c <= 57; c++) {
      this.add.image(c * TILE_SIZE + 8, 35 * TILE_SIZE + 8, 'tile_wall').setDepth(4);
    }
    const cinema = this.add
      .image(46 * TILE_SIZE, 23.0 * TILE_SIZE, 'tex_cinema_screen')
      .setDepth(6)
      .setInteractive({ useHandCursor: true });
    cinema.on('pointerdown', () => this.callbacks.onInteract('movie_screen'));
    this.add.image(46 * TILE_SIZE, 24.5 * TILE_SIZE, 'fx_warm_glow').setScale(2.8).setAlpha(0.42).setDepth(20);
    // Cozy warm wall sconce lamps flanking cinema room
    this.add.image(39.0 * TILE_SIZE, 22.8 * TILE_SIZE, 'prop_lantern').setDepth(7);
    this.add.image(53.0 * TILE_SIZE, 22.8 * TILE_SIZE, 'prop_lantern').setDepth(7);
    this.colliders.push({ x: 43 * TILE_SIZE, y: 21.8 * TILE_SIZE, w: 6 * TILE_SIZE, h: 26 });
    // Divider collider between Terrace & Movie room
    this.colliders.push({ x: 35.5 * TILE_SIZE, y: 20.5 * TILE_SIZE, w: TILE_SIZE, h: 15 * TILE_SIZE });

    const movieLockCollider: CollisionRect = { x: 37 * TILE_SIZE, y: 20 * TILE_SIZE, w: 4 * TILE_SIZE, h: TILE_SIZE };
    this.colliders.push(movieLockCollider);
    const movieBadge = this.add
      .text(39 * TILE_SIZE, 20.6 * TILE_SIZE, '🔒 Movie Room', { fontSize: '9px', backgroundColor: '#1a100c', color: '#ffd875' })
      .setScale(0.55)
      .setOrigin(0.5)
      .setDepth(25);
    this.wingLocks.set('movie_room', { badge: movieBadge, collider: movieLockCollider });
  }

  private buildTerraceBackdrop(): void {
    // Confine all night sky, stars, skyline silhouettes, harbor water, and timber railing strictly to Terrace Bay (cols 15..35)!
    const tLeft = 15 * TILE_SIZE;
    const tWidth = 20.5 * TILE_SIZE; // 328px
    const tCenter = tLeft + tWidth / 2; // 404px

    this.add.rectangle(tCenter, 31.2 * TILE_SIZE, tWidth, 9.2 * TILE_SIZE, 0x091024).setDepth(0);
    this.add.rectangle(tCenter, 28.8 * TILE_SIZE, tWidth, 4.0 * TILE_SIZE, 0x132044, 0.78).setDepth(0);
    // Shimmering midnight harbor water strip below skyline (rows 32.5..35.5)
    this.add.rectangle(tCenter, 34.0 * TILE_SIZE, tWidth, 3.0 * TILE_SIZE, 0x0b1736).setDepth(0.5);
    for (let w = tLeft + 14; w < tLeft + tWidth - 14; w += 20) {
      const refCol = w % 40 === 0 ? 0xf2a65a : 0x7cb8e8;
      this.add.rectangle(w, 33.6 * TILE_SIZE + (w % 4), 8, 1, refCol, 0.35).setDepth(1);
    }

    // Crescent Moon with soft warm halo strictly over Terrace overlook
    this.add.circle(32.5 * TILE_SIZE, 28.5 * TILE_SIZE, 14, 0xf7e7c4, 0.14).setDepth(1);
    this.add.circle(32.5 * TILE_SIZE, 28.5 * TILE_SIZE, 7, 0xf7e7c4, 0.96).setDepth(1);
    this.add.circle(32.5 * TILE_SIZE + 3, 28.5 * TILE_SIZE - 2, 6, 0x091024).setDepth(1);

    // Twinkling stars strictly in Terrace Sky
    for (let i = 0; i < 34; i++) {
      const sx = tLeft + 10 + ((i * 53) % (tWidth - 20));
      const sy = 27.1 * TILE_SIZE + ((i * 23) % 44);
      const size = i % 5 === 0 ? 2 : 1;
      const color = i % 4 === 0 ? 0xffdfb0 : 0xd6e6ff;
      const dot = this.add.rectangle(sx, sy, size, size, color).setDepth(1);
      this.stars.push({ dot, phase: i * 0.7, speed: 1.5 + (i % 4) * 0.6 });
    }

    // Distant Animated City Skyline silhouettes confined inside Terrace overlook (cols 15.8..34.8)
    const buildings = [
      { x: 262, w: 22, h: 30 },
      { x: 288, w: 18, h: 42 },
      { x: 312, w: 26, h: 25 },
      { x: 344, w: 22, h: 46 },
      { x: 374, w: 28, h: 32 },
      { x: 408, w: 24, h: 40 },
      { x: 438, w: 26, h: 28 },
      { x: 472, w: 22, h: 45 },
      { x: 502, w: 28, h: 31 },
      { x: 534, w: 24, h: 36 },
    ];
    const baseLine = 32.8 * TILE_SIZE;
    buildings.forEach((b, bIdx) => {
      this.add.rectangle(b.x, baseLine - b.h / 2, b.w, b.h, 0x0e1733).setDepth(1);
      for (let wy = 4; wy < b.h - 4; wy += 6) {
        for (let wx = -b.w / 2 + 5; wx < b.w / 2 - 4; wx += 6) {
          if ((wx + wy + bIdx) % 3 !== 0) {
            const color = (wx + bIdx) % 2 === 0 ? 0xf2a65a : 0x7cb8e8;
            const rect = this.add.rectangle(b.x + wx, baseLine - b.h + wy, 2, 2, color, 0.78).setDepth(1);
            this.cityLights.push({ rect, baseAlpha: 0.45 + ((bIdx + wy) % 4) * 0.14, phase: bIdx * 1.1 + wy });
          }
        }
      }
    });

    // Timber terrace balustrade railing + brass post lanterns ONLY along Terrace Bay (cols 15.2..35.3)
    this.add.rectangle(tCenter, 26.5 * TILE_SIZE, tWidth, 3, 0x6b422f).setDepth(8);
    for (let cx = 15.5 * TILE_SIZE; cx <= 35.0 * TILE_SIZE; cx += 16) {
      this.add.rectangle(cx, 26.75 * TILE_SIZE, 3, 7, 0x492c1e).setDepth(8);
    }
    [16.0 * TILE_SIZE, 21.5 * TILE_SIZE, 29.5 * TILE_SIZE, 34.4 * TILE_SIZE].forEach((lx) => {
      this.add.image(lx, 26.1 * TILE_SIZE, 'prop_lantern').setDepth(9);
      this.add.image(lx, 26.1 * TILE_SIZE, 'fx_warm_glow').setScale(1.15).setAlpha(0.65).setDepth(21);
    });

    // Warm string lights along Terrace ceiling/awning (cols 15.8..34.8)
    for (let sx = 15.8 * TILE_SIZE; sx <= 34.8 * TILE_SIZE; sx += 22) {
      const sy = 20.6 * TILE_SIZE + Math.sin(sx * 0.08) * 2;
      this.add.rectangle(sx, sy, 2, 2, 0xffd875, 0.92).setDepth(22);
    }

    // Drifting golden fireflies across Terrace & Secret Garden
    for (let f = 0; f < 14; f++) {
      const bx = (f < 6 ? 3 : 16) * TILE_SIZE + ((f * 53) % (18 * TILE_SIZE));
      const by = 21.8 * TILE_SIZE + ((f * 19) % (8 * TILE_SIZE));
      const dot = this.add.rectangle(bx, by, 2, 2, 0xffdc80, 0.85).setDepth(22);
      this.fireflies.push({ dot, baseX: bx, baseY: by, phase: f * 0.9 });
    }
  }

  private buildArchitectureAndDecor(): void {
    // Three Large Paned Rainy Windows along North Wall
    const windowXs = [6.5 * TILE_SIZE, 16.5 * TILE_SIZE, 36.5 * TILE_SIZE];
    windowXs.forEach((wx) => {
      const win = this.add.sprite(wx, 2.2 * TILE_SIZE, 'prop_window').setDepth(3);
      win.play('anim_window');

      const cLeft = this.add.sprite(wx - 22, 2.3 * TILE_SIZE, 'prop_curtain').setDepth(4);
      const cRight = this.add.sprite(wx + 22, 2.3 * TILE_SIZE, 'prop_curtain').setFlipX(true).setDepth(4);
      cLeft.play('anim_curtain');
      cRight.play('anim_curtain');

      // Subtle rainy blue glow spilling from window onto floor
      this.add.rectangle(wx, 5.2 * TILE_SIZE, 44, 24, 0x5c89c4, 0.08).setDepth(2);
    });

    // Chalkboard Menu behind Coffee Counter (high-resolution text for crisp readability)
    const menuBg = this.add.rectangle(26.5 * TILE_SIZE, 2.2 * TILE_SIZE, 58, 28, 0x19241e).setStrokeStyle(2, 0x754a36).setDepth(3);
    menuBg.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.callbacks.onInteract('counter'));
    this.add
      .text(26.5 * TILE_SIZE, 1.75 * TILE_SIZE, 'MIDNIGHT MENU', {
        fontFamily: 'Nunito, sans-serif',
        fontStyle: 'bold',
        fontSize: '14px',
        color: '#f2a65a',
        resolution: 3,
      })
      .setScale(0.36)
      .setOrigin(0.5)
      .setDepth(4);
    this.add
      .text(26.5 * TILE_SIZE, 2.6 * TILE_SIZE, 'COFFEE • TEA • PASTRY', {
        fontFamily: 'Nunito, sans-serif',
        fontStyle: 'bold',
        fontSize: '11px',
        color: '#ebd7c3',
        resolution: 3,
      })
      .setScale(0.35)
      .setOrigin(0.5)
      .setDepth(4);

    // Memories Gallery Corkboard on North Wall
    const memBoard = this.add
      .image(32.5 * TILE_SIZE, 2.4 * TILE_SIZE, 'prop_memories_board')
      .setDepth(4)
      .setInteractive({ useHandCursor: true });
    memBoard.on('pointerdown', () => this.callbacks.onInteract('memories'));

    // Wish Board Corkboard (East of Memories)
    const wishBoard = this.add
      .image(37.5 * TILE_SIZE, 2.4 * TILE_SIZE, 'tex_corkboard')
      .setDepth(4)
      .setInteractive({ useHandCursor: true });
    wishBoard.on('pointerdown', () => this.callbacks.onInteract('wishboard'));

    // Sangli-Pune Wall Map & Framed Clock & Painting
    const wallMap = this.add
      .image(19.5 * TILE_SIZE, 2.4 * TILE_SIZE, 'tex_wall_map')
      .setDepth(4)
      .setInteractive({ useHandCursor: true });
    wallMap.on('pointerdown', () => this.callbacks.onInteract('map'));

    this.add.image(10.8 * TILE_SIZE, 2.3 * TILE_SIZE, 'tex_painting').setDepth(4);
    this.add.image(35.0 * TILE_SIZE, 2.3 * TILE_SIZE, 'tex_clock').setDepth(4);

    // Interactive Cafe Mailbox near doorway
    const mailbox = this.add
      .image(16.5 * TILE_SIZE, 18.8 * TILE_SIZE, 'tex_mailbox')
      .setDepth(7)
      .setInteractive({ useHandCursor: true });
    mailbox.on('pointerdown', () => this.callbacks.onInteract('mailbox'));

    // Vinyl / Jukebox Corner
    const jukebox = this.add
      .image(12.5 * TILE_SIZE, 4.9 * TILE_SIZE, 'prop_jukebox')
      .setDepth(6)
      .setInteractive({ useHandCursor: true });
    jukebox.on('pointerdown', () => this.callbacks.onInteract('jukebox'));
    this.colliders.push({ x: 11.7 * TILE_SIZE, y: 4.2 * TILE_SIZE, w: 22, h: 20 });

    // Bookshelves on East Wall
    this.add.image(39.5 * TILE_SIZE, 4.9 * TILE_SIZE, 'prop_bookshelf').setDepth(5);
    this.add.image(41.7 * TILE_SIZE, 4.9 * TILE_SIZE, 'prop_bookshelf').setDepth(5);
    this.colliders.push({ x: 38.4 * TILE_SIZE, y: 4.0 * TILE_SIZE, w: 66, h: 28 });

    // Animated Fireplace on East Wall
    const fireplace = this.add.sprite(40.7 * TILE_SIZE, 14.0 * TILE_SIZE, 'prop_fireplace').setDepth(6);
    fireplace.play('anim_fireplace');
    this.colliders.push({ x: 39.2 * TILE_SIZE, y: 12.2 * TILE_SIZE, w: 46, h: 48 });

    // Warm Hanging Pendant Edison Lamps over main seating & counter
    [
      [15.5, 11.4],
      [26.5, 12.2],
      [23.5, 4.8],
      [29.5, 4.8],
    ].forEach(([lx, ly]) => {
      this.add.image(lx * TILE_SIZE, ly * TILE_SIZE, 'prop_pendant_lamp').setDepth(22);
    });

    // Warm Ambient Lamp Glows (animated subtle flicker)
    const glowSpots = [
      { x: 6.5 * TILE_SIZE, y: 9.0 * TILE_SIZE, scale: 1.8 },
      { x: 15.5 * TILE_SIZE, y: 13.5 * TILE_SIZE, scale: 1.9 },
      { x: 26.5 * TILE_SIZE, y: 14.5 * TILE_SIZE, scale: 1.9 },
      { x: 26.5 * TILE_SIZE, y: 7.4 * TILE_SIZE, scale: 2.3 },
      { x: 39.5 * TILE_SIZE, y: 14.2 * TILE_SIZE, scale: 2.8 },
      { x: 21.5 * TILE_SIZE, y: 23.2 * TILE_SIZE, scale: 2.2 },
    ];
    glowSpots.forEach((spot, i) => {
      const img = this.add.image(spot.x, spot.y, 'fx_warm_glow').setScale(spot.scale).setAlpha(0.75).setDepth(21);
      this.warmGlows.push({ img, baseScale: spot.scale, phase: i * 1.4 });
    });

    // Potted Corner Plants (aligned symmetrically with Terrace bay & Secret Library)
    const basePlants = [
      [2.2, 5.0],
      [10.2, 5.0],
      [17.0, 19.2],
      [26.0, 19.2],
      [16.0, 21.5],
      [34.2, 21.5],
      [2.2, 22.0],
      [12.5, 32.5],
    ];
    basePlants.forEach(([pxTile, pyTile]) => {
      this.add.image(pxTile * TILE_SIZE, pyTile * TILE_SIZE, 'prop_plant').setDepth(7);
      this.colliders.push({ x: pxTile * TILE_SIZE - 6, y: pyTile * TILE_SIZE - 4, w: 12, h: 12 });
    });

    // Unlockable Extra Hanging/Floor Plants
    this.extraPlantsGroup = this.add.group();
    [
      [11.5, 18.8],
      [31.5, 18.8],
      [16.2, 25.0],
      [34.2, 25.0],
    ].forEach(([tx, ty]) => {
      const p = this.add.image(tx * TILE_SIZE, ty * TILE_SIZE, 'prop_plant').setDepth(7).setVisible(false);
      this.extraPlantsGroup?.add(p);
    });

    // Unlockable Fairy Lights draped along main café interior & terrace
    this.fairyLightsGroup = this.add.group();
    for (let i = 0; i < 24; i++) {
      const lx = 3 * TILE_SIZE + i * 26;
      const ly = 3.8 * TILE_SIZE + Math.sin(i * 0.9) * 3;
      const bulb = this.add.rectangle(lx, ly, 3, 3, i % 2 === 0 ? 0xffd08a : 0xf2a65a).setDepth(23).setVisible(false);
      this.fairyLightsGroup.add(bulb);

      if (i < 10) {
        const tx = 16.0 * TILE_SIZE + i * 32;
        const ty = 20.9 * TILE_SIZE + Math.sin(i * 0.8) * 3;
        const tBulb = this.add.rectangle(tx, ty, 3, 3, 0xffdc80).setDepth(23).setVisible(false);
        this.fairyLightsGroup.add(tBulb);
      }
    }

    // Unlockable Sleeping Ginger Cat (Miso) by fireplace
    this.catSprite = this.add.sprite(37.4 * TILE_SIZE, 15.6 * TILE_SIZE, 'prop_cat').setDepth(7).setVisible(false);
    this.catSprite.play('anim_cat');

    // Celebration Mode Decor (Strawberry Cake & Balloons)
    this.celebrationGroup = this.add.group();
    const cake = this.add.image(28.5 * TILE_SIZE, 6.2 * TILE_SIZE, 'tex_cake').setDepth(8).setVisible(false);
    const bal1 = this.add.image(20.5 * TILE_SIZE, 6.0 * TILE_SIZE, 'tex_balloons').setDepth(22).setVisible(false);
    const bal2 = this.add.image(16.0 * TILE_SIZE, 22.0 * TILE_SIZE, 'tex_balloons').setDepth(22).setVisible(false);
    this.celebrationGroup.add(cake);
    this.celebrationGroup.add(bal1);
    this.celebrationGroup.add(bal2);
  }

  private buildFurniture(): void {
    // Coffee Bar Counter (cols 21..32, rows 6.6..8.2)
    const counterX = 26.5 * TILE_SIZE;
    const counterY = 7.4 * TILE_SIZE;
    const counterBase = this.add.rectangle(counterX, counterY, 186, 28, 0x3d241b).setStrokeStyle(2, 0x8c5840).setDepth(6);
    this.add.rectangle(counterX, counterY - 9, 188, 10, 0x7c4c36).setDepth(6);
    counterBase.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.callbacks.onInteract('counter'));
    this.colliders.push({ x: counterX - 94, y: counterY - 16, w: 188, h: 30 });

    // Barista standing behind counter + delivery tray + speech bubble
    this.baristaSprite = this.add.sprite(26.5 * TILE_SIZE, 5.7 * TILE_SIZE, 'prop_barista').setDepth(12);
    this.baristaSprite.play('anim_barista');
    this.baristaTray = this.add.image(26.5 * TILE_SIZE, 5.7 * TILE_SIZE, 'drink_cappuccino').setDepth(13).setVisible(false);
    this.baristaBubbleBg = this.add.graphics().setDepth(24);
    this.baristaBubbleText = this.add
      .text(26.5 * TILE_SIZE, 5.7 * TILE_SIZE - 24, '', {
        fontFamily: 'Nunito, sans-serif',
        fontStyle: 'bold',
        fontSize: '14px',
        color: '#261712',
        resolution: 3,
        wordWrap: { width: 220 },
      })
      .setScale(0.42)
      .setOrigin(0.5)
      .setDepth(25)
      .setVisible(false);

    this.tableServedGroup = this.add.group();

    // Espresso machine & Pastry display case on counter
    const espresso = this.add.sprite(22.5 * TILE_SIZE, 6.4 * TILE_SIZE, 'prop_espresso').setDepth(7);
    espresso.play('anim_espresso');
    espresso.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.callbacks.onInteract('counter'));

    const pastry = this.add.image(30.2 * TILE_SIZE, 6.4 * TILE_SIZE, 'prop_pastry_case').setDepth(7);
    pastry.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.callbacks.onInteract('counter'));

    // Tables + Table Decor + Collision
    CAFE_TABLES.forEach((tbl) => {
      const tx = tbl.tileX * TILE_SIZE;
      const ty = tbl.tileY * TILE_SIZE;
      const img = this.add.image(tx, ty, 'prop_table').setDepth(6);
      if (tbl.zone === 'game_nook') {
        // Draw tiny checkerboard pattern on Game Table
        this.add.rectangle(tx, ty - 4, 14, 8, 0xebd7c3).setDepth(7);
        this.add.rectangle(tx - 3, ty - 6, 4, 3, 0x261712).setDepth(7);
        this.add.rectangle(tx + 3, ty - 2, 4, 3, 0x261712).setDepth(7);
        img.setInteractive({ useHandCursor: true }).on('pointerdown', () => this.callbacks.onInteract('games'));
      } else {
        const decor = this.add.image(tx, ty - 6, 'decor_table_brass_candle').setDepth(7);
        this.tableDecorSprites.push(decor);
      }
      this.colliders.push({ x: tx - 14, y: ty - 6, w: 28, h: 16 });
    });

    // Chairs (clickable to walk & sit!)
    CAFE_SEATS.forEach((seat) => {
      const sx = seat.tileX * TILE_SIZE;
      const sy = seat.tileY * TILE_SIZE;
      const chair = this.add.sprite(sx, sy, 'prop_chair', seat.chairFrame).setDepth(5);
      chair.setInteractive({ useHandCursor: true });
      chair.on('pointerover', () => chair.setTint(0xffdfba));
      chair.on('pointerout', () => chair.clearTint());
      chair.on('pointerdown', () => {
        this.walkTarget = { x: sx, y: sy, seat };
      });
      this.seatSprites.set(seat.id, chair);
    });
  }

  private buildRainOverlay(): void {
    // Rain streaks (gentle & thunderstorm modes)
    for (let i = 0; i < 48; i++) {
      const rx = (i * 23) % WORLD_WIDTH;
      const ry = (i * 37) % WORLD_HEIGHT;
      const isOutside = ry > 20 * TILE_SIZE || ry < 4 * TILE_SIZE;
      const line = this.add
        .rectangle(rx, ry, 1, 7, 0x9cc4f2, isOutside ? 0.28 : 0.08)
        .setRotation(0.18)
        .setDepth(25);
      this.raindrops.push({ line, speed: 120 + (i % 5) * 28, isOutside });
    }

    // Soft pixel snowflakes (snowfall mode)
    for (let i = 0; i < 32; i++) {
      const sx = (i * 41) % WORLD_WIDTH;
      const sy = (i * 29) % WORLD_HEIGHT;
      const isOutside = sy > 20 * TILE_SIZE || sy < 4 * TILE_SIZE;
      const img = this.add
        .image(sx, sy, 'fx_snowflake')
        .setScale(i % 3 === 0 ? 0.85 : 0.6)
        .setAlpha(isOutside ? 0.72 : 0.16)
        .setDepth(25)
        .setVisible(false);
      this.snowflakes.push({ img, speedY: 18 + (i % 4) * 7, phase: i * 0.65, isOutside });
    }

    // Dreamy mist bands across terrace & windows (cozy_fog mode)
    for (let i = 0; i < 4; i++) {
      const fy = (i < 2 ? 2.5 + i * 2 : 22 + (i - 2) * 3.5) * TILE_SIZE;
      const rect = this.add
        .rectangle((i * 180) % WORLD_WIDTH, fy, 190, 26, 0x9cb4d9, 0.1)
        .setDepth(24)
        .setVisible(false);
      this.fogBands.push({ rect, speedX: 10 + i * 3 });
    }

    // Lightning flash overlay (thunderstorm mode)
    this.lightningOverlay = this.add
      .rectangle(WORLD_WIDTH / 2, WORLD_HEIGHT / 2, WORLD_WIDTH, WORLD_HEIGHT, 0xdcebff, 0)
      .setDepth(28);

    // Falling Autumn/Garden Leaves (wind weather mode)
    for (let i = 0; i < 22; i++) {
      const lx = (i * 43) % WORLD_WIDTH;
      const ly = (i * 31) % WORLD_HEIGHT;
      const img = this.add.image(lx, ly, 'tex_leaf').setDepth(25).setAlpha(0.75).setVisible(false);
      this.windLeaves.push({ img, vx: 28 + (i % 4) * 9, vy: 14 + (i % 3) * 6 });
    }

    // Dynamic Time-of-Day Ambient Lighting Tint
    this.timeOverlay = this.add
      .rectangle(WORLD_WIDTH / 2, WORLD_HEIGHT / 2, WORLD_WIDTH, WORLD_HEIGHT, 0x0b1024, 0.14)
      .setDepth(27);
  }

  private setupInput(): void {
    this.cleanupInputListeners();

    this.keyDownHandler = (e: KeyboardEvent) => {
      if (!this.inputEnabled || this.isTypingInDom()) return;
      const key = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(key)) {
        if (key.startsWith('arrow')) e.preventDefault();
        this.pressedKeys.add(key);
      } else if (key === 'e' && !e.repeat) {
        this.triggerContextualInteract();
      } else if (key === 'f' && !e.repeat) {
        this.callbacks.onConsumeKey();
      }
    };

    this.keyUpHandler = (e: KeyboardEvent) => {
      this.pressedKeys.delete(e.key.toLowerCase());
    };

    this.blurHandler = () => {
      this.pressedKeys.clear();
    };

    window.addEventListener('keydown', this.keyDownHandler);
    window.addEventListener('keyup', this.keyUpHandler);
    window.addEventListener('blur', this.blurHandler);

    // Click ground to walk (and blur any focused chat/UI input so WASD works immediately)
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
      if (document.activeElement instanceof HTMLElement) {
        const tag = document.activeElement.tagName.toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'button') {
          document.activeElement.blur();
        }
      }
      if (!this.inputEnabled || currentlyOver.length > 0) return;
      const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const tx = Phaser.Math.Clamp(worldPt.x, 1.5 * TILE_SIZE, WORLD_WIDTH - 1.5 * TILE_SIZE);
      const ty = Phaser.Math.Clamp(worldPt.y, 4.5 * TILE_SIZE, 34 * TILE_SIZE);
      this.walkTarget = { x: tx, y: ty, stuckMs: 0 };
      this.showWalkMarker(tx, ty);
    });
  }

  private cleanupInputListeners(): void {
    this.sceneReady = false;
    if (this.keyDownHandler) window.removeEventListener('keydown', this.keyDownHandler);
    if (this.keyUpHandler) window.removeEventListener('keyup', this.keyUpHandler);
    if (this.blurHandler) window.removeEventListener('blur', this.blurHandler);
    this.pressedKeys.clear();
  }

  private showWalkMarker(x: number, y: number): void {
    if (!this.walkMarker) return;
    this.walkMarker.setPosition(x, y).setScale(1).setAlpha(0.9).setVisible(true);
    this.tweens.killTweensOf(this.walkMarker);
    this.tweens.add({
      targets: this.walkMarker,
      scale: 1.8,
      alpha: 0,
      duration: 450,
      onComplete: () => this.walkMarker?.setVisible(false),
    });
  }

  setInputEnabled(enabled: boolean): void {
    this.inputEnabled = enabled;
    if (this.sceneReady && this.input) {
      this.input.enabled = enabled;
    }
    if (!enabled) {
      this.pressedKeys.clear();
      this.joystickVec.set(0, 0);
    }
  }

  private isTypingInDom(): boolean {
    const active = document.activeElement;
    if (!active) return false;
    const tag = active.tagName.toLowerCase();
    return tag === 'input' || tag === 'textarea' || (active as HTMLElement).isContentEditable;
  }

  setJoystickVector(vx: number, vy: number): void {
    this.joystickVec.set(vx, vy);
    if (Math.abs(vx) > 0.1 || Math.abs(vy) > 0.1) {
      this.walkTarget = null;
    }
  }

  triggerContextualInteract(): void {
    if (!this.activeNearby) return;
    if (this.activeNearby.kind === 'seat' && this.activeNearby.seatId) {
      const seat = CAFE_SEATS.find((s) => s.id === this.activeNearby?.seatId);
      if (seat) this.sitLocalAt(seat);
    } else if (this.activeNearby.kind !== 'seat') {
      this.callbacks.onInteract(this.activeNearby.kind);
    }
  }

  standUpLocal(): void {
    if (!this.localVisual || !this.localVisual.sittingSeatId) return;
    this.localVisual.sittingSeatId = null;
    this.localPos.y += 10;
    this.broadcastLocalState(false);
  }

  private sitLocalAt(seat: SeatDef): void {
    if (!this.localVisual) return;
    this.walkTarget = null;
    this.localPos.set(seat.tileX * TILE_SIZE, seat.tileY * TILE_SIZE);
    this.localVisual.sittingSeatId = seat.id;
    this.localVisual.direction = seat.facing;
    this.broadcastLocalState(false);
  }

  // --------------------------------------------------------------------------
  // Public Sync Hooks called from React
  // --------------------------------------------------------------------------

  syncLocalPlayer(userId: string, name: string, avatar: AvatarConfig): void {
    this.localUserId = userId;
    this.localName = name;
    this.pendingLocalAvatar = avatar;
    if (!this.sceneReady) return;

    if (!this.localVisual) {
      this.localVisual = this.createPlayerVisual(userId, name, avatar, this.localPos.x, this.localPos.y);
      this.cameras.main.startFollow(this.localVisual.sprite, true, 0.12, 0.12);
    } else {
      this.refreshPlayerVisual(this.localVisual, name, avatar);
    }
  }

  syncPartnerIdentity(userId: string | null, name: string, avatar: AvatarConfig | null): void {
    this.partnerUserId = userId;
    this.partnerName = name;
    this.pendingPartnerAvatar = avatar;
    if (!this.sceneReady) return;

    if (!userId || !avatar) {
      this.destroyVisual(this.remoteVisual);
      this.remoteVisual = null;
      return;
    }

    if (!this.remoteVisual || this.remoteVisual.userId !== userId) {
      this.destroyVisual(this.remoteVisual);
      this.remoteVisual = this.createPlayerVisual(userId, name, avatar, this.remoteCurrent.x, this.remoteCurrent.y);
      this.remoteVisual.sprite.setVisible(this.partnerIsOnline);
    } else {
      this.refreshPlayerVisual(this.remoteVisual, name, avatar);
    }
  }

  setPartnerOnline(online: boolean): void {
    this.partnerIsOnline = online;
    if (!this.remoteVisual) return;
    this.remoteVisual.sprite.setVisible(online);
    if (!online) {
      this.remoteVisual.bubbleKind = 'none';
      this.remoteVisual.bubbleBg.clear();
      this.remoteVisual.bubbleText.setVisible(false);
    }
  }

  applyRemoteState(state: PlayerRealtimeState): void {
    if (!this.remoteVisual || state.userId !== this.remoteVisual.userId) return;
    this.remoteVisual.sprite.setVisible(true);
    this.remoteTarget.set(state.x, state.y);
    this.remoteVisual.direction = state.direction;
    this.remoteVisual.sittingSeatId = state.sittingSeatId;
    this.remoteVisual.isTyping = state.isTyping;
    this.remoteIsMoving = state.isMoving;

    if (this.remoteVisual.heldDrink !== state.heldDrink) {
      this.remoteVisual.heldDrink = state.heldDrink;
      if (this.pendingPartnerAvatar) {
        this.refreshPlayerVisual(this.remoteVisual, this.partnerName, this.pendingPartnerAvatar);
      }
    }
  }

  setLocalTyping(isTyping: boolean): void {
    if (!this.localVisual) return;
    if (this.localVisual.isTyping !== isTyping) {
      this.localVisual.isTyping = isTyping;
      this.broadcastLocalState(false);
    }
  }

  setLocalHeldDrink(drink: DrinkType | null): void {
    if (!this.localVisual) return;
    this.localVisual.heldDrink = drink;
    if (this.pendingLocalAvatar) {
      this.refreshPlayerVisual(this.localVisual, this.localName, this.pendingLocalAvatar);
    }
    this.broadcastLocalState(false);
  }

  showSpeechBubble(userId: string, text: string): void {
    const visual =
      this.localVisual?.userId === userId
        ? this.localVisual
        : this.remoteVisual?.userId === userId
          ? this.remoteVisual
          : null;
    if (!visual) return;

    const clipped = text.length > 36 ? `${text.slice(0, 34)}…` : text;
    visual.bubbleKind = 'speech';
    visual.bubbleText.setColor('#261712').setText(clipped).setVisible(true);
    visual.bubbleTimer?.remove(false);
    visual.bubbleTimer = this.time.delayedCall(4500, () => {
      visual.bubbleKind = 'none';
      visual.bubbleText.setVisible(false);
      visual.bubbleBg.clear();
    });
  }

  showBaristaNotice(message: string, durationMs = 3600): void {
    if (!this.sceneReady || !this.baristaBubbleText || !this.baristaBubbleBg) return;
    this.baristaBubbleText.setText(message).setVisible(true);
    this.baristaBubbleTimer?.remove(false);
    this.baristaBubbleTimer = this.time.delayedCall(durationMs, () => {
      this.baristaBubbleText?.setVisible(false);
      this.baristaBubbleBg?.clear();
    });
  }

  deliverOrderToTable(order: DrinkOrder, tableId: string): void {
    if (!this.sceneReady) return;
    const alreadyQueued =
      this.baristaState.order?.id === order.id ||
      this.baristaQueue.some((q) => q.order.id === order.id);
    if (alreadyQueued) return;

    if (this.baristaState.mode === 'idle') {
      this.startBaristaDelivery(order, tableId);
    } else {
      this.baristaQueue.push({ order, tableId });
    }
  }

  private startBaristaDelivery(order: DrinkOrder, tableId: string): void {
    const tbl =
      CAFE_TABLES.find((t) => t.id === tableId) ??
      ({ id: 'table_bar', zone: 'coffee_counter', tileX: 26.5, tileY: 8.8 } as const);
    const destX = tbl.tileX * TILE_SIZE;
    const destY = tbl.id === 'table_bar' ? 8.8 * TILE_SIZE : Math.max(10.5 * TILE_SIZE, tbl.tileY * TILE_SIZE - 14);
    const viaRight = destX >= 26.5 * TILE_SIZE;
    const gateX = (viaRight ? 33.6 : 19.6) * TILE_SIZE;

    const waypoints =
      tbl.id === 'table_bar'
        ? [{ x: destX, y: 6.1 * TILE_SIZE }]
        : [
            { x: gateX, y: 5.7 * TILE_SIZE },
            { x: gateX, y: 10.6 * TILE_SIZE },
            { x: destX, y: 10.6 * TILE_SIZE },
            { x: destX, y: destY },
          ];

    const itemDef = DRINKS_CATALOG.find((d) => d.id === order.drinkType);
    this.showBaristaNotice(`Coming right over with ${itemDef?.name ?? 'your order'}!`, 3200);
    if (this.baristaTray) {
      this.baristaTray.setTexture(`drink_${order.drinkType}`).setVisible(true);
    }

    this.baristaState = {
      mode: 'delivering',
      waypoints,
      order,
      tableId,
    };
  }

  syncServedTableItems(orders: DrinkOrder[]): void {
    if (!this.sceneReady || !this.tableServedGroup) return;
    this.tableServedGroup.clear(true, true);
    this.tableHotSpots = [];

    // Show up to 2 most recent served items per table
    const byTable = new Map<string, DrinkOrder[]>();
    for (const o of orders) {
      if (o.status !== 'served' || !o.tableId) continue;
      const list = byTable.get(o.tableId) ?? [];
      if (list.length < 2) {
        list.push(o);
        byTable.set(o.tableId, list);
      }
    }

    byTable.forEach((items, tableId) => {
      const tbl = CAFE_TABLES.find((t) => t.id === tableId);
      const baseX = tbl ? tbl.tileX * TILE_SIZE : 26.5 * TILE_SIZE;
      const baseY = tbl ? tbl.tileY * TILE_SIZE - 4 : 7.0 * TILE_SIZE;
      items.forEach((ord, idx) => {
        const offsetX = items.length === 1 ? (idx === 0 ? 7 : -7) : idx === 0 ? -8 : 8;
        const x = baseX + offsetX;
        const y = baseY;
        const tex = this.textures.exists(`drink_${ord.drinkType}`) ? `drink_${ord.drinkType}` : 'drink_cappuccino';
        const img = this.add.image(x, y, tex).setDepth(9);
        this.tableServedGroup?.add(img);
        const def = DRINKS_CATALOG.find((d) => d.id === ord.drinkType);
        if (!def?.isIced) {
          this.tableHotSpots.push({ x, y: y - 5 });
        }
      });
    });
  }

  triggerDrinkPreparation(drink: DrinkOrder): void {
    if (!this.sceneReady) return;
    // Barista turns & bursts warm steam over espresso counter
    const cx = 24.5 * TILE_SIZE;
    const cy = 6.2 * TILE_SIZE;
    for (let i = 0; i < 10; i++) {
      this.time.delayedCall(i * 140, () => {
        const s = this.add.image(cx + Phaser.Math.Between(-8, 12), cy, 'fx_steam').setDepth(24);
        this.tweens.add({
          targets: s,
          y: cy - 22,
          alpha: 0,
          scale: 1.8,
          duration: 850,
          onComplete: () => s.destroy(),
        });
      });
    }
    // Floating drink preview rising from bar
    const cup = this.add.image(26.5 * TILE_SIZE, 6.8 * TILE_SIZE, `drink_${drink.drinkType}`).setScale(1.3).setDepth(24);
    this.tweens.add({
      targets: cup,
      y: 5.5 * TILE_SIZE,
      alpha: 0,
      duration: 1800,
      ease: 'Sine.easeOut',
      onComplete: () => cup.destroy(),
    });
  }

  triggerEmoteEffect(event: BroadcastEmoteEvent): void {
    if (!this.sceneReady) return;
    const targetVisual =
      this.localVisual?.userId === event.toUserId
        ? this.localVisual
        : this.remoteVisual?.userId === event.toUserId
          ? this.remoteVisual
          : this.localVisual;
    if (!targetVisual) return;

    const tx = targetVisual.sprite.x;
    const ty = targetVisual.sprite.y - 12;
    const texKey =
      event.action === 'coffee'
        ? 'drink_latte'
        : event.action === 'cry'
          ? 'fx_ice_drop'
          : event.action === 'hug' || event.action === 'wave' || event.action === 'high_five' || event.action === 'dance'
            ? 'fx_sparkle'
            : 'fx_heart';

    for (let i = 0; i < 8; i++) {
      const p = this.add
        .image(tx + Phaser.Math.Between(-12, 12), ty + Phaser.Math.Between(-4, 6), texKey)
        .setDepth(26)
        .setScale(0.9 + Math.random() * 0.5);
      this.tweens.add({
        targets: p,
        y: p.y - Phaser.Math.Between(18, 34),
        x: p.x + Phaser.Math.Between(-10, 10),
        alpha: 0,
        duration: 1200 + i * 90,
        ease: 'Quad.easeOut',
        onComplete: () => p.destroy(),
      });
    }

    if (event.action === 'dance' || event.action === 'high_five' || event.action === 'laugh') {
      this.tweens.add({
        targets: targetVisual.sprite,
        angle: { from: -6, to: 6 },
        duration: 130,
        yoyo: true,
        repeat: 3,
        onComplete: () => targetVisual.sprite.setAngle(0),
      });
    }

    const actionDef = SPECIAL_ACTIONS.find((a) => a.id === event.action);
    if (actionDef) {
      const badge = this.add
        .text(tx, ty - 14, `${actionDef.emoji}`, { fontSize: '12px' })
        .setOrigin(0.5)
        .setDepth(27);
      this.tweens.add({
        targets: badge,
        y: ty - 36,
        alpha: 0,
        duration: 1400,
        onComplete: () => badge.destroy(),
      });
    }
  }

  walkBesidePartner(): void {
    if (!this.sceneReady || !this.remoteVisual || !this.remoteVisual.sprite.visible) return;
    if (this.localVisual?.sittingSeatId) this.standUpLocal();
    const rx = this.remoteCurrent.x;
    const ry = this.remoteCurrent.y;
    const offsetX = this.localPos.x < rx ? -20 : 20;
    const tx = Phaser.Math.Clamp(rx + offsetX, 1.8 * TILE_SIZE, WORLD_WIDTH - 1.8 * TILE_SIZE);
    const ty = Phaser.Math.Clamp(ry, 4.8 * TILE_SIZE, 33.5 * TILE_SIZE);
    this.walkTarget = { x: tx, y: ty, stuckMs: 0 };
    this.showWalkMarker(tx, ty);
  }

  focusZone(zone: CafeZone): void {
    if (!this.sceneReady) return;
    const coords: Record<CafeZone, { x: number; y: number }> = {
      main_seating: { x: 18 * TILE_SIZE, y: 12 * TILE_SIZE },
      coffee_counter: { x: 26.5 * TILE_SIZE, y: 10.2 * TILE_SIZE },
      window_seating: { x: 6.5 * TILE_SIZE, y: 11 * TILE_SIZE },
      terrace: { x: 21.5 * TILE_SIZE, y: 22.5 * TILE_SIZE },
      fireplace: { x: 35.5 * TILE_SIZE, y: 14.5 * TILE_SIZE },
      memories_wall: { x: 32.5 * TILE_SIZE, y: 6.0 * TILE_SIZE },
      game_nook: { x: 6.5 * TILE_SIZE, y: 15.5 * TILE_SIZE },
      secret_library: { x: 47 * TILE_SIZE, y: 11.5 * TILE_SIZE },
      secret_garden: { x: 10 * TILE_SIZE, y: 26 * TILE_SIZE },
      movie_room: { x: 46 * TILE_SIZE, y: 26 * TILE_SIZE },
    };
    const pt = coords[zone];
    if (pt) {
      if (this.localVisual?.sittingSeatId) this.standUpLocal();
      this.walkTarget = { x: pt.x, y: pt.y, stuckMs: 0 };
      this.showWalkMarker(pt.x, pt.y);
    }
  }

  applyUnlockedRooms(rooms: string[]): void {
    this.pendingUnlockedRooms = rooms;
    this.unlockedRooms = new Set(['main_cafe', ...rooms]);
    if (!this.sceneReady) return;

    this.wingLocks.forEach((lockInfo, wingId) => {
      const unlocked = this.unlockedRooms.has(wingId);
      lockInfo.badge.setVisible(!unlocked);
      if (unlocked) {
        this.colliders = this.colliders.filter((c) => c !== lockInfo.collider);
      } else if (!this.colliders.includes(lockInfo.collider)) {
        this.colliders.push(lockInfo.collider);
      }
    });
  }

  syncVirtualPet(pet: VirtualPetState | null): void {
    this.pendingPet = pet;
    this.virtualPetData = pet;
    if (!this.sceneReady) return;

    if (!pet) {
      this.virtualPetSprite?.setVisible(false);
      return;
    }

    const breedMeta = PET_BREEDS.find((b) => b.id === pet.breed) ?? PET_BREEDS[0];
    const texKey = `pet_dynamic_${pet.breed}_${pet.accessory}`;
    ensurePetTexture(this, texKey, breedMeta.furColor, breedMeta.accentColor, pet.accessory);

    if (!this.virtualPetSprite) {
      this.virtualPetSprite = this.add
        .sprite(35.8 * TILE_SIZE, 16.5 * TILE_SIZE, texKey)
        .setDepth(8)
        .setInteractive({ useHandCursor: true });
      this.virtualPetSprite.on('pointerdown', () => this.callbacks.onInteract('pet'));
    } else {
      this.virtualPetSprite.setTexture(texKey).setVisible(true);
    }
  }

  triggerConsumeAnimation(userId: string, drinkType: DrinkType, isFinal: boolean): void {
    if (!this.sceneReady) return;
    const visual =
      this.localVisual?.userId === userId
        ? this.localVisual
        : this.remoteVisual?.userId === userId
          ? this.remoteVisual
          : null;
    if (!visual) return;

    const itemDef = DRINKS_CATALOG.find((d) => d.id === drinkType);
    const vx = visual.sprite.x;
    const vy = visual.sprite.y - 10;

    // 1. Character Sip / Bite Lift Motion
    this.tweens.killTweensOf(visual.sprite);
    this.tweens.add({
      targets: visual.sprite,
      scaleY: 1.09,
      scaleX: 0.94,
      duration: 140,
      yoyo: true,
      repeat: 1,
      ease: 'Sine.easeInOut',
    });

    // 2. Item-specific Floating Visual & Particles
    const itemSprite = this.add
      .image(vx + (visual.direction === 'left' ? -6 : 6), vy - 2, `drink_${drinkType}`)
      .setDepth(26)
      .setScale(1.1);
    this.tweens.add({
      targets: itemSprite,
      y: vy - 14,
      angle: itemDef?.isPastry ? -8 : 10,
      alpha: 0,
      duration: 750,
      ease: 'Sine.easeOut',
      onComplete: () => itemSprite.destroy(),
    });

    if (itemDef?.isPastry) {
      // Flaky golden pastry crumbs + happy heart
      for (let i = 0; i < 6; i++) {
        const c = this.add.image(vx + Phaser.Math.Between(-5, 5), vy, 'fx_crumb').setDepth(26);
        this.tweens.add({
          targets: c,
          x: c.x + Phaser.Math.Between(-12, 12),
          y: c.y + Phaser.Math.Between(3, 12),
          alpha: 0,
          duration: 600 + i * 50,
          onComplete: () => c.destroy(),
        });
      }
      const h = this.add.image(vx, vy - 10, 'fx_heart').setDepth(27);
      this.tweens.add({ targets: h, y: vy - 26, alpha: 0, duration: 900, onComplete: () => h.destroy() });
    } else if (itemDef?.isIced) {
      // Cool frost/berry droplets + sparkle
      for (let i = 0; i < 5; i++) {
        const d = this.add.image(vx + Phaser.Math.Between(-6, 6), vy - 2, 'fx_ice_drop').setDepth(26);
        this.tweens.add({
          targets: d,
          x: d.x + Phaser.Math.Between(-10, 10),
          y: d.y - Phaser.Math.Between(8, 18),
          alpha: 0,
          duration: 680 + i * 60,
          onComplete: () => d.destroy(),
        });
      }
    } else {
      // Hot drink: rising warm steam curls + heart
      for (let i = 0; i < 4; i++) {
        const st = this.add.image(vx + Phaser.Math.Between(-4, 4), vy - 4, 'fx_steam').setDepth(26);
        this.tweens.add({
          targets: st,
          y: st.y - Phaser.Math.Between(14, 22),
          alpha: 0,
          duration: 850 + i * 80,
          onComplete: () => st.destroy(),
        });
      }
      const h = this.add.image(vx, vy - 10, 'fx_heart').setDepth(27);
      this.tweens.add({ targets: h, y: vy - 26, alpha: 0, duration: 900, onComplete: () => h.destroy() });
    }

    // 3. Final Sip / Bite Celebration + Clear Held Item
    if (isFinal) {
      for (let i = 0; i < 8; i++) {
        const angle = (Math.PI * 2 * i) / 8;
        const sp = this.add.image(vx, vy - 4, i % 2 === 0 ? 'fx_sparkle' : 'fx_heart').setDepth(27);
        this.tweens.add({
          targets: sp,
          x: vx + Math.cos(angle) * 20,
          y: vy - 4 + Math.sin(angle) * 16 - 8,
          alpha: 0,
          duration: 950,
          ease: 'Quad.easeOut',
          onComplete: () => sp.destroy(),
        });
      }

      const finLabel = this.add
        .text(vx, vy - 18, 'Finished! ♡', {
          fontFamily: 'Nunito, sans-serif',
          fontStyle: 'bold',
          fontSize: '14px',
          color: '#ffd875',
          resolution: 3,
        })
        .setScale(0.45)
        .setOrigin(0.5)
        .setDepth(28);
      this.tweens.add({
        targets: finLabel,
        y: vy - 34,
        alpha: 0,
        duration: 1200,
        onComplete: () => finLabel.destroy(),
      });

      visual.heldDrink = null;
      const avatar = userId === this.localUserId ? this.pendingLocalAvatar : this.pendingPartnerAvatar;
      if (avatar) {
        this.refreshPlayerVisual(visual, visual.name, avatar);
      }
    }
  }

  applyCafeConfig(config: CafeConfig): void {
    this.pendingConfig = config;
    if (!this.sceneReady) return;

    const decorTexKey = `decor_${config.tableDecor}`;
    const validKey = this.textures.exists(decorTexKey) ? decorTexKey : 'decor_table_brass_candle';
    this.tableDecorSprites.forEach((img) => img.setTexture(validKey));

    this.catSprite?.setVisible(Boolean(config.fireplaceCat));
    this.fairyLightsGroup?.getChildren().forEach((child) => {
      (child as Phaser.GameObjects.Rectangle).setVisible(Boolean(config.fairyLights));
    });
    this.extraPlantsGroup?.getChildren().forEach((child) => {
      (child as Phaser.GameObjects.Image).setVisible(Boolean(config.extraPlants));
    });
    this.celebrationGroup?.getChildren().forEach((child) => {
      (child as Phaser.GameObjects.Image).setVisible(Boolean(config.celebrationPreview));
    });

    if (this.wallpaperTint) {
      if (config.wallpaper === 'wall_sage') this.wallpaperTint.setFillStyle(0x4d735e, 0.28);
      else if (config.wallpaper === 'wall_midnight') this.wallpaperTint.setFillStyle(0x162040, 0.35);
      else this.wallpaperTint.setFillStyle(0x000000, 0);
    }

    this.applyWeather(config.weather ?? 'gentle_rain');
    this.applyTimeOfDay(config.timeOfDay ?? 'midnight');
  }

  private applyTimeOfDay(tod: TimeOfDay): void {
    if (!this.timeOverlay) return;
    const palette: Record<TimeOfDay, { color: number; alpha: number }> = {
      sunrise: { color: 0xf49d72, alpha: 0.08 },
      morning: { color: 0xffe4b8, alpha: 0.04 },
      afternoon: { color: 0xffd599, alpha: 0.02 },
      sunset: { color: 0xd96a54, alpha: 0.13 },
      evening: { color: 0x262859, alpha: 0.16 },
      midnight: { color: 0x091026, alpha: 0.14 },
    };
    const cfg = palette[tod] ?? palette.midnight;
    this.timeOverlay.setFillStyle(cfg.color, cfg.alpha);
  }

  private applyWeather(weather: WeatherType): void {
    this.activeWeather = weather;
    const isRain = weather === 'gentle_rain' || weather === 'thunderstorm' || weather === 'cozy_fog';
    const isSnow = weather === 'snowfall';
    const isFog = weather === 'cozy_fog';
    const isWind = weather === 'wind';

    this.raindrops.forEach((r, idx) => {
      const active =
        weather === 'thunderstorm'
          ? true
          : weather === 'gentle_rain'
            ? idx < 36
            : weather === 'cozy_fog'
              ? idx < 16
              : false;
      r.line.setVisible(isRain && active);
      r.line.setRotation(weather === 'thunderstorm' ? 0.34 : 0.18);
      r.line.setAlpha(
        weather === 'thunderstorm'
          ? r.isOutside
            ? 0.45
            : 0.13
          : weather === 'cozy_fog'
            ? 0.14
            : r.isOutside
              ? 0.28
              : 0.08
      );
    });

    this.snowflakes.forEach((s) => s.img.setVisible(isSnow));
    this.fogBands.forEach((f) => f.rect.setVisible(isFog));
    this.windLeaves.forEach((l) => l.img.setVisible(isWind));
  }

  // --------------------------------------------------------------------------
  // Avatar Visual Helpers
  // --------------------------------------------------------------------------

  private createPlayerVisual(
    userId: string,
    name: string,
    avatar: AvatarConfig,
    x: number,
    y: number
  ): PlayerVisual {
    const hash = JSON.stringify(avatar);
    const textureKey = `avatar_${userId}`;
    this.rebuildAvatarSheet(textureKey, avatar, false);

    const sprite = this.add.sprite(x, y, textureKey, 0).setDepth(12);
    sprite.setOrigin(0.5, 0.78);

    const bubbleBg = this.add.graphics().setDepth(24);
    const bubbleText = this.add
      .text(x, y - 36, '', {
        fontFamily: 'Nunito, sans-serif',
        fontStyle: 'bold',
        fontSize: '15px',
        color: '#261712',
        resolution: 3,
        wordWrap: { width: 210 },
      })
      .setScale(0.45)
      .setOrigin(0.5)
      .setDepth(25)
      .setVisible(false);

    return {
      userId,
      name,
      sprite,
      bubbleBg,
      bubbleText,
      bubbleKind: 'none',
      avatarHash: hash,
      textureKey,
      direction: 'down',
      sittingSeatId: null,
      heldDrink: null,
      isTyping: false,
      lastSteamAt: 0,
    };
  }

  private refreshPlayerVisual(visual: PlayerVisual, name: string, avatar: AvatarConfig): void {
    visual.name = name;
    const nextHash = JSON.stringify(avatar) + String(visual.heldDrink ?? '');
    if (visual.avatarHash !== nextHash) {
      visual.avatarHash = nextHash;
      this.rebuildAvatarSheet(visual.textureKey, avatar, Boolean(visual.heldDrink));
      visual.sprite.setTexture(visual.textureKey, 0);
    }
  }

  private rebuildAvatarSheet(textureKey: string, avatar: AvatarConfig, holdingCup: boolean): void {
    const sheet = buildAvatarSpriteSheet(avatar, holdingCup);
    if (this.textures.exists(textureKey)) {
      this.textures.remove(textureKey);
    }
    const tex = this.textures.addCanvas(textureKey, sheet);
    if (!tex) return;
    let idx = 0;
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 4; c++) {
        tex.add(idx, 0, c * AVATAR_FRAME_W, r * AVATAR_FRAME_H, AVATAR_FRAME_W, AVATAR_FRAME_H);
        idx++;
      }
    }
  }

  private destroyVisual(visual: PlayerVisual | null): void {
    if (!visual) return;
    visual.sprite.destroy();
    visual.bubbleBg.destroy();
    visual.bubbleText.destroy();
  }

  // --------------------------------------------------------------------------
  // Main 60 FPS Game Loop
  // --------------------------------------------------------------------------

  update(time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);

    // 1. Ambient animations (stars, city windows, rain, fireflies, candle flicker)
    this.updateAmbientEffects(time, dt);

    // 2. Local Player Movement & Input
    const moved = this.updateLocalMovement(dt);

    // 3. Remote Player Smooth Lerp
    if (this.remoteVisual && this.remoteVisual.sprite.visible) {
      this.remoteCurrent.lerp(this.remoteTarget, 0.22);
      this.remoteVisual.sprite.setPosition(this.remoteCurrent.x, this.remoteCurrent.y);
      this.updateVisualFrameAndOverlays(this.remoteVisual, this.remoteIsMoving, time);
    }

    if (this.localVisual) {
      this.localVisual.sprite.setPosition(this.localPos.x, this.localPos.y);
      this.updateVisualFrameAndOverlays(this.localVisual, moved, time);
    }

    // 4. Barista Table Delivery Movement & Tabletop Steam
    this.updateBarista(time, dt);
    this.updateTableSteam(time);

    // 5. Contextual Nearby Prompt (Seat or Interactable)
    this.updateNearbyPrompt();

    // 6. Cozy Together Detection (Both at same table or Rainy Window)
    this.updateCozyTogetherState(time);

    // 7. Project Crisp DOM Nameplates at Camera Viewport Coordinates
    this.emitProjectedNameplates();

    // 8. Throttled Realtime Position Broadcast (~18Hz while moving, 1Hz heartbeat)
    if (this.localVisual && (moved && time - this.lastBroadcastAt > 55 || time - this.lastBroadcastAt > 950)) {
      this.broadcastLocalState(moved);
      this.lastBroadcastAt = time;
    }
  }

  private updateBarista(time: number, dt: number): void {
    if (!this.baristaSprite) return;

    if (this.baristaState.mode !== 'idle') {
      if (this.baristaState.pauseUntil && time < this.baristaState.pauseUntil) {
        // Pausing briefly at table after placing order
      } else if (this.baristaState.waypoints.length > 0) {
        const nextPt = this.baristaState.waypoints[0];
        const dx = nextPt.x - this.baristaSprite.x;
        const dy = nextPt.y - this.baristaSprite.y;
        const dist = Math.hypot(dx, dy);
        const step = 92 * dt;
        if (dist <= step + 1) {
          this.baristaSprite.setPosition(nextPt.x, nextPt.y);
          this.baristaState.waypoints.shift();
          if (this.baristaState.waypoints.length === 0) {
            if (this.baristaState.mode === 'delivering' && this.baristaState.order && this.baristaState.tableId) {
              const deliveredOrder = this.baristaState.order;
              const deliveredTable = this.baristaState.tableId;
              const itemDef = DRINKS_CATALOG.find((d) => d.id === deliveredOrder.drinkType);
              this.baristaTray?.setVisible(false);
              this.showBaristaNotice(`Enjoy your ${itemDef?.name ?? 'treat'}! ♡`, 2800);
              this.callbacks.onOrderDelivered(deliveredOrder.id, deliveredTable);

              const viaRight = this.baristaSprite.x >= 26.5 * TILE_SIZE;
              const gateX = (viaRight ? 33.6 : 19.6) * TILE_SIZE;
              const returnWaypoints =
                deliveredTable === 'table_bar'
                  ? [{ x: 26.5 * TILE_SIZE, y: 5.7 * TILE_SIZE }]
                  : [
                      { x: this.baristaSprite.x, y: 10.6 * TILE_SIZE },
                      { x: gateX, y: 10.6 * TILE_SIZE },
                      { x: gateX, y: 5.7 * TILE_SIZE },
                      { x: 26.5 * TILE_SIZE, y: 5.7 * TILE_SIZE },
                    ];
              this.baristaState = {
                mode: 'returning',
                waypoints: returnWaypoints,
                pauseUntil: time + 650,
              };
            } else {
              this.baristaState = { mode: 'idle', waypoints: [] };
              if (this.baristaQueue.length > 0) {
                const nextJob = this.baristaQueue.shift()!;
                this.startBaristaDelivery(nextJob.order, nextJob.tableId);
              }
            }
          }
        } else {
          this.baristaSprite.x += (dx / dist) * step;
          this.baristaSprite.y += (dy / dist) * step;
        }
      }
      this.baristaSprite.setDepth(this.baristaSprite.y < 7 * TILE_SIZE ? 5 : Math.round(this.baristaSprite.y / 10) + 9);
    }

    if (this.baristaTray && this.baristaTray.visible) {
      this.baristaTray.setPosition(this.baristaSprite.x + 6, this.baristaSprite.y + 3);
      this.baristaTray.setDepth(this.baristaSprite.depth + 1);
    }

    if (this.baristaBubbleText && this.baristaBubbleBg) {
      if (this.baristaBubbleText.visible) {
        this.baristaBubbleText.setPosition(this.baristaSprite.x, this.baristaSprite.y - 29);
        const b = this.baristaBubbleText.getBounds();
        this.baristaBubbleBg.clear();
        this.baristaBubbleBg.fillStyle(0xf5e8da, 0.96);
        this.baristaBubbleBg.lineStyle(1.5, 0xc86d3b, 1);
        this.baristaBubbleBg.fillRoundedRect(b.x - 4, b.y - 3, b.width + 8, b.height + 6, 4);
        this.baristaBubbleBg.strokeRoundedRect(b.x - 4, b.y - 3, b.width + 8, b.height + 6, 4);
      } else {
        this.baristaBubbleBg.clear();
      }
    }
  }

  private updateTableSteam(time: number): void {
    if (this.tableHotSpots.length === 0 || time - this.lastTableSteamAt < 850) return;
    this.lastTableSteamAt = time;
    this.tableHotSpots.forEach((spot) => {
      const s = this.add.image(spot.x, spot.y, 'fx_steam').setDepth(23).setScale(0.85);
      this.tweens.add({
        targets: s,
        y: spot.y - 12,
        alpha: 0,
        duration: 950,
        onComplete: () => s.destroy(),
      });
    });
  }

  private emitProjectedNameplates(): void {
    const cam = this.cameras.main;
    if (!cam) return;
    const project = (wx: number, wy: number) => ({
      x: (wx - cam.worldView.x) * cam.zoom,
      y: (wy - cam.worldView.y) * cam.zoom,
    });

    const plates: ProjectedNameplate[] = [];
    if (this.localVisual) {
      const p = project(this.localVisual.sprite.x, this.localVisual.sprite.y - 23);
      plates.push({
        id: 'self',
        name: this.localVisual.name,
        x: p.x,
        y: p.y,
        visible: true,
        variant: 'self',
      });
    }
    if (this.remoteVisual && this.remoteVisual.sprite.visible) {
      const p = project(this.remoteVisual.sprite.x, this.remoteVisual.sprite.y - 23);
      plates.push({
        id: 'partner',
        name: this.remoteVisual.name,
        x: p.x,
        y: p.y,
        visible: true,
        variant: 'partner',
      });
    }
    if (this.baristaSprite) {
      const p = project(this.baristaSprite.x, this.baristaSprite.y - 17);
      plates.push({
        id: 'barista',
        name: 'Barista',
        x: p.x,
        y: p.y,
        visible: true,
        variant: 'barista',
      });
    }
    if (this.virtualPetSprite && this.virtualPetSprite.visible && this.virtualPetData) {
      const p = project(this.virtualPetSprite.x, this.virtualPetSprite.y - 14);
      plates.push({
        id: 'pet',
        name: `🐾 ${this.virtualPetData.name}`,
        x: p.x,
        y: p.y,
        visible: true,
        variant: 'pet',
      });
    }
    this.callbacks.onNameplates(plates);
  }

  private updateAmbientEffects(time: number, dt: number): void {
    const sec = time / 1000;

    this.stars.forEach((s) => {
      s.dot.setAlpha(0.35 + 0.65 * Math.abs(Math.sin(sec * s.speed + s.phase)));
    });

    this.cityLights.forEach((c) => {
      c.rect.setAlpha(c.baseAlpha + 0.22 * Math.sin(sec * 1.4 + c.phase));
    });

    this.fireflies.forEach((f) => {
      f.dot.x = f.baseX + Math.sin(sec * 0.9 + f.phase) * 7;
      f.dot.y = f.baseY + Math.cos(sec * 1.2 + f.phase) * 4;
      f.dot.setAlpha(0.25 + 0.7 * Math.abs(Math.sin(sec * 1.8 + f.phase)));
    });

    this.warmGlows.forEach((g) => {
      const pulse = 1 + 0.04 * Math.sin(sec * 3.1 + g.phase);
      g.img.setScale(g.baseScale * pulse);
    });

    const rainMultiplier =
      this.activeWeather === 'thunderstorm' ? 1.55 : this.activeWeather === 'cozy_fog' ? 0.65 : 1;
    this.raindrops.forEach((r) => {
      if (!r.line.visible) return;
      r.line.y += r.speed * rainMultiplier * dt;
      r.line.x -= r.speed * (this.activeWeather === 'thunderstorm' ? 0.36 : 0.18) * dt;
      if (r.line.y > WORLD_HEIGHT) r.line.y = -6;
      if (r.line.x < 0) r.line.x = WORLD_WIDTH;
    });

    if (this.activeWeather === 'snowfall') {
      this.snowflakes.forEach((s) => {
        s.img.y += s.speedY * dt;
        s.img.x += Math.sin(sec * 1.1 + s.phase) * 12 * dt;
        if (s.img.y > WORLD_HEIGHT) s.img.y = -4;
        if (s.img.x < 0) s.img.x = WORLD_WIDTH;
        if (s.img.x > WORLD_WIDTH) s.img.x = 0;
      });
    }

    if (this.activeWeather === 'cozy_fog') {
      this.fogBands.forEach((f) => {
        f.rect.x += f.speedX * dt;
        if (f.rect.x - 100 > WORLD_WIDTH) f.rect.x = -100;
      });
    }

    if (this.activeWeather === 'wind') {
      this.windLeaves.forEach((l, idx) => {
        l.img.x += l.vx * dt;
        l.img.y += (l.vy + Math.sin(sec * 2.2 + idx) * 9) * dt;
        l.img.angle += 45 * dt;
        if (l.img.x > WORLD_WIDTH + 10) l.img.x = -10;
        if (l.img.y > WORLD_HEIGHT + 10) l.img.y = -6;
      });
    }

    if (this.activeWeather === 'thunderstorm' && time > this.nextLightningAt) {
      this.nextLightningAt = time + Phaser.Math.Between(7000, 15000);
      if (this.lightningOverlay) {
        this.lightningOverlay.setAlpha(0.24);
        this.tweens.add({
          targets: this.lightningOverlay,
          alpha: 0,
          duration: 380,
          ease: 'Quad.easeOut',
        });
        this.callbacks.onThunderFlash();
      }
    }

    if (this.activeWeather === 'starry_clear' && time > this.nextShootingStarAt) {
      this.nextShootingStarAt = time + Phaser.Math.Between(4500, 9500);
      const sx = Phaser.Math.Between(16 * TILE_SIZE, 30 * TILE_SIZE);
      const sy = Phaser.Math.Between(27.2 * TILE_SIZE, 29.8 * TILE_SIZE);
      const star = this.add.rectangle(sx, sy, 3, 1.5, 0xfff3cc, 0.95).setRotation(0.32).setDepth(2);
      this.tweens.add({
        targets: star,
        x: sx + 64,
        y: sy + 20,
        alpha: 0,
        duration: 620,
        onComplete: () => star.destroy(),
      });
    }
  }

  private updateLocalMovement(dt: number): boolean {
    if (!this.localVisual) return false;

    let vx = this.joystickVec.x;
    let vy = this.joystickVec.y;

    if (this.inputEnabled && !this.isTypingInDom()) {
      if (this.pressedKeys.has('arrowleft') || this.pressedKeys.has('a')) vx -= 1;
      if (this.pressedKeys.has('arrowright') || this.pressedKeys.has('d')) vx += 1;
      if (this.pressedKeys.has('arrowup') || this.pressedKeys.has('w')) vy -= 1;
      if (this.pressedKeys.has('arrowdown') || this.pressedKeys.has('s')) vy += 1;
    }

    const hasManualInput = Math.abs(vx) > 0.08 || Math.abs(vy) > 0.08;
    if (hasManualInput) {
      this.walkTarget = null;
      if (this.localVisual.sittingSeatId) {
        this.localVisual.sittingSeatId = null;
      }
    } else if (this.walkTarget) {
      if (this.localVisual.sittingSeatId) {
        this.localVisual.sittingSeatId = null;
      }
      const dx = this.walkTarget.x - this.localPos.x;
      const dy = this.walkTarget.y - this.localPos.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 4) {
        if (this.walkTarget.seat) {
          this.sitLocalAt(this.walkTarget.seat);
        }
        this.walkTarget = null;
        return false;
      }
      vx = dx / dist;
      vy = dy / dist;
    } else {
      return false;
    }

    const len = Math.hypot(vx, vy);
    if (len > 1) {
      vx /= len;
      vy /= len;
    }

    // Update facing direction
    if (Math.abs(vx) > Math.abs(vy)) {
      this.localVisual.direction = vx < 0 ? 'left' : 'right';
    } else {
      this.localVisual.direction = vy < 0 ? 'up' : 'down';
    }

    const speed = 82;
    const prevX = this.localPos.x;
    const prevY = this.localPos.y;
    const nextX = this.localPos.x + vx * speed * dt;
    const nextY = this.localPos.y + vy * speed * dt;

    if (!this.collides(nextX, this.localPos.y)) {
      this.localPos.x = nextX;
    } else if (this.walkTarget && Math.abs(vy) < 0.25) {
      // Gentle obstacle slide when click-walking horizontally into furniture
      const nudge = this.collides(nextX, this.localPos.y - 6) ? 1 : -1;
      if (!this.collides(this.localPos.x, this.localPos.y + nudge * speed * dt)) {
        this.localPos.y += nudge * speed * dt;
      }
    }

    if (!this.collides(this.localPos.x, nextY)) {
      this.localPos.y = nextY;
    } else if (this.walkTarget && Math.abs(vx) < 0.25) {
      const nudge = this.collides(this.localPos.x - 6, nextY) ? 1 : -1;
      if (!this.collides(this.localPos.x + nudge * speed * dt, this.localPos.y)) {
        this.localPos.x += nudge * speed * dt;
      }
    }

    const actuallyMoved = Math.hypot(this.localPos.x - prevX, this.localPos.y - prevY) > 0.05;
    if (this.walkTarget) {
      if (!actuallyMoved) {
        this.walkTarget.stuckMs = (this.walkTarget.stuckMs ?? 0) + dt * 1000;
        if (this.walkTarget.stuckMs > 450) {
          this.walkTarget = null;
        }
      } else {
        this.walkTarget.stuckMs = 0;
      }
    }

    return actuallyMoved;
  }

  private collides(x: number, y: number): boolean {
    const halfW = 5;
    const halfH = 4;
    for (const c of this.colliders) {
      if (x + halfW > c.x && x - halfW < c.x + c.w && y + halfH > c.y && y - halfH < c.y + c.h) {
        return true;
      }
    }
    return false;
  }

  private updateVisualFrameAndOverlays(visual: PlayerVisual, isMoving: boolean, time: number): void {
    const dirRow = visual.direction === 'down' ? 0 : visual.direction === 'up' ? 1 : visual.direction === 'left' ? 2 : 3;
    if (visual.sittingSeatId) {
      visual.sprite.setFrame(16 + dirRow); // Row 4 sitting poses
      visual.sprite.setDepth(8);
    } else {
      let col = 0;
      if (isMoving) {
        col = [1, 0, 3, 0][Math.floor(time / 160) % 4];
      } else {
        // Subtle idle blink every ~3.4 seconds
        col = Math.floor(time / 240) % 14 === 0 ? 2 : 0;
      }
      visual.sprite.setFrame(dirRow * 4 + col);
      visual.sprite.setDepth(Math.round(visual.sprite.y / 10) + 8);
    }

    // Rising coffee cup steam if holding a warm drink
    if (visual.heldDrink && time - visual.lastSteamAt > 700) {
      visual.lastSteamAt = time;
      const sx = visual.sprite.x + (visual.direction === 'left' ? -5 : 5);
      const sy = visual.sprite.y - 10;
      const steam = this.add.image(sx, sy, 'fx_steam').setDepth(24);
      this.tweens.add({
        targets: steam,
        y: sy - 14,
        alpha: 0,
        duration: 900,
        onComplete: () => steam.destroy(),
      });
    }

    // Speech bubble or typing indicator positioning
    if (visual.bubbleKind === 'speech' && visual.bubbleText.visible) {
      visual.bubbleText.setPosition(visual.sprite.x, visual.sprite.y - 42);
      const b = visual.bubbleText.getBounds();
      visual.bubbleBg.clear();
      visual.bubbleBg.fillStyle(0xf5e8da, 0.96);
      visual.bubbleBg.lineStyle(1.5, 0x754a36, 1);
      visual.bubbleBg.fillRoundedRect(b.x - 4, b.y - 3, b.width + 8, b.height + 6, 4);
      visual.bubbleBg.strokeRoundedRect(b.x - 4, b.y - 3, b.width + 8, b.height + 6, 4);
    } else if (visual.isTyping) {
      visual.bubbleKind = 'typing';
      const dots = '.'.repeat((Math.floor(time / 350) % 3) + 1);
      visual.bubbleBg.clear();
      visual.bubbleBg.fillStyle(0x261712, 0.88);
      visual.bubbleBg.lineStyle(1, 0xe08e45, 0.9);
      visual.bubbleBg.fillRoundedRect(visual.sprite.x - 10, visual.sprite.y - 45, 20, 11, 4);
      visual.bubbleBg.strokeRoundedRect(visual.sprite.x - 10, visual.sprite.y - 45, 20, 11, 4);
      visual.bubbleText.setText(dots).setColor('#f2a65a').setPosition(visual.sprite.x, visual.sprite.y - 40).setVisible(true);
    } else if (visual.bubbleKind === 'typing') {
      visual.bubbleKind = 'none';
      visual.bubbleText.setVisible(false);
      visual.bubbleBg.clear();
    } else {
      visual.bubbleBg.clear();
    }
  }

  private updateNearbyPrompt(): void {
    if (!this.localVisual) return;

    if (this.localVisual.sittingSeatId) {
      const next = { label: 'Seated', actionLabel: 'Stand up (Move)', kind: 'seat' as const, seatId: this.localVisual.sittingSeatId };
      if (this.activeNearby?.label !== next.label) {
        this.activeNearby = next;
        this.callbacks.onNearbyPrompt(next);
      }
      return;
    }

    // Check interactables first
    for (const inter of CAFE_INTERACTABLES) {
      const d = Math.hypot(this.localPos.x - inter.tileX * TILE_SIZE, this.localPos.y - inter.tileY * TILE_SIZE);
      if (d <= inter.radiusPx) {
        const next = { label: inter.label, actionLabel: `${inter.hint} (E)`, kind: inter.kind };
        if (this.activeNearby?.label !== next.label) {
          this.activeNearby = next;
          this.callbacks.onNearbyPrompt(next);
        }
        return;
      }
    }

    // Check nearest empty seat
    let nearestSeat: SeatDef | null = null;
    let bestDist = 26;
    for (const seat of CAFE_SEATS) {
      const d = Math.hypot(this.localPos.x - seat.tileX * TILE_SIZE, this.localPos.y - seat.tileY * TILE_SIZE);
      if (d < bestDist) {
        bestDist = d;
        nearestSeat = seat;
      }
    }

    if (nearestSeat) {
      const next = { label: nearestSeat.label, actionLabel: 'Sit down (E)', kind: 'seat' as const, seatId: nearestSeat.id };
      if (this.activeNearby?.seatId !== next.seatId) {
        this.activeNearby = next;
        this.callbacks.onNearbyPrompt(next);
      }
      return;
    }

    if (this.activeNearby !== null) {
      this.activeNearby = null;
      this.callbacks.onNearbyPrompt(null);
    }
  }

  private updateCozyTogetherState(time: number): void {
    const zone = detectZoneFromPosition(this.localPos.x, this.localPos.y);
    let sameTable = false;
    let bothAtWindow = false;

    if (this.localVisual?.sittingSeatId && this.remoteVisual?.sittingSeatId && this.remoteVisual.sprite.visible) {
      const localSeat = CAFE_SEATS.find((s) => s.id === this.localVisual?.sittingSeatId);
      const partnerSeat = CAFE_SEATS.find((s) => s.id === this.remoteVisual?.sittingSeatId);
      if (localSeat && partnerSeat && localSeat.tableId === partnerSeat.tableId) {
        sameTable = true;
        bothAtWindow = localSeat.zone === 'window_seating';

        if (time - this.lastCozySparkleAt > 1600) {
          this.lastCozySparkleAt = time;
          const midX = (this.localPos.x + this.remoteCurrent.x) / 2;
          const midY = (this.localPos.y + this.remoteCurrent.y) / 2 - 14;
          const heart = this.add.image(midX, midY, 'fx_heart').setDepth(26);
          this.tweens.add({
            targets: heart,
            y: midY - 18,
            alpha: 0,
            duration: 1300,
            onComplete: () => heart.destroy(),
          });
        }
      }
    }

    const sig = `${sameTable}|${bothAtWindow}|${zone}`;
    if (sig !== this.lastCozySig) {
      this.lastCozySig = sig;
      this.callbacks.onCozyTableState({ sameTable, bothAtWindow, zone });
    }
  }

  private broadcastLocalState(isMoving: boolean): void {
    if (!this.localVisual) return;
    const zone = detectZoneFromPosition(this.localPos.x, this.localPos.y);
    this.callbacks.onLocalPlayerMove({
      userId: this.localUserId,
      x: Math.round(this.localPos.x),
      y: Math.round(this.localPos.y),
      direction: this.localVisual.direction,
      isMoving,
      sittingSeatId: this.localVisual.sittingSeatId,
      zone,
      heldDrink: this.localVisual.heldDrink,
      isTyping: this.localVisual.isTyping,
    });
  }
}
