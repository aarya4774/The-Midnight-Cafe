export const PALETTE = {
  nightDeep: '#080c19',
  nightSky: '#0d142b',
  nightHorizon: '#162247',
  nightCloud: '#1e2f5e',
  brickDark: '#261816',
  brickMid: '#37221d',
  brickLight: '#492e26',
  woodDark: '#241510',
  woodMid: '#3d241b',
  woodWarm: '#5a3627',
  woodHighlight: '#7c4c36',
  woodTrim: '#986346',
  terraceDeck: '#35221b',
  terracePlank: '#493026',
  rugBase: '#6b322b',
  rugBorder: '#c98845',
  rugAccent: '#2b3b5e',
  creamLight: '#f6eadb',
  creamMid: '#e3cbb1',
  amberBright: '#ffd08a',
  amberWarm: '#f2a65a',
  amberDeep: '#c86d3b',
  leafDark: '#224234',
  leafMid: '#35664c',
  leafLight: '#589469',
  brass: '#d9a452',
  glassBlue: '#27436e',
  glassRain: '#7ba7d4',
};

export function createPixelCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

export function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

export function shadeHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (num & 255) + amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}
