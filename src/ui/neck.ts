// Headstock and strings behind the peg buttons. The canvas is drawn at half size and scaled up.
export const NECK_W = 280, NECK_H = 84;
export interface NeckState { midis: number[]; active: number; amp: number; tuned: Set<number>; time: number }

const NUT_Y = 44, PEG_Y = 28;
/** Distance between strings, in canvas pixels. */
export const stringStep = (count: number) => Math.min(36, Math.floor(264 / count));

export function drawNeck(ctx: CanvasRenderingContext2D, s: NeckState) {
  const n = s.midis.length, step = stringStep(n), mid = NECK_W / 2;
  const half = ((n - 1) / 2) * step + 10;
  const box = (h: number, y: number, height: number, color: string) => { ctx.fillStyle = color; ctx.fillRect(Math.round(mid - h), y, Math.round(h * 2), height); };
  ctx.clearRect(0, 0, NECK_W, NECK_H);
  // headstock, stepping in toward the nut
  box(half + 4, 0, 2, '#31363F'); box(half + 6, 2, 30, '#31363F');
  box(half + 4, 32, 4, '#31363F'); box(half + 2, 36, 4, '#31363F'); box(half, 40, 4, '#31363F');
  // fretboard
  box(half, NUT_Y, NECK_H - NUT_Y, '#1A1F26');
  box(half, 74, 2, '#59606B');
  box(half, NUT_Y, 3, '#EEEEEE');
  s.midis.forEach((m, i) => {
    const x = Math.round(mid + (i - (n - 1) / 2) * step), w = m < 36 ? 3 : m < 52 ? 2 : 1, on = i === s.active;
    ctx.fillStyle = s.tuned.has(i) ? '#76ABAE' : on ? '#EEEEEE' : '#8A9099';
    ctx.fillRect(x - (w >> 1), PEG_Y, w, NUT_Y - PEG_Y);
    for (let y = NUT_Y; y < NECK_H; y += 2) {
      const swing = on ? Math.round(s.amp * 5 * Math.sin((Math.PI * (y - NUT_Y)) / 76) * Math.sin(s.time * 0.07)) : 0;
      ctx.fillRect(x - (w >> 1) + swing, y, w, 2);
    }
  });
}
