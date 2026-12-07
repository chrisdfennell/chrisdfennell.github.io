// GameLaunch's section plays like a game: 20 seconds to catch falling seeds.
import { umbel, rgb, BLOOM } from './pictures.js';

const LENGTH = 20000;

export const scale = g => Math.min(g.box.h, g.box.w * 1.2);
export const catcherY = g => g.box.y + g.box.h * 0.8;

export function newGame(now, box) {
  return { start: now, end: now + LENGTH, score: 0, seeds: [], px: box.x + box.w / 2, box, frame: 0, done: false };
}

// input: {x: pointer x or null, left, right}; rand returns 0..1.
export function stepGame(g, now, input, rand = Math.random) {
  if (now >= g.end) { g.done = true; return g; }
  const S = scale(g), b = g.box;
  if (input.left) g.px -= b.w * 0.023;
  else if (input.right) g.px += b.w * 0.023;
  else if (input.x !== null) g.px += (input.x - g.px) * 0.2;
  g.px = Math.max(b.x + b.w * 0.04, Math.min(b.x + b.w * 0.96, g.px));
  if (g.frame++ % 14 === 0) g.seeds.push({ x: b.x + b.w * (0.04 + rand() * 0.92), y: b.y - 10, v: S * (0.004 + rand() * 0.004), p: rand() * 6 });
  const cy = catcherY(g) - S * 0.02;
  g.seeds = g.seeds.filter(s => {
    s.y += s.v;
    s.x += Math.sin(now / 333 + s.p) * 0.8;
    if (Math.abs(s.x - g.px) < S * 0.09 && Math.abs(s.y - cy) < S * 0.04) { g.score++; return false; }
    return s.y < b.y + b.h + 10;
  });
  return g;
}

export function drawGame(ctx, g) {
  const S = scale(g);
  umbel(ctx, g.px, catcherY(g) + S * 0.05, S * 0.09, 'rgba(150,201,110,.9)', rgb(BLOOM), 1.4, 1.2);
  ctx.fillStyle = rgb(BLOOM);
  for (const s of g.seeds) { ctx.beginPath(); ctx.arc(s.x, s.y, 3.2, 0, 6.29); ctx.fill(); }
}
