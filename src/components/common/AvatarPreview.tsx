import { useEffect, useRef } from 'react';
import { AVATAR_FRAME_H, AVATAR_FRAME_W, drawAvatarFrame } from '../../game/pixelArt/avatarRenderer';
import type { AvatarConfig, Direction } from '../../types/cafe';

interface AvatarPreviewProps {
  avatar: AvatarConfig;
  size?: number;
  direction?: Direction;
  holdingCup?: boolean;
  className?: string;
}

export function AvatarPreview({
  avatar,
  size = 80,
  direction = 'down',
  holdingCup = false,
  className = '',
}: AvatarPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, AVATAR_FRAME_W, AVATAR_FRAME_H);
    drawAvatarFrame(ctx, avatar, {
      direction,
      stepFrame: 0,
      holdingCup,
    });
  }, [avatar, direction, holdingCup]);

  return (
    <canvas
      ref={canvasRef}
      width={AVATAR_FRAME_W}
      height={AVATAR_FRAME_H}
      style={{ width: size, height: Math.round((size * AVATAR_FRAME_H) / AVATAR_FRAME_W) }}
      className={`pixelated ${className}`}
    />
  );
}
