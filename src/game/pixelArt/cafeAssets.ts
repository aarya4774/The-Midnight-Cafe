import type Phaser from 'phaser';
import { DRINKS_CATALOG } from '../../data/catalog';
import { createPixelCanvas, PALETTE, px } from './palette';

function registerCanvasTexture(scene: Phaser.Scene, key: string, canvas: HTMLCanvasElement): void {
  if (scene.textures.exists(key)) {
    scene.textures.remove(key);
  }
  scene.textures.addCanvas(key, canvas);
}

function registerSpriteSheetCanvas(
  scene: Phaser.Scene,
  key: string,
  canvas: HTMLCanvasElement,
  frameWidth: number,
  frameHeight: number
): void {
  if (scene.textures.exists(key)) {
    scene.textures.remove(key);
  }
  const tex = scene.textures.addCanvas(key, canvas);
  if (!tex) return;
  const cols = Math.floor(canvas.width / frameWidth);
  const rows = Math.floor(canvas.height / frameHeight);
  let idx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      tex.add(idx, 0, c * frameWidth, r * frameHeight, frameWidth, frameHeight);
      idx++;
    }
  }
}

export function generateCafePixelTextures(scene: Phaser.Scene): void {
  // 1. Rich Staggered Hardwood Interior Plank Tile (32x32)
  {
    const { canvas, ctx } = createPixelCanvas(32, 32);
    px(ctx, 0, 0, 32, 32, '#341e16');
    const planks = [
      { x: 0, y: 0, w: 16, h: 8, col: '#45291e', hi: '#573527' },
      { x: 16, y: 0, w: 16, h: 8, col: '#3e241a', hi: '#4e2f22' },
      { x: 0, y: 8, w: 8, h: 8, col: '#3b2218', hi: '#4c2e21' },
      { x: 8, y: 8, w: 16, h: 8, col: '#472b1f', hi: '#5a3728' },
      { x: 24, y: 8, w: 8, h: 8, col: '#3b2218', hi: '#4c2e21' },
      { x: 0, y: 16, w: 16, h: 8, col: '#41261c', hi: '#523224' },
      { x: 16, y: 16, w: 16, h: 8, col: '#482c20', hi: '#5a3829' },
      { x: 0, y: 24, w: 10, h: 8, col: '#3e241a', hi: '#4f3023' },
      { x: 10, y: 24, w: 14, h: 8, col: '#45291e', hi: '#573527' },
      { x: 24, y: 24, w: 8, h: 8, col: '#3b2218', hi: '#4c2e21' },
    ];
    planks.forEach((p, idx) => {
      px(ctx, p.x, p.y, p.w - 1, p.h - 1, p.col);
      px(ctx, p.x + 1, p.y + 1, p.w - 3, 1, p.hi);
      px(ctx, p.x + ((idx * 5) % Math.max(2, p.w - 4)), p.y + 4, 3, 1, '#2b1811');
      px(ctx, p.x, p.y + p.h - 1, p.w, 1, '#24140e');
    });
    registerCanvasTexture(scene, 'tile_wood', canvas);
  }

  // 2. Outdoor Terrace Cedar Deck Tile (16x16)
  {
    const { canvas, ctx } = createPixelCanvas(16, 16);
    px(ctx, 0, 0, 16, 16, '#231612');
    px(ctx, 0, 0, 7, 16, '#36221b');
    px(ctx, 8, 0, 7, 16, '#301e18');
    px(ctx, 1, 2, 1, 12, '#422a22');
    px(ctx, 9, 3, 1, 10, '#3d271f');
    px(ctx, 7, 0, 1, 16, '#170e0b');
    px(ctx, 15, 0, 1, 16, '#170e0b');
    px(ctx, 0, 7, 7, 1, '#241611');
    px(ctx, 8, 14, 7, 1, '#241611');
    registerCanvasTexture(scene, 'tile_terrace', canvas);
  }

  // 3. Exposed Brick & Wood Wainscoting Wall Tile (16x16)
  {
    const { canvas, ctx } = createPixelCanvas(16, 16);
    px(ctx, 0, 0, 16, 16, '#241614');
    px(ctx, 1, 1, 6, 3, '#3c251f');
    px(ctx, 8, 1, 7, 3, '#4b2f27');
    px(ctx, 0, 5, 3, 3, '#472d25');
    px(ctx, 4, 5, 7, 3, '#3a231d');
    px(ctx, 12, 5, 4, 3, '#422922');
    px(ctx, 1, 9, 14, 1, '#754a36'); // Wainscot rail
    px(ctx, 0, 10, 16, 6, '#3e251b');
    px(ctx, 2, 11, 5, 4, '#4d3023');
    px(ctx, 9, 11, 5, 4, '#4d3023');
    px(ctx, 0, 15, 16, 1, '#241510');
    registerCanvasTexture(scene, 'tile_wall', canvas);
  }

  // 4. Rainy Arched Window with Moonlight & Sill Candle (48x44, 3 frames)
  {
    const { canvas, ctx } = createPixelCanvas(48 * 3, 44);
    for (let f = 0; f < 3; f++) {
      const ox = f * 48;
      px(ctx, ox + 0, 0, 48, 44, '#21130e');
      px(ctx, ox + 2, 2, 44, 40, '#4a2d22');
      px(ctx, ox + 4, 4, 40, 34, '#091022');
      px(ctx, ox + 4, 16, 40, 22, '#111d3a');
      // Soft starry dots & distant city bokeh
      px(ctx, ox + 9, 7, 1, 1, '#dbe9ff');
      px(ctx, ox + 28, 9, 1, 1, '#fff0c4');
      px(ctx, ox + 34, 7, 4, 4, '#f5e4c3');
      px(ctx, ox + 35, 8, 3, 3, '#091022');
      px(ctx, ox + 7, 27, 6, 11, '#121c38');
      px(ctx, ox + 15, 24, 8, 14, '#18264a');
      px(ctx, ox + 26, 26, 7, 12, '#131e3d');
      px(ctx, ox + 17, 27, 2, 2, '#f2a65a');
      px(ctx, ox + 20, 31, 2, 2, '#ffd08a');
      px(ctx, ox + 28, 29, 2, 2, '#85b3e8');
      px(ctx, ox + 9, 31, 2, 2, '#f2a65a');

      // Animated rain streaks
      const drops = [
        [8, 6],
        [17, 12],
        [27, 6],
        [37, 14],
        [12, 21],
        [22, 24],
        [33, 20],
        [40, 26],
      ];
      drops.forEach(([dx, dy], idx) => {
        const yPos = 5 + ((dy + f * 6 + idx * 3) % 28);
        const xPos = ox + dx - f;
        px(ctx, xPos, yPos, 1, 4, '#7ba7d4');
        px(ctx, xPos, yPos + 1, 1, 2, '#d4e9ff');
      });

      // Mullions + Warm sill + tiny candle & plant on sill
      px(ctx, ox + 23, 4, 2, 34, '#4a2d22');
      px(ctx, ox + 4, 19, 40, 2, '#4a2d22');
      px(ctx, ox + 0, 39, 48, 5, '#633c2b');
      px(ctx, ox + 1, 39, 46, 1, '#8c5840');
      // Tiny glowing candle on sill
      px(ctx, ox + 8, 36, 2, 3, '#f7ece0');
      px(ctx, ox + 8, 34 + (f % 2), 2, 2, '#ffd08a');
      // Tiny succulent on sill
      px(ctx, ox + 36, 36, 4, 3, '#a85a3a');
      px(ctx, ox + 36, 34, 4, 2, '#589469');
    }
    registerSpriteSheetCanvas(scene, 'prop_window', canvas, 48, 44);
  }

  // 5. Animated Swaying Sheer Curtains (16x38, 2 frames)
  {
    const { canvas, ctx } = createPixelCanvas(16 * 2, 38);
    for (let f = 0; f < 2; f++) {
      const ox = f * 16;
      const sway = f === 1 ? 1 : 0;
      px(ctx, ox + 1, 0, 11, 2, '#754a36');
      px(ctx, ox + 2, 2, 7 + sway, 16, '#8f5d47');
      px(ctx, ox + 2, 18, 6 + sway, 18, '#a66e54');
      px(ctx, ox + 4, 4, 2, 30, '#be8468');
      px(ctx, ox + 7 + sway, 22, 2, 14, '#754a36');
    }
    registerSpriteSheetCanvas(scene, 'prop_curtain', canvas, 16, 38);
  }

  // 6. Animated Fireplace (40x48, 3 frames)
  {
    const { canvas, ctx } = createPixelCanvas(40 * 3, 48);
    for (let f = 0; f < 3; f++) {
      const ox = f * 40;
      // Mantel & stone chimney
      px(ctx, ox + 2, 0, 36, 46, '#38241e');
      px(ctx, ox + 0, 14, 40, 4, PALETTE.woodHighlight);
      px(ctx, ox + 1, 15, 38, 2, PALETTE.woodWarm);
      // Brick blocks
      px(ctx, ox + 5, 4, 12, 6, '#4a3129');
      px(ctx, ox + 20, 4, 14, 6, '#432c24');
      // Hearth opening
      px(ctx, ox + 8, 22, 24, 20, '#140c0a');
      // Logs
      px(ctx, ox + 11, 36, 18, 4, '#4e2c1b');
      px(ctx, ox + 14, 34, 12, 3, '#613824');
      // Flickering flames
      const h = f === 1 ? 2 : f === 2 ? -1 : 0;
      px(ctx, ox + 13, 29 - h, 14, 8 + h, '#d9572b');
      px(ctx, ox + 15, 26 - h, 10, 9 + h, '#f28c38');
      px(ctx, ox + 17, 29 - (h > 0 ? 1 : 0), 6, 6, '#ffd875');
      // Floating ember sparks
      px(ctx, ox + 16 + f * 2, 24 - f, 1, 1, '#ffd875');
      px(ctx, ox + 23 - f, 23 + f, 1, 1, '#f2a65a');
      // Mantle candles
      px(ctx, ox + 5, 9, 3, 5, PALETTE.creamLight);
      px(ctx, ox + 6, 7 + (f % 2), 1, 2, '#ffd08a');
      px(ctx, ox + 32, 10, 3, 4, PALETTE.creamLight);
      px(ctx, ox + 33, 8 + ((f + 1) % 2), 1, 2, '#ffd08a');
      // Base stone lip
      px(ctx, ox + 4, 42, 32, 6, '#4f3a34');
    }
    registerSpriteSheetCanvas(scene, 'prop_fireplace', canvas, 40, 48);
  }

  // 7. Rich Mahogany Café Table with Woven Runner (32x28)
  {
    const { canvas, ctx } = createPixelCanvas(32, 28);
    ctx.fillStyle = 'rgba(5, 8, 18, 0.42)';
    ctx.fillRect(2, 22, 28, 5);
    px(ctx, 6, 16, 3, 10, '#1c0f0a');
    px(ctx, 23, 16, 3, 10, '#1c0f0a');
    px(ctx, 7, 17, 1, 8, '#3d241b');
    px(ctx, 24, 17, 1, 8, '#3d241b');
    // Tabletop bevel
    px(ctx, 1, 4, 30, 14, '#523022');
    px(ctx, 2, 3, 28, 12, '#7d4c37');
    px(ctx, 3, 4, 26, 9, '#945d44');
    // Soft linen runner across middle
    px(ctx, 12, 3, 8, 12, '#cbb094');
    px(ctx, 13, 4, 6, 10, '#e3cbb1');
    px(ctx, 2, 15, 28, 3, '#3b2219');
    registerCanvasTexture(scene, 'prop_table', canvas);
  }

  // 8. Plush Cushioned Café Armchairs (16x20, 4 directions)
  {
    const { canvas, ctx } = createPixelCanvas(16 * 4, 20);
    // Right-facing
    px(ctx, 2, 3, 3, 14, '#45281e');
    px(ctx, 4, 9, 9, 5, '#5e3729');
    px(ctx, 5, 8, 7, 3, '#a64d42');
    px(ctx, 6, 8, 5, 1, '#c46356');
    px(ctx, 4, 14, 2, 5, '#261610');
    px(ctx, 11, 14, 2, 5, '#261610');

    // Left-facing
    const ox1 = 16;
    px(ctx, ox1 + 11, 3, 3, 14, '#45281e');
    px(ctx, ox1 + 3, 9, 9, 5, '#5e3729');
    px(ctx, ox1 + 4, 8, 7, 3, '#a64d42');
    px(ctx, ox1 + 5, 8, 5, 1, '#c46356');
    px(ctx, ox1 + 3, 14, 2, 5, '#261610');
    px(ctx, ox1 + 10, 14, 2, 5, '#261610');

    // Up-facing (bar stool)
    const ox2 = 32;
    px(ctx, ox2 + 3, 8, 10, 4, '#a64d42');
    px(ctx, ox2 + 4, 8, 8, 1, '#c46356');
    px(ctx, ox2 + 2, 11, 12, 3, '#5e3729');
    px(ctx, ox2 + 4, 14, 2, 5, '#261610');
    px(ctx, ox2 + 10, 14, 2, 5, '#261610');

    // Down-facing
    const ox3 = 48;
    px(ctx, ox3 + 3, 3, 10, 7, '#45281e');
    px(ctx, ox3 + 3, 10, 10, 4, '#a64d42');
    px(ctx, ox3 + 4, 14, 2, 5, '#261610');
    px(ctx, ox3 + 10, 14, 2, 5, '#261610');

    registerSpriteSheetCanvas(scene, 'prop_chair', canvas, 16, 20);
  }

  // Hanging Warm Brass Pendant Lamp (12x16)
  {
    const { canvas, ctx } = createPixelCanvas(12, 16);
    px(ctx, 5, 0, 2, 7, '#1a100c');
    px(ctx, 3, 7, 6, 3, '#c88c4b');
    px(ctx, 2, 9, 8, 2, '#d9a452');
    px(ctx, 4, 11, 4, 3, '#ffd875');
    px(ctx, 5, 12, 2, 2, '#fff8dc');
    registerCanvasTexture(scene, 'prop_pendant_lamp', canvas);
  }

  // Warm Brass Terrace Lantern (12x16)
  {
    const { canvas, ctx } = createPixelCanvas(12, 16);
    px(ctx, 4, 2, 4, 2, '#2d1c15');
    px(ctx, 3, 4, 6, 9, '#d9a452');
    px(ctx, 4, 5, 4, 7, '#ffd875');
    px(ctx, 5, 7, 2, 3, '#fff8e3');
    px(ctx, 3, 13, 6, 2, '#3d241b');
    registerCanvasTexture(scene, 'prop_lantern', canvas);
  }

  // 9. Animated Barista behind counter (20x28, 3 frames)
  {
    const { canvas, ctx } = createPixelCanvas(20 * 3, 28);
    for (let f = 0; f < 3; f++) {
      const ox = f * 20;
      // Head & hair
      px(ctx, ox + 5, 2, 10, 9, '#d89b72');
      px(ctx, ox + 5, 1, 10, 3, '#2d1c15');
      px(ctx, ox + 8, 0, 4, 2, '#2d1c15');
      if (f === 2) {
        // Blink
        px(ctx, ox + 7, 7, 2, 1, '#1a100c');
        px(ctx, ox + 11, 7, 2, 1, '#1a100c');
      } else {
        px(ctx, ox + 7, 6, 2, 2, '#1a100c');
        px(ctx, ox + 11, 6, 2, 2, '#1a100c');
      }
      // Cozy barista shirt + green/tan apron
      px(ctx, ox + 4, 12, 12, 10, '#f0e2d3');
      px(ctx, ox + 6, 13, 8, 9, '#3d614e');
      px(ctx, ox + 7, 13, 6, 1, '#58856c');
      // Moving arm wiping or steaming
      const armX = f === 1 ? ox + 14 : ox + 13;
      px(ctx, armX, 15 - (f === 1 ? 1 : 0), 3, 3, '#d89b72');
    }
    registerSpriteSheetCanvas(scene, 'prop_barista', canvas, 20, 28);
  }

  // 10. Espresso Machine (24x24, 2 frames for LED blink)
  {
    const { canvas, ctx } = createPixelCanvas(48, 24);
    for (let f = 0; f < 2; f++) {
      const ox = f * 24;
      px(ctx, ox + 2, 4, 20, 18, '#8d99a6');
      px(ctx, ox + 3, 5, 18, 6, '#b5bec9');
      px(ctx, ox + 4, 11, 16, 8, '#303945');
      px(ctx, ox + 7, 15, 4, 4, '#f5e8da');
      px(ctx, ox + 13, 15, 4, 4, '#f5e8da');
      px(ctx, ox + 1, 20, 22, 3, '#525b66');
      px(ctx, ox + 5, 7, 2, 2, f === 0 ? '#f2a65a' : '#7eb088');
      px(ctx, ox + 17, 7, 2, 2, '#e57c85');
    }
    registerSpriteSheetCanvas(scene, 'prop_espresso', canvas, 24, 24);
  }

  // 11. Pastry Display Case (32x24)
  {
    const { canvas, ctx } = createPixelCanvas(32, 24);
    px(ctx, 1, 4, 30, 18, PALETTE.woodMid);
    px(ctx, 3, 6, 26, 12, '#3a5778');
    px(ctx, 4, 7, 24, 10, '#2a3e59');
    // Croissants & Strawberry cake
    px(ctx, 6, 13, 6, 3, '#e09a4f');
    px(ctx, 14, 12, 6, 4, '#f5e8da');
    px(ctx, 15, 11, 4, 2, '#e55c78');
    px(ctx, 22, 13, 5, 3, '#8c5332');
    // Glass sheen
    px(ctx, 5, 7, 2, 8, 'rgba(255,255,255,0.22)');
    registerCanvasTexture(scene, 'prop_pastry_case', canvas);
  }

  // 12. Potted Lush Plant (16x24)
  {
    const { canvas, ctx } = createPixelCanvas(16, 24);
    px(ctx, 5, 16, 6, 7, '#a85a3a');
    px(ctx, 4, 15, 8, 2, '#c46c49');
    px(ctx, 3, 7, 10, 9, PALETTE.leafDark);
    px(ctx, 2, 9, 4, 5, PALETTE.leafMid);
    px(ctx, 10, 8, 4, 6, PALETTE.leafMid);
    px(ctx, 6, 3, 4, 8, PALETTE.leafLight);
    px(ctx, 4, 5, 3, 4, PALETTE.leafLight);
    registerCanvasTexture(scene, 'prop_plant', canvas);
  }

  // 13. Bookshelf (32x36)
  {
    const { canvas, ctx } = createPixelCanvas(32, 36);
    px(ctx, 1, 0, 30, 35, PALETTE.woodDark);
    px(ctx, 3, 2, 26, 30, '#1e120d');
    const bookColors = ['#b85d3b', '#3b6e5c', '#455e8c', '#d9a452', '#9e4756', '#7d5642'];
    [4, 13, 22].forEach((shelfY, sIdx) => {
      px(ctx, 2, shelfY + 7, 28, 2, PALETTE.woodHighlight);
      for (let b = 0; b < 7; b++) {
        const col = bookColors[(b + sIdx * 2) % bookColors.length];
        const bh = 5 + ((b + sIdx) % 2);
        px(ctx, 4 + b * 3, shelfY + 7 - bh, 2, bh, col);
      }
    });
    // Tiny trailing plant on top
    px(ctx, 22, 14, 5, 6, PALETTE.leafLight);
    registerCanvasTexture(scene, 'prop_bookshelf', canvas);
  }

  // 14. Vintage Vinyl Corner / Record Player (20x24)
  {
    const { canvas, ctx } = createPixelCanvas(20, 24);
    px(ctx, 2, 6, 16, 16, PALETTE.woodMid);
    px(ctx, 3, 5, 14, 6, PALETTE.woodHighlight);
    // Spinning vinyl disc
    px(ctx, 5, 6, 8, 4, '#18181f');
    px(ctx, 8, 7, 2, 2, '#e08e45');
    // Speaker grill
    px(ctx, 4, 13, 12, 7, '#281a14');
    px(ctx, 5, 14, 10, 5, '#4c3224');
    registerCanvasTexture(scene, 'prop_jukebox', canvas);
  }

  // 15. Sleeping Café Cat (Miso, 18x14, 2 breathing frames)
  {
    const { canvas, ctx } = createPixelCanvas(18 * 2, 14);
    for (let f = 0; f < 2; f++) {
      const ox = f * 18;
      // Cozy cushion
      px(ctx, ox + 1, 7, 16, 6, '#7a3335');
      // Curled ginger cat
      px(ctx, ox + 4, 5 - f, 9, 5 + f, '#e08a43');
      px(ctx, ox + 10, 3, 5, 4, '#eb9c57');
      px(ctx, ox + 10, 2, 1, 2, '#c86d3b');
      px(ctx, ox + 13, 2, 1, 2, '#c86d3b');
      // Tail curl
      px(ctx, ox + 2, 7, 3, 2, '#c86d3b');
    }
    registerSpriteSheetCanvas(scene, 'prop_cat', canvas, 18, 14);
  }

  // 16. Table Decor Items (10x10 each)
  {
    // Candle
    const candle = createPixelCanvas(10, 10);
    px(candle.ctx, 3, 8, 4, 2, PALETTE.brass);
    px(candle.ctx, 4, 4, 2, 4, '#f7ece0');
    px(candle.ctx, 4, 2, 2, 2, '#ffd08a');
    registerCanvasTexture(scene, 'decor_table_brass_candle', candle.canvas);

    // Rose vase
    const rose = createPixelCanvas(10, 10);
    px(rose.ctx, 3, 6, 4, 4, '#d9b99b');
    px(rose.ctx, 4, 3, 2, 3, PALETTE.leafMid);
    px(rose.ctx, 3, 1, 3, 3, '#e55c78');
    registerCanvasTexture(scene, 'decor_table_rose_vase', rose.canvas);

    // Croissant plate
    const pastry = createPixelCanvas(10, 10);
    px(pastry.ctx, 1, 6, 8, 3, '#f5e8da');
    px(pastry.ctx, 3, 4, 5, 3, '#e09a4f');
    registerCanvasTexture(scene, 'decor_table_croissant_plate', pastry.canvas);

    // Amber lamp
    const lamp = createPixelCanvas(10, 10);
    px(lamp.ctx, 4, 6, 2, 4, PALETTE.brass);
    px(lamp.ctx, 2, 2, 6, 4, '#f2a65a');
    px(lamp.ctx, 3, 3, 4, 2, '#ffe0a3');
    registerCanvasTexture(scene, 'decor_table_amber_lamp', lamp.canvas);
  }

  // 17. Drink & Pastry Textures (10x12 per menu item)
  DRINKS_CATALOG.forEach((item) => {
    const { canvas, ctx } = createPixelCanvas(10, 12);
    if (item.isPastry) {
      // Ceramic plate
      px(ctx, 1, 8, 8, 3, item.cupColor);
      px(ctx, 2, 9, 6, 1, '#d9c5b2');
      if (item.id === 'butter_croissant') {
        px(ctx, 2, 5, 6, 3, item.liquidColor);
        px(ctx, 3, 4, 4, 2, item.foamColor);
      } else if (item.id === 'cinnamon_roll') {
        px(ctx, 2, 4, 6, 4, item.liquidColor);
        px(ctx, 3, 5, 4, 2, item.foamColor);
      } else {
        // Strawberry cake slice
        px(ctx, 2, 4, 6, 4, item.liquidColor);
        px(ctx, 2, 5, 6, 1, item.foamColor);
        px(ctx, 4, 2, 2, 2, item.accentColor);
      }
    } else {
      px(ctx, 2, 4, 6, 7, item.cupColor);
      px(ctx, 8, 5, 2, 4, item.cupColor);
      px(ctx, 3, 4, 4, 2, item.foamColor);
      px(ctx, 3, 6, 4, 3, item.liquidColor);
      if (item.isIced) {
        px(ctx, 5, 1, 1, 4, '#f5e8da'); // straw
      }
    }
    registerCanvasTexture(scene, `drink_${item.id}`, canvas);
  });

  // 18. Pixel Particle Icons (heart, sparkle, steam, raindrop, star)
  {
    const heart = createPixelCanvas(9, 8);
    px(heart.ctx, 1, 1, 3, 3, '#ff758f');
    px(heart.ctx, 5, 1, 3, 3, '#ff758f');
    px(heart.ctx, 1, 3, 7, 2, '#ff4d6d');
    px(heart.ctx, 2, 5, 5, 1, '#ff4d6d');
    px(heart.ctx, 3, 6, 3, 1, '#ff4d6d');
    px(heart.ctx, 4, 7, 1, 1, '#ff4d6d');
    registerCanvasTexture(scene, 'fx_heart', heart.canvas);

    const sparkle = createPixelCanvas(7, 7);
    px(sparkle.ctx, 3, 0, 1, 7, '#ffd875');
    px(sparkle.ctx, 0, 3, 7, 1, '#ffd875');
    px(sparkle.ctx, 2, 2, 3, 3, '#fff7dc');
    registerCanvasTexture(scene, 'fx_sparkle', sparkle.canvas);

    const steam = createPixelCanvas(6, 6);
    px(steam.ctx, 2, 0, 2, 2, 'rgba(245, 232, 218, 0.55)');
    px(steam.ctx, 1, 2, 3, 3, 'rgba(245, 232, 218, 0.35)');
    registerCanvasTexture(scene, 'fx_steam', steam.canvas);

    const softGlow = createPixelCanvas(64, 64);
    const g = softGlow.ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, 'rgba(255, 195, 110, 0.42)');
    g.addColorStop(0.5, 'rgba(242, 166, 90, 0.14)');
    g.addColorStop(1, 'rgba(242, 166, 90, 0)');
    softGlow.ctx.fillStyle = g;
    softGlow.ctx.fillRect(0, 0, 64, 64);
    registerCanvasTexture(scene, 'fx_warm_glow', softGlow.canvas);

    const snowflake = createPixelCanvas(5, 5);
    px(snowflake.ctx, 2, 0, 1, 5, '#e8f4ff');
    px(snowflake.ctx, 0, 2, 5, 1, '#e8f4ff');
    px(snowflake.ctx, 1, 1, 3, 3, '#ffffff');
    registerCanvasTexture(scene, 'fx_snowflake', snowflake.canvas);

    const crumb = createPixelCanvas(4, 4);
    px(crumb.ctx, 1, 1, 2, 2, '#f2be79');
    px(crumb.ctx, 2, 2, 1, 1, '#c86d3b');
    registerCanvasTexture(scene, 'fx_crumb', crumb.canvas);

    const iceDrop = createPixelCanvas(4, 5);
    px(iceDrop.ctx, 1, 0, 2, 4, '#a8d1e7');
    px(iceDrop.ctx, 1, 1, 1, 2, '#ffffff');
    registerCanvasTexture(scene, 'fx_ice_drop', iceDrop.canvas);
  }

  // 19. Memories Corkboard Frame (42x24)
  {
    const { canvas, ctx } = createPixelCanvas(42, 24);
    px(ctx, 0, 0, 42, 24, PALETTE.woodMid);
    px(ctx, 2, 2, 38, 20, '#966b49');
    // Mini Polaroids pinned on board
    px(ctx, 5, 5, 9, 11, '#f5e8da');
    px(ctx, 6, 6, 7, 6, '#395582');
    px(ctx, 17, 4, 9, 11, '#f5e8da');
    px(ctx, 18, 5, 7, 6, '#b85d3b');
    px(ctx, 28, 6, 9, 11, '#f5e8da');
    px(ctx, 29, 7, 7, 6, '#4d735e');
    // Red & amber pins
    px(ctx, 9, 4, 2, 2, '#e55c78');
    px(ctx, 21, 3, 2, 2, '#ffd08a');
    px(ctx, 32, 5, 2, 2, '#e55c78');
    registerCanvasTexture(scene, 'prop_memories_board', canvas);
  }
}
