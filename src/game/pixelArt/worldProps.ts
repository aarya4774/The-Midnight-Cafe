import Phaser from 'phaser';
import type { PetAccessory } from '../../types/cafe';

function createCanvasTex(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void
): void {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  tex.refresh();
}

export function ensurePetTexture(
  scene: Phaser.Scene,
  key: string,
  furColor: string,
  accentColor: string,
  accessory: PetAccessory
): void {
  if (scene.textures.exists(key)) {
    scene.textures.remove(key);
  }
  const tex = scene.textures.createCanvas(key, 18, 16);
  if (!tex) return;
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;

  // Tail
  ctx.fillStyle = accentColor;
  ctx.fillRect(13, 8, 3, 2);
  ctx.fillRect(15, 6, 2, 3);
  // Plump kitty body
  ctx.fillStyle = furColor;
  ctx.fillRect(4, 7, 10, 6);
  // Head & ears
  ctx.fillRect(3, 3, 8, 5);
  ctx.fillRect(3, 1, 2, 2);
  ctx.fillRect(9, 1, 2, 2);
  // Inner ears
  ctx.fillStyle = '#e58e9a';
  ctx.fillRect(4, 2, 1, 1);
  ctx.fillRect(9, 2, 1, 1);
  // Eyes & nose
  ctx.fillStyle = '#ffd875';
  ctx.fillRect(4, 5, 1, 1);
  ctx.fillRect(8, 5, 1, 1);
  ctx.fillStyle = '#f28ca6';
  ctx.fillRect(6, 6, 2, 1);
  // Paws
  ctx.fillStyle = accentColor;
  ctx.fillRect(4, 13, 2, 2);
  ctx.fillRect(10, 13, 2, 2);

  // Accessory
  if (accessory === 'red_ribbon' || accessory === 'knit_scarf') {
    ctx.fillStyle = accessory === 'red_ribbon' ? '#c8434a' : '#7eb088';
    ctx.fillRect(4, 8, 7, 2);
  } else if (accessory === 'tiny_bell') {
    ctx.fillStyle = '#c8434a';
    ctx.fillRect(4, 8, 7, 1);
    ctx.fillStyle = '#ffd875';
    ctx.fillRect(6, 9, 2, 2);
  } else if (accessory === 'flower_crown') {
    ctx.fillStyle = '#f28ca6';
    ctx.fillRect(5, 2, 4, 1);
    ctx.fillStyle = '#ffd875';
    ctx.fillRect(6, 1, 2, 1);
  }

  tex.refresh();
}

export function generateWorldExtraAssets(scene: Phaser.Scene): void {
  // 1. Café Mailbox
  createCanvasTex(scene, 'tex_mailbox', 16, 22, (ctx) => {
    ctx.fillStyle = '#3b2116';
    ctx.fillRect(6, 11, 4, 10);
    ctx.fillStyle = '#703d2a';
    ctx.fillRect(2, 3, 12, 9);
    ctx.fillStyle = '#9c5234';
    ctx.fillRect(3, 4, 10, 7);
    ctx.fillStyle = '#ffd875';
    ctx.fillRect(5, 6, 6, 1);
    ctx.fillStyle = '#f5e8da';
    ctx.fillRect(5, 2, 5, 2);
  });

  // 2. Wish Corkboard (36x24)
  createCanvasTex(scene, 'tex_corkboard', 36, 24, (ctx) => {
    ctx.fillStyle = '#4a2b1d';
    ctx.fillRect(0, 0, 36, 24);
    ctx.fillStyle = '#9c6e46';
    ctx.fillRect(2, 2, 32, 20);
    const notes = [
      { x: 4, y: 4, c: '#f6e4b8' },
      { x: 14, y: 5, c: '#f7d6cb' },
      { x: 24, y: 4, c: '#d5eadb' },
      { x: 7, y: 13, c: '#d4e6f7' },
      { x: 19, y: 12, c: '#ead8f2' },
    ];
    notes.forEach((n) => {
      ctx.fillStyle = n.c;
      ctx.fillRect(n.x, n.y, 8, 7);
      ctx.fillStyle = '#c8434a';
      ctx.fillRect(n.x + 3, n.y, 2, 1);
    });
  });

  // 3. Sangli-Pune Wall Map (32x22)
  createCanvasTex(scene, 'tex_wall_map', 32, 22, (ctx) => {
    ctx.fillStyle = '#4a2b1d';
    ctx.fillRect(0, 0, 32, 22);
    ctx.fillStyle = '#e7d2ad';
    ctx.fillRect(2, 2, 28, 18);
    ctx.fillStyle = '#7eb088';
    ctx.fillRect(4, 5, 11, 8);
    ctx.fillRect(15, 7, 12, 9);
    ctx.fillStyle = '#c86d3b';
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(8 + i * 3, 13 - i, 2, 1);
    }
    ctx.fillStyle = '#c8434a';
    ctx.fillRect(7, 13, 3, 3);
    ctx.fillRect(22, 6, 3, 3);
  });

  // 4. Decorative Wall Clock (14x22)
  createCanvasTex(scene, 'tex_clock', 14, 22, (ctx) => {
    ctx.fillStyle = '#47281a';
    ctx.fillRect(1, 0, 12, 22);
    ctx.fillStyle = '#f4e7d3';
    ctx.fillRect(3, 2, 8, 8);
    ctx.fillStyle = '#1a100c';
    ctx.fillRect(6, 3, 1, 4);
    ctx.fillRect(6, 6, 3, 1);
    ctx.fillStyle = '#ffd875';
    ctx.fillRect(5, 13, 4, 6);
  });

  // 5. Wall Painting (20x16)
  createCanvasTex(scene, 'tex_painting', 20, 16, (ctx) => {
    ctx.fillStyle = '#b88b4a';
    ctx.fillRect(0, 0, 20, 16);
    ctx.fillStyle = '#182b49';
    ctx.fillRect(2, 2, 16, 12);
    ctx.fillStyle = '#ffd875';
    ctx.fillRect(13, 3, 3, 3);
    ctx.fillStyle = '#2e5745';
    ctx.fillRect(2, 9, 16, 5);
  });

  // 6. Cinema Projection Screen (84x34)
  createCanvasTex(scene, 'tex_cinema_screen', 84, 34, (ctx) => {
    ctx.fillStyle = '#291519';
    ctx.fillRect(0, 0, 84, 34);
    ctx.fillStyle = '#7c2b35';
    ctx.fillRect(0, 0, 6, 34);
    ctx.fillRect(78, 0, 6, 34);
    ctx.fillStyle = '#d6e3f5';
    ctx.fillRect(7, 3, 70, 27);
    ctx.fillStyle = '#162542';
    ctx.fillRect(9, 5, 66, 23);
    ctx.fillStyle = '#ffd875';
    ctx.fillRect(20, 10, 2, 2);
    ctx.fillRect(42, 13, 3, 3);
    ctx.fillRect(61, 9, 2, 2);
  });

  // 7. Moonlit Garden Pond (84x52)
  createCanvasTex(scene, 'tex_garden_pond', 84, 52, (ctx) => {
    ctx.fillStyle = '#284534';
    ctx.fillRect(2, 2, 80, 48);
    ctx.fillStyle = '#183754';
    ctx.fillRect(6, 6, 72, 40);
    ctx.fillStyle = '#214d75';
    ctx.fillRect(10, 10, 64, 32);
    // Moon shimmer
    ctx.fillStyle = '#a3cefa';
    ctx.fillRect(26, 15, 16, 3);
    ctx.fillRect(30, 20, 10, 2);
    // Lilypads & blossoms
    ctx.fillStyle = '#4c8f58';
    ctx.fillRect(52, 24, 9, 6);
    ctx.fillRect(16, 30, 8, 5);
    ctx.fillStyle = '#f28ca6';
    ctx.fillRect(55, 25, 3, 3);
  });

  // 8. Garden Flower Bed (26x14)
  createCanvasTex(scene, 'tex_flower_bed', 26, 14, (ctx) => {
    ctx.fillStyle = '#254a32';
    ctx.fillRect(0, 3, 26, 11);
    ctx.fillStyle = '#4e7c44';
    ctx.fillRect(2, 1, 22, 10);
    const colors = ['#f28ca6', '#ffd875', '#b894e6', '#f2a65a'];
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(3 + i * 4, 2 + (i % 2) * 3, 2, 2);
    }
  });

  // 9. Celebration Cake (16x16)
  createCanvasTex(scene, 'tex_cake', 16, 16, (ctx) => {
    ctx.fillStyle = '#f5e8da';
    ctx.fillRect(3, 8, 10, 6);
    ctx.fillRect(5, 4, 6, 4);
    ctx.fillStyle = '#e57c85';
    ctx.fillRect(3, 8, 10, 2);
    ctx.fillRect(5, 4, 6, 2);
    ctx.fillStyle = '#ffd875';
    ctx.fillRect(7, 1, 2, 3);
  });

  // 10. Celebration Balloons (22x26)
  createCanvasTex(scene, 'tex_balloons', 22, 26, (ctx) => {
    ctx.fillStyle = '#b89b82';
    ctx.fillRect(5, 10, 1, 14);
    ctx.fillRect(11, 8, 1, 16);
    ctx.fillRect(17, 11, 1, 13);
    ctx.fillStyle = '#e57c85';
    ctx.fillRect(2, 4, 6, 7);
    ctx.fillStyle = '#ffd875';
    ctx.fillRect(8, 1, 6, 7);
    ctx.fillStyle = '#7eb088';
    ctx.fillRect(14, 5, 6, 7);
  });

  // 11. Wind Leaf (6x6)
  createCanvasTex(scene, 'tex_leaf', 6, 6, (ctx) => {
    ctx.fillStyle = '#e08e45';
    ctx.fillRect(1, 2, 4, 2);
    ctx.fillRect(2, 1, 2, 4);
  });
}
