// The pictures the blooms form, one per section. Each draws into box = {x, y, w, h}, the part of
// the window the picture owns (the right side on a desktop, the top on a phone).
import { umbelPoints } from './core.js';

export const FROND = [150, 201, 110], BLOOM = [242, 201, 76], CREAM = [244, 240, 226];
export const rgb = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;

export function umbel(ctx, cx, by, h, stem, bloom, wScale = 1, dotScale = 1) {
  const stems = umbelPoints(cx, by, h);
  ctx.lineCap = 'round';
  ctx.strokeStyle = stem;
  for (const s of stems) {
    ctx.lineWidth = Math.max(1, h * 0.022) * wScale;
    ctx.beginPath(); ctx.moveTo(cx, by); ctx.lineTo(s.ex, s.ey); ctx.stroke();
    ctx.lineWidth = Math.max(0.7, h * 0.012) * wScale;
    for (const [fx, fy] of s.rays) { ctx.beginPath(); ctx.moveTo(s.ex, s.ey); ctx.lineTo(fx, fy); ctx.stroke(); }
  }
  ctx.fillStyle = bloom;
  const r = Math.max(1, h * 0.034) * dotScale;
  for (const s of stems) for (const [fx, fy] of s.rays) { ctx.beginPath(); ctx.arc(fx, fy, r, 0, 6.29); ctx.fill(); }
}

function tractor(ctx, x, g, s) {
  ctx.fillStyle = ctx.strokeStyle = rgb(FROND);
  ctx.lineWidth = s * 0.38;
  ctx.beginPath(); ctx.arc(x + s * 1.6, g - s * 1.6, s * 1.4, 0, 6.29); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + s * 5.6, g - s * 0.9, s * 0.72, 0, 6.29); ctx.stroke();
  ctx.fillRect(x + s * 1.6, g - s * 2.6, s * 4.6, s * 1.0);
  ctx.fillRect(x + s * 3.2, g - s * 3.3, s * 3.2, s * 0.9);
  ctx.lineWidth = s * 0.22;
  ctx.strokeRect(x + s * 0.9, g - s * 5.6, s * 2.2, s * 3.0);
  ctx.fillRect(x + s * 0.75, g - s * 5.85, s * 2.5, s * 0.35);
  ctx.fillRect(x + s * 5.2, g - s * 4.7, s * 0.28, s * 1.5);
  ctx.fillStyle = rgb(BLOOM);
  ctx.beginPath(); ctx.arc(x + s * 1.6, g - s * 1.6, s * 0.35, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(x + s * 5.6, g - s * 0.9, s * 0.2, 0, 6.29); ctx.fill();
}

const SEED_SPOTS = [[0.17, 0.42, 0.16], [0.46, 0.34, 0.12], [0.77, 0.45, 0.15], [0.27, 0.72, 0.13], [0.58, 0.66, 0.17],
                    [0.88, 0.75, 0.11], [0.4, 0.9, 0.09], [0.73, 0.94, 0.1], [0.08, 0.88, 0.08]];

const DRAW = {
  mark(ctx, b, S) { umbel(ctx, b.x + b.w * 0.5, b.y + b.h * 0.86, S * 0.47, rgb(FROND), rgb(BLOOM), 2.1, 1.8); },
  paw(ctx, b, S) {
    const cx = b.x + b.w * 0.5, cy = b.y + b.h * 0.56, s = S * 0.2;
    ctx.fillStyle = rgb(BLOOM);
    ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.55, s * 1.05, s * 0.85, 0, 0, 6.29); ctx.fill();
    for (const [x, y, r] of [[-1.25, -0.55, -0.35], [-0.45, -1.2, -0.1], [0.45, -1.2, 0.1], [1.25, -0.55, 0.35]]) {
      ctx.beginPath(); ctx.ellipse(cx + x * s, cy + y * s, s * 0.38, s * 0.5, r, 0, 6.29); ctx.fill();
    }
  },
  controller(ctx, b, S) {
    const cx = b.x + b.w * 0.5, cy = b.y + b.h * 0.55, s = S * 0.13;
    ctx.fillStyle = rgb(BLOOM);
    ctx.beginPath(); ctx.roundRect(cx - s * 2.4, cy - s * 1.1, s * 4.8, s * 2, s * 0.9); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx - s * 1.75, cy + s * 0.75, s * 0.95, s * 1.2, 0.45, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + s * 1.75, cy + s * 0.75, s * 0.95, s * 1.2, -0.45, 0, 6.29); ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';  // cut the d-pad and the buttons out
    ctx.fillRect(cx - s * 1.95, cy - s * 0.65, s * 0.32, s * 1.05);
    ctx.fillRect(cx - s * 2.32, cy - s * 0.28, s * 1.06, s * 0.32);
    for (const [x, y] of [[1.5, -0.5], [2.0, -0.05], [1.0, -0.05], [1.5, 0.4]]) {
      ctx.beginPath(); ctx.arc(cx + x * s, cy + y * s, s * 0.2, 0, 6.29); ctx.fill();
    }
    ctx.fillRect(cx - s * 0.5, cy - s * 0.35, s * 0.35, s * 0.14);
    ctx.fillRect(cx + s * 0.15, cy - s * 0.35, s * 0.35, s * 0.14);
    ctx.globalCompositeOperation = 'source-over';
  },
  // No Bucks Given: a round, fed-up bush on two little legs.
  bush(ctx, b, S) {
    const cx = b.x + b.w * 0.5, cy = b.y + b.h * 0.52, s = S * 0.13;
    ctx.fillStyle = rgb(FROND);
    for (const [x, y, r] of [[0, 0, 1.9], [-1.5, 0.5, 1.2], [1.5, 0.5, 1.2], [-1.1, -1.2, 1.1], [1.1, -1.2, 1.1], [0, -1.8, 1.0], [-2.1, -0.4, 0.8], [2.1, -0.4, 0.8]]) {
      ctx.beginPath(); ctx.arc(cx + x * s, cy + y * s, r * s, 0, 6.29); ctx.fill();
    }
    ctx.fillRect(cx - s * 0.75, cy + s * 1.6, s * 0.3, s * 1.1);
    ctx.fillRect(cx + s * 0.45, cy + s * 1.6, s * 0.3, s * 1.1);
    ctx.fillStyle = rgb(BLOOM);
    for (const x of [-0.65, 0.65]) { ctx.beginPath(); ctx.arc(cx + x * s, cy - s * 0.2, s * 0.42, 0, 6.29); ctx.fill(); }
    ctx.strokeStyle = rgb(CREAM); ctx.lineWidth = s * 0.22; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - s * 1.15, cy - s * 0.95); ctx.lineTo(cx - s * 0.25, cy - s * 0.6); ctx.stroke();   // the brows: had enough
    ctx.beginPath(); ctx.moveTo(cx + s * 1.15, cy - s * 0.95); ctx.lineTo(cx + s * 0.25, cy - s * 0.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - s * 0.5, cy + s * 0.75); ctx.lineTo(cx + s * 0.5, cy + s * 0.75); ctx.stroke();
  },
  tractor(ctx, b, S) { const s = S * 0.1; tractor(ctx, b.x + b.w * 0.5 - s * 3.25, b.y + b.h * 0.82, s); },
  seeds(ctx, b, S) {
    SEED_SPOTS.forEach(([x, y, h], i) =>
      umbel(ctx, b.x + b.w * x, b.y + b.h * y, S * h, rgb(FROND), rgb(i % 3 ? CREAM : BLOOM), 2.2, 1.9));
  },
  badge(ctx, b, S) {
    const cx = b.x + b.w * 0.5, cy = b.y + b.h * 0.5, r = S * 0.32;
    ctx.strokeStyle = rgb(FROND); ctx.lineWidth = S * 0.012;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.29); ctx.stroke();
    umbel(ctx, cx, cy + r * 0.31, r * 0.77, rgb(FROND), rgb(BLOOM), 1.9, 1.7);
    ctx.fillStyle = ctx.strokeStyle = rgb(CREAM);
    ctx.lineWidth = r * 0.01;
    ctx.font = `700 ${r * 0.4}px Rajdhani`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('F S S', cx, cy + r * 0.33); ctx.strokeText('F S S', cx, cy + r * 0.33);
  },
  // The easter egg's small tractor, at the bottom left of the whole window; it is moved sideways while it drives.
  tinyTractor(ctx, b, S) { tractor(ctx, b.x, b.y + b.h * 0.97, S * 0.045); },
};

export const PICTURES = Object.keys(DRAW);

export function drawPicture(name, ctx, box) {
  DRAW[name](ctx, box, Math.min(box.h, box.w * 1.2));
}
