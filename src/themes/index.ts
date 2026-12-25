// Theme registry and cent meter renderer.
export interface MeterState { cents: number | null; tuned: boolean }
export interface Theme { id: string; name: string; drawMeter(ctx: CanvasRenderingContext2D, w: number, h: number, s: MeterState): void }

const C = { bg: '#222831', line: '#59606B', accent: '#76ABAE', text: '#EEEEEE' };
const MID = 62;
export const SEG_W = MID * 2 + 1, SEG_H = 26;
const FLAT = ['#..', '#..', '##.', '#.#', '##.'], SHARP = ['.#.#.', '#####', '.#.#.', '#####', '.#.#.'];

const pixel: Theme = {
  id: 'pixel', name: 'Pixel',
  /** Ruler from -50 to +50 cents, one tick every 5. One pixel is one cent. */
  drawMeter(ctx, w, h, s) {
    const rect = (color: string, x: number, y: number, rw: number, rh: number) => { ctx.fillStyle = color; ctx.fillRect(x, y, rw, rh); };
    const glyph = (rows: string[], x: number, y: number) => rows.forEach((r, j) => [...r].forEach((c, i) => { if (c === '#') rect(C.line, x + i, y + j, 1, 1); }));
    ctx.clearRect(0, 0, w, h);
    const base = h - 4;
    glyph(FLAT, 2, base - 5); glyph(SHARP, w - 6, base - 5);
    for (let c = -50; c <= 50; c += 5) {
      const tall = c === 0 ? 12 : c % 25 === 0 ? 8 : 4;
      rect(c === 0 ? C.text : C.line, MID + c, base - tall, 1, tall);
    }
    rect(s.tuned ? C.accent : C.line, MID - 5, base + 1, 11, 2); // the in-tune zone
    if (s.cents === null) return;
    const x = MID + Math.round(Math.max(-50, Math.min(50, s.cents)));
    ctx.fillStyle = C.accent; // dithered trail from centre to needle
    for (let px = Math.min(x, MID); px <= Math.max(x, MID); px++) for (let py = base - 4; py < base; py++) if ((px + py) % 2 === 0) ctx.fillRect(px, py, 1, 1);
    rect(s.tuned ? C.accent : C.text, x - 1, 2, 3, base - 2);
  },
};
export const THEMES: Record<string, Theme> = { pixel };
