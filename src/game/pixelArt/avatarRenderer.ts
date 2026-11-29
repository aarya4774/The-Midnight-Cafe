import type { AvatarConfig, Direction } from '../../types/cafe';
import { createPixelCanvas, px, shadeHex } from './palette';

export const AVATAR_FRAME_W = 20;
export const AVATAR_FRAME_H = 28;

/**
 * Draws a single 20x28 pixel-art character frame onto ctx at (ox, oy).
 */
export function drawAvatarFrame(
  ctx: CanvasRenderingContext2D,
  avatar: AvatarConfig,
  opts: {
    ox?: number;
    oy?: number;
    direction: Direction;
    stepFrame: 0 | 1 | 2 | 3;
    sitting?: boolean;
    holdingCup?: boolean;
  }
): void {
  const ox = opts.ox ?? 0;
  const oy = opts.oy ?? 0;
  const dir = opts.direction;
  const bob = opts.stepFrame === 1 || opts.stepFrame === 3 ? -1 : 0;
  const sitOffset = opts.sitting ? 3 : 0;

  const skin = avatar.skinTone;
  const skinShadow = shadeHex(skin, -28);
  const hair = avatar.hairColor;
  const hairDark = shadeHex(hair, -32);
  const hairLight = shadeHex(hair, 24);
  const top = avatar.outfitColor;
  const topDark = shadeHex(top, -28);
  const topLight = shadeHex(top, 22);
  const bottom = avatar.bottomColor;
  const bottomDark = shadeHex(bottom, -24);
  const eyeColor = avatar.eyeColor ?? '#1b110d';
  const eyeStyle = avatar.eyeStyle ?? 'bright';
  const cheekStyle = avatar.cheekStyle ?? 'rosy';
  const accColor = avatar.accessoryColor ?? '#c8534b';
  const accDark = shadeHex(accColor, -28);
  const accLight = shadeHex(accColor, 26);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(8, 12, 25, 0.42)';
  ctx.fillRect(ox + 5, oy + 25, 10, 2);

  const yBase = oy + bob + sitOffset;

  // Legs / Shoes
  if (opts.sitting) {
    px(ctx, ox + 6, yBase + 18, 8, 3, bottom);
    px(ctx, ox + 6, yBase + 20, 3, 2, '#2d1c15');
    px(ctx, ox + 11, yBase + 20, 3, 2, '#2d1c15');
  } else {
    const leftLegLift = opts.stepFrame === 1 ? -1 : 0;
    const rightLegLift = opts.stepFrame === 3 ? -1 : 0;
    px(ctx, ox + 6, yBase + 19 + leftLegLift, 3, 5, bottom);
    px(ctx, ox + 6, yBase + 24 + leftLegLift, 3, 2, '#261712');
    px(ctx, ox + 11, yBase + 19 + rightLegLift, 3, 5, bottomDark);
    px(ctx, ox + 11, yBase + 24 + rightLegLift, 3, 2, '#261712');
  }

  // Torso / Outfit
  px(ctx, ox + 5, yBase + 12, 10, 8, top);
  px(ctx, ox + 5, yBase + 18, 10, 2, topDark);

  if (avatar.outfitStyle === 'cardigan') {
    px(ctx, ox + 9, yBase + 13, 2, 7, '#f5e8da');
    px(ctx, ox + 8, yBase + 13, 1, 7, topDark);
    px(ctx, ox + 11, yBase + 13, 1, 7, topDark);
  } else if (avatar.outfitStyle === 'barista_apron') {
    px(ctx, ox + 6, yBase + 13, 8, 7, '#d9b99b');
    px(ctx, ox + 7, yBase + 13, 6, 1, '#b58d6b');
    px(ctx, ox + 8, yBase + 16, 4, 2, '#c89e78');
  } else if (avatar.outfitStyle === 'hoodie') {
    px(ctx, ox + 6, yBase + 12, 8, 2, topDark);
    px(ctx, ox + 7, yBase + 16, 6, 3, topLight);
    px(ctx, ox + 8, yBase + 13, 1, 3, '#f5e8da');
    px(ctx, ox + 11, yBase + 13, 1, 3, '#f5e8da');
  } else if (avatar.outfitStyle === 'turtleneck') {
    px(ctx, ox + 7, yBase + 11, 6, 2, topLight);
  } else if (avatar.outfitStyle === 'denim_jacket') {
    px(ctx, ox + 5, yBase + 12, 3, 7, '#34527a');
    px(ctx, ox + 12, yBase + 12, 3, 7, '#34527a');
    px(ctx, ox + 8, yBase + 12, 4, 7, '#f2e4d5');
  } else if (avatar.outfitStyle === 'flannel') {
    px(ctx, ox + 5, yBase + 14, 10, 1, topDark);
    px(ctx, ox + 5, yBase + 17, 10, 1, topDark);
    px(ctx, ox + 7, yBase + 12, 1, 8, topLight);
    px(ctx, ox + 12, yBase + 12, 1, 8, topLight);
  } else if (avatar.outfitStyle === 'blazer_vest') {
    px(ctx, ox + 6, yBase + 12, 8, 7, '#f5e8da');
    px(ctx, ox + 5, yBase + 12, 2, 7, topDark);
    px(ctx, ox + 13, yBase + 12, 2, 7, topDark);
    px(ctx, ox + 9, yBase + 13, 2, 5, top);
  } else {
    px(ctx, ox + 5, yBase + 18, 10, 2, topLight);
  }

  // Arms
  const armSwingL = opts.stepFrame === 1 ? 1 : opts.stepFrame === 3 ? -1 : 0;
  const armSwingR = -armSwingL;
  if (dir === 'left' || dir === 'right') {
    px(ctx, ox + 8, yBase + 13 + armSwingL, 3, 5, topDark);
    px(ctx, ox + 8, yBase + 18 + armSwingL, 3, 2, skin);
  } else {
    px(ctx, ox + 3, yBase + 13 + armSwingL, 2, 5, topDark);
    px(ctx, ox + 3, yBase + 18 + armSwingL, 2, 2, skin);
    px(ctx, ox + 15, yBase + 13 + armSwingR, 2, 5, topDark);
    px(ctx, ox + 15, yBase + 18 + armSwingR, 2, 2, skin);
  }

  // Scarf accessory (around neck, bold & clear)
  if (avatar.accessory === 'scarf') {
    px(ctx, ox + 4, yBase + 11, 12, 3, accColor);
    px(ctx, ox + 5, yBase + 11, 10, 1, accLight);
    px(ctx, ox + 11, yBase + 13, 3, 5, accDark);
    px(ctx, ox + 11, yBase + 17, 1, 1, accLight);
    px(ctx, ox + 13, yBase + 17, 1, 1, accLight);
  }

  // Head
  px(ctx, ox + 5, yBase + 3, 10, 9, skin);
  px(ctx, ox + 5, yBase + 11, 10, 1, skinShadow);

  // Face features (eyes + cheeks)
  const drawEye = (ex: number, ey: number, isRightEye: boolean) => {
    const blink = opts.stepFrame === 2;
    if (blink || (eyeStyle === 'wink' && isRightEye) || eyeStyle === 'sleepy') {
      px(ctx, ex, ey + 1, 2, 1, eyeColor);
    } else {
      px(ctx, ex, ey, 2, 2, eyeColor);
      if (eyeStyle === 'sparkle' || eyeStyle === 'bright') {
        px(ctx, ex, ey, 1, 1, '#ffffff');
      }
      if (eyeStyle === 'sparkle') {
        px(ctx, ex + 1, ey + 1, 1, 1, '#ffe6b5');
      }
    }
  };

  if (dir === 'down') {
    drawEye(ox + 7, yBase + 7, false);
    drawEye(ox + 11, yBase + 7, true);
    if (cheekStyle === 'rosy') {
      px(ctx, ox + 6, yBase + 9, 1, 1, '#e58e88');
      px(ctx, ox + 13, yBase + 9, 1, 1, '#e58e88');
    } else if (cheekStyle === 'freckles') {
      px(ctx, ox + 6, yBase + 9, 1, 1, '#a66544');
      px(ctx, ox + 8, yBase + 9, 1, 1, '#a66544');
      px(ctx, ox + 11, yBase + 9, 1, 1, '#a66544');
      px(ctx, ox + 13, yBase + 9, 1, 1, '#a66544');
    }
  } else if (dir === 'left') {
    drawEye(ox + 6, yBase + 7, false);
    if (cheekStyle === 'rosy') px(ctx, ox + 6, yBase + 9, 1, 1, '#e58e88');
  } else if (dir === 'right') {
    drawEye(ox + 12, yBase + 7, true);
    if (cheekStyle === 'rosy') px(ctx, ox + 13, yBase + 9, 1, 1, '#e58e88');
  }

  // Hair rendering
  px(ctx, ox + 5, yBase + 2, 10, 3, hair);
  px(ctx, ox + 6, yBase + 2, 8, 1, hairLight);
  if (dir === 'up') {
    px(ctx, ox + 5, yBase + 3, 10, 8, hairDark);
    px(ctx, ox + 6, yBase + 3, 8, 6, hair);
  } else if (dir === 'left') {
    px(ctx, ox + 8, yBase + 3, 7, 8, hair);
  } else if (dir === 'right') {
    px(ctx, ox + 5, yBase + 3, 7, 8, hair);
  } else {
    px(ctx, ox + 5, yBase + 4, 2, 3, hairDark);
    px(ctx, ox + 13, yBase + 4, 2, 3, hairDark);
    px(ctx, ox + 7, yBase + 4, 4, 1, hair);
  }

  if (avatar.hairStyle === 'soft_waves') {
    px(ctx, ox + 4, yBase + 4, 1, 7, hairDark);
    px(ctx, ox + 15, yBase + 4, 1, 7, hairDark);
  } else if (avatar.hairStyle === 'long_straight') {
    px(ctx, ox + 4, yBase + 4, 1, 11, hair);
    px(ctx, ox + 15, yBase + 4, 1, 11, hair);
  } else if (avatar.hairStyle === 'messy_bun') {
    px(ctx, ox + 8, yBase + 0, 4, 2, hairDark);
    px(ctx, ox + 9, yBase + 0, 2, 1, hairLight);
  } else if (avatar.hairStyle === 'curly_fluff') {
    px(ctx, ox + 4, yBase + 2, 2, 5, hair);
    px(ctx, ox + 14, yBase + 2, 2, 5, hair);
    px(ctx, ox + 7, yBase + 1, 6, 2, hairLight);
  } else if (avatar.hairStyle === 'bob_cut') {
    px(ctx, ox + 4, yBase + 4, 1, 5, hairDark);
    px(ctx, ox + 15, yBase + 4, 1, 5, hairDark);
  } else if (avatar.hairStyle === 'side_part') {
    if (dir === 'down') {
      px(ctx, ox + 6, yBase + 4, 6, 2, hair);
      px(ctx, ox + 6, yBase + 5, 3, 2, hairDark);
    }
  } else if (avatar.hairStyle === 'twin_tails') {
    px(ctx, ox + 3, yBase + 4, 2, 8, hairDark);
    px(ctx, ox + 15, yBase + 4, 2, 8, hairDark);
    px(ctx, ox + 4, yBase + 4, 1, 2, accColor);
    px(ctx, ox + 15, yBase + 4, 1, 2, accColor);
  } else if (avatar.hairStyle === 'ponytail') {
    px(ctx, ox + 8, yBase + 1, 4, 2, hairDark);
    if (dir === 'up' || dir === 'left' || dir === 'right') {
      const pxX = dir === 'left' ? ox + 14 : dir === 'right' ? ox + 4 : ox + 8;
      px(ctx, pxX, yBase + 4, 3, 7, hairDark);
    }
  }

  // Head / Face Accessories — drawn boldly & visibly!
  if (avatar.accessory === 'glasses' && dir !== 'up') {
    if (dir === 'down') {
      px(ctx, ox + 6, yBase + 7, 3, 2, '#2d1c15');
      px(ctx, ox + 11, yBase + 7, 3, 2, '#2d1c15');
      px(ctx, ox + 7, yBase + 7, 1, 1, '#d9f0ff');
      px(ctx, ox + 12, yBase + 7, 1, 1, '#d9f0ff');
      px(ctx, ox + 9, yBase + 7, 2, 1, '#d9a452');
    } else if (dir === 'left') {
      px(ctx, ox + 5, yBase + 7, 4, 2, '#2d1c15');
      px(ctx, ox + 6, yBase + 7, 2, 1, '#d9f0ff');
    } else if (dir === 'right') {
      px(ctx, ox + 11, yBase + 7, 4, 2, '#2d1c15');
      px(ctx, ox + 12, yBase + 7, 2, 1, '#d9f0ff');
    }
  } else if (avatar.accessory === 'sunglasses' && dir !== 'up') {
    if (dir === 'down') {
      px(ctx, ox + 5, yBase + 6, 4, 3, '#141824');
      px(ctx, ox + 11, yBase + 6, 4, 3, '#141824');
      px(ctx, ox + 9, yBase + 7, 2, 1, '#d9a452');
      px(ctx, ox + 6, yBase + 7, 1, 1, '#7ba7d4');
      px(ctx, ox + 12, yBase + 7, 1, 1, '#7ba7d4');
    } else if (dir === 'left') {
      px(ctx, ox + 5, yBase + 6, 4, 3, '#141824');
    } else if (dir === 'right') {
      px(ctx, ox + 11, yBase + 6, 4, 3, '#141824');
    }
  } else if (avatar.accessory === 'beret') {
    px(ctx, ox + 4, yBase + 1, 12, 2, accColor);
    px(ctx, ox + 6, yBase + 0, 8, 2, accLight);
    px(ctx, ox + 9, yBase + 0, 2, 1, accDark);
  } else if (avatar.accessory === 'beanie') {
    px(ctx, ox + 5, yBase + 0, 10, 3, accColor);
    px(ctx, ox + 4, yBase + 2, 12, 2, accDark);
    px(ctx, ox + 6, yBase + 3, 8, 1, accLight);
  } else if (avatar.accessory === 'cat_ears') {
    px(ctx, ox + 4, yBase + 0, 3, 3, '#261712');
    px(ctx, ox + 13, yBase + 0, 3, 3, '#261712');
    px(ctx, ox + 5, yBase + 1, 1, 2, accColor);
    px(ctx, ox + 14, yBase + 1, 1, 2, accColor);
  } else if (avatar.accessory === 'headphones') {
    px(ctx, ox + 4, yBase + 1, 12, 2, accColor);
    px(ctx, ox + 3, yBase + 4, 2, 5, '#1b2640');
    px(ctx, ox + 15, yBase + 4, 2, 5, '#1b2640');
    px(ctx, ox + 3, yBase + 5, 1, 3, accLight);
    px(ctx, ox + 16, yBase + 5, 1, 3, accLight);
  } else if (avatar.accessory === 'hair_bow') {
    px(ctx, ox + 12, yBase + 1, 4, 2, accColor);
    px(ctx, ox + 13, yBase + 2, 2, 2, accLight);
    px(ctx, ox + 13, yBase + 1, 2, 1, accDark);
  } else if (avatar.accessory === 'crown') {
    px(ctx, ox + 6, yBase + 0, 8, 2, '#f2b84b');
    px(ctx, ox + 6, yBase + 0, 2, 1, '#ffe49e');
    px(ctx, ox + 9, yBase + 0, 2, 1, '#fff5d6');
    px(ctx, ox + 12, yBase + 0, 2, 1, '#ffe49e');
    px(ctx, ox + 9, yBase + 1, 2, 1, '#e55c78');
  }

  // Held Coffee Mug
  if (opts.holdingCup) {
    const cupX = dir === 'left' ? ox + 3 : ox + 13;
    const cupY = yBase + 15;
    px(ctx, cupX, cupY, 4, 4, '#f5e8da');
    px(ctx, cupX + 1, cupY + 1, 2, 1, '#6f4228');
  }
}

/**
 * Generates an entire sprite sheet canvas for Phaser:
 * Columns 0..3: step frames (0=idle, 1=stepL, 2=blink, 3=stepR)
 * Rows 0..3: directions (0=down, 1=up, 2=left, 3=right)
 * Row 4: sitting poses (0=down, 1=up, 2=left, 3=right)
 */
export function buildAvatarSpriteSheet(avatar: AvatarConfig, holdingCup = false): HTMLCanvasElement {
  const { canvas, ctx } = createPixelCanvas(AVATAR_FRAME_W * 4, AVATAR_FRAME_H * 5);
  const dirs: Direction[] = ['down', 'up', 'left', 'right'];

  dirs.forEach((direction, row) => {
    ([0, 1, 2, 3] as const).forEach((stepFrame, col) => {
      drawAvatarFrame(ctx, avatar, {
        ox: col * AVATAR_FRAME_W,
        oy: row * AVATAR_FRAME_H,
        direction,
        stepFrame,
        sitting: false,
        holdingCup,
      });
    });
  });

  dirs.forEach((direction, col) => {
    drawAvatarFrame(ctx, avatar, {
      ox: col * AVATAR_FRAME_W,
      oy: 4 * AVATAR_FRAME_H,
      direction,
      stepFrame: 0,
      sitting: true,
      holdingCup,
    });
  });

  return canvas;
}
