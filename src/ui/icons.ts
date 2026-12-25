// Small icons drawn from bitmaps ('#' = filled pixel).
const icon = (rows: string[], scale = 2) => {
  const w = rows[0].length, h = rows.length;
  const px = rows.map((r, y) => [...r].map((c, x) => (c === '#' ? `<rect x="${x}" y="${y}" width="1" height="1"/>` : '')).join('')).join('');
  return `<svg class="icon" viewBox="0 0 ${w} ${h}" width="${w * scale}" height="${h * scale}" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">${px}</svg>`;
};
export const GEAR = icon(['....###....', '.##.###.##.', '.#########.', '..##...##..', '###.....###', '###.....###', '###.....###', '..##...##..', '.#########.', '.##.###.##.', '....###....']);
export const POWER = icon(['.....#.....', '..#..#..#..', '.##..#..##.', '.#...#...#.', '##...#...##', '##.......##', '##.......##', '.#.......#.', '.##.....##.', '..#######..', '....###....']);
export const UP = icon(['...#...', '..###..', '.#####.', '#######'], 3);
export const DOWN = icon(['#######', '.#####.', '..###..', '...#...'], 3);
/** Tuning fork, shown while nothing is sounding. */
export const FORK = icon(['##...##', '##...##', '##...##', '##...##', '##...##', '##...##', '##...##', '##...##', '.##.##.', '..###..', '...#...', '...#...', '...#...', '...#...', '..###..', '..###..'], 8);
