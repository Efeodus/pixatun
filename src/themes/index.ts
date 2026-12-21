// Theme registry and cent meter renderer.
export interface MeterState { cents: number | null; tuned: boolean }
export interface Theme { id: string; name: string; drawMeter(ctx: CanvasRenderingContext2D, w: number, h: number, s: MeterState): void }

const C = { bg: '#222831', panel: '#31363F', accent: '#76ABAE', text: '#EEEEEE' };
const SEGS = 21, SW = 5, GAP = 1;

const pixel: Theme = {
  id: 'pixel', name: 'Pixel',
  drawMeter(ctx, w, h, s) {
    ctx.clearRect(0, 0, w, h);
    const needle = s.cents === null ? -1 : Math.round(Math.max(-50, Math.min(50, s.cents)) / 5) + 10;
    for (let i = 0; i < SEGS; i++) {
      const x = i * (SW + GAP), center = i === 10;
      const y = center ? 4 : (i % 5 === 0 ? 8 : 12), sh = center ? 28 : (i % 5 === 0 ? 20 : 12);
      ctx.fillStyle = C.bg; ctx.fillRect(x, y, SW, sh);
      if (needle < 0) continue;
      const between = i >= Math.min(10, needle) && i <= Math.max(10, needle);
      if (i === needle) {
        ctx.fillStyle = s.tuned ? C.accent : C.text; ctx.fillRect(x, y - 3, SW, sh + 6);
      } else if (between) {
        ctx.fillStyle = C.accent; // checker dither trail
        for (let py = 0; py < sh; py++) for (let px = 0; px < SW; px++) if ((px + py) % 2 === 0) ctx.fillRect(x + px, y + py, 1, 1);
      }
    }
    ctx.fillStyle = C.accent; // baseline
    ctx.fillRect(0, h - 2, w, 1);
  },
};
export const THEMES: Record<string, Theme> = { pixel };
export const SEG_W = SEGS * (SW + GAP) - GAP;
