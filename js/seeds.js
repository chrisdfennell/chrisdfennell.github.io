// The blooms: about 2,600 particles behind the page that gather into each section's picture.
// The mouse (or a dragging finger) is wind. Everything here draws on one fixed canvas.
import { pickPoints, assignTargets } from './core.js';
import { drawPicture, rgb, FROND, BLOOM } from './pictures.js';

const SKIES = {
  dawn: { top: [38, 40, 52], glow: [240, 150, 90], ga: 0.22, gy: 0.95 },
  day: { top: [22, 46, 36], glow: [242, 220, 140], ga: 0.16, gy: 0.05 },
  dusk: { top: [30, 22, 40], glow: [235, 110, 80], ga: 0.24, gy: 0.9 },
  night: { top: [8, 14, 16], glow: [90, 120, 160], ga: 0.08, gy: 0.1 },
};
const clamp = (v, m) => Math.max(-m, Math.min(m, v));

// boxFor(W, H) -> the picture area; mode 'full' or 'reduced'.
export function createSeeds(canvas, { mode, count, boxFor }) {
  const ctx = canvas.getContext('2d');
  const full = mode === 'full';
  let W = 0, H = 0, aimed = { W: 0, H: 0 }, P = [], cache = {}, current = null, running = false, paused = false;
  let wind = { x: -1e4, y: -1e4, vx: 0, vy: 0 }, magnet = null, drive = null, tinyT = null, lastOff = null, dim = false, overlay = null;
  let skyName = 'night', fade = 1;
  const sky = { top: [...SKIES.night.top], glow: [...SKIES.night.glow], ga: SKIES.night.ga, gy: SKIES.night.gy };
  const flies = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random(), p: Math.random() * 6.28, s: 0.3 + Math.random() * 0.7 }));
  const intro = { on: full, t: 0 };
  let slow = 0, frames = 0, last = performance.now(), thinned = false, cost = 0;

  function targetsFor(name) {
    if (!cache[name]) {
      const off = document.createElement('canvas');
      off.width = W; off.height = H;
      const o = off.getContext('2d');
      drawPicture(name, o, name === 'tinyTractor' ? { x: 0, y: 0, w: W, h: H } : boxFor(W, H));
      cache[name] = pickPoints(o.getImageData(0, 0, W, H).data, W, H, Math.max(2, Math.round(W / 440)));
    }
    return cache[name];
  }

  function base() { const b = boxFor(W, H); return [b.x + b.w * 0.5, b.y + b.h * 0.86]; }

  function aim(name, burst) {
    const t = assignTargets(targetsFor(name), P.length);
    const by = base()[1];
    P.forEach((p, i) => {
      p.hx = t[i][0] + (Math.random() - 0.5) * 1.4; p.hy = t[i][1] + (Math.random() - 0.5) * 1.4; p.tc = t[i][2];
      // In the opening the low points arrive first, so the plant grows upward.
      p.delay = intro.on ? (by - p.hy) / H * 95 + Math.random() * 8 : Math.random() * 14;
      if (burst && full) { const a = Math.random() * 6.28, v = 1 + Math.random() * 6; p.vx += Math.cos(a) * v - 3; p.vy += Math.sin(a) * v - 1.5; }
      if (!full) { p.x = p.hx; p.y = p.hy; p.c = [...p.tc]; }
    });
  }

  function resize() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!P.length) {
      const [bx, by] = base();
      const grow = Math.min(2, Math.max(1, W / 1300));  // bigger blooms on big screens
      P = Array.from({ length: count }, () => ({ x: bx, y: by, vx: 0, vy: 0, c: [...FROND], tc: FROND, s: (0.7 + Math.random() * 1.1) * grow, delay: 0, hx: bx, hy: by }));
    }
    // A phone's toolbar showing or hiding changes only the height a little: keep the picture where it is.
    if (W !== aimed.W || Math.abs(H - aimed.H) >= 150) {
      cache = {}; aimed = { W, H };
      if (current) aim(current, false);
    }
    wake();
  }

  function drawSky(t) {
    const S = SKIES[skyName], k = full ? 0.03 : 1;
    for (const key of ['top', 'glow']) for (let c = 0; c < 3; c++) sky[key][c] += (S[key][c] - sky[key][c]) * k;
    sky.ga += (S.ga - sky.ga) * k; sky.gy += (S.gy - sky.gy) * k;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, rgb(sky.top)); g.addColorStop(1, '#0E1C16');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const b = boxFor(W, H), cx = b.x + b.w * 0.5;
    const rg = ctx.createRadialGradient(cx, H * sky.gy, 0, cx, H * sky.gy, H * 0.9);
    rg.addColorStop(0, `rgba(${sky.glow.map(v => v | 0)},${sky.ga})`); rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    if (skyName === 'night') for (const f of flies) {
      if (full) { f.x += Math.sin(t * 0.3 + f.p) * 0.0006; f.y += Math.cos(t * 0.25 + f.p) * 0.0005; }
      const a = full ? (0.5 + 0.5 * Math.sin(t * 2 + f.p)) * 0.8 : 0.5;
      ctx.fillStyle = `rgba(242,230,120,${a * f.s})`; ctx.beginPath(); ctx.arc(f.x * W, f.y * H, 1.6 + f.s, 0, 6.29); ctx.fill();
      ctx.fillStyle = `rgba(242,230,120,${a * 0.12})`; ctx.beginPath(); ctx.arc(f.x * W, f.y * H, 7 * f.s, 0, 6.29); ctx.fill();
    }
  }

  function step(now) {
    const t = now / 1000, dt = now - last; last = now;
    // The device is too slow (drawing a frame costs over 12 ms, most of 120 frames): keep 60 % of
    // the particles. Time between frames is not used: a browser slows that for windows in the back.
    if (full && !thinned) { frames++; if (cost > 12) slow++; if (frames >= 120) { if (slow > 90) { P.length = Math.round(P.length * 0.6); thinned = true; } frames = slow = 0; } }
    drawSky(t);

    if (intro.on && intro.t >= 0) {  // the opening: one seed falls to the base of the plant
      const [bx, by] = base();
      intro.t += dt / 1000;
      const e = Math.min(1, intro.t / 1.1), y = -20 + (by + 20) * e * e;
      ctx.fillStyle = rgb(BLOOM); ctx.beginPath(); ctx.arc(bx, y, 4, 0, 6.29); ctx.fill();
      ctx.fillStyle = 'rgba(242,201,76,.2)'; ctx.beginPath(); ctx.arc(bx, y, 14, 0, 6.29); ctx.fill();
      if (e < 1) { if (overlay) overlay(ctx, now); return; }
      for (const p of P) { p.x = bx + (Math.random() - 0.5) * 6; p.y = by; p.vx = (Math.random() - 0.5) * 3; p.vy = -Math.random() * 2; }
      intro.t = -1;
      setTimeout(() => { intro.on = false; }, 2500);
    }

    let off = null;
    if (drive) { const u = (now - drive) / 5200; if (u > 1) drive = null; else off = -W * 0.15 + u * W * 1.3; }
    const tiny = off !== null ? tinyT : null;
    const ride = off !== null && lastOff !== null ? off - lastOff : 0;  // the tractor's move this frame
    lastOff = off;
    const R = W * 0.085;
    let mi = 0;
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      let tx = p.hx, ty = p.hy, tc = p.tc;
      if (tiny && i < 520) { const q = tiny[i]; tx = q[0] + off; ty = q[1]; tc = q[2]; p.x += ride; }  // ride along, so they settle instead of trailing
      else if (magnet && i % 5 === 0 && mi < 420) { const a = mi / 420 * 6.283 + t * 0.6; tx = magnet.x + Math.cos(a) * magnet.rx; ty = magnet.y + Math.sin(a) * magnet.ry; mi++; }
      if (p.delay > 0) p.delay--;
      const k = p.delay > 0 ? 0.003 : 0.013;
      let ax = (tx - p.x) * k + Math.sin(t * 0.9 + ty * 0.02) * 0.03, ay = (ty - p.y) * k;
      const dx = p.x - wind.x, dy = p.y - wind.y, d = Math.hypot(dx, dy) || 1;
      if (d < R && !dim) { const q = 1 - d / R; ax += dx / d * q * 1.5 + wind.vx * q * 0.09; ay += dy / d * q * 1.5 + wind.vy * q * 0.09; }
      p.vx = (p.vx + ax) * 0.88; p.vy = (p.vy + ay) * 0.88; p.x += p.vx; p.y += p.vy;
      for (let c = 0; c < 3; c++) p.c[c] += (tc[c] - p.c[c]) * 0.05;
      const sp = Math.min(1, Math.hypot(p.vx, p.vy) / 6);
      ctx.globalAlpha = (dim ? 0.22 : 0.75) + 0.25 * sp;
      ctx.fillStyle = ctx.strokeStyle = rgb(p.c);
      if (sp > 0.35) { ctx.lineWidth = p.s * 1.4; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 1.6, p.y - p.vy * 1.6); ctx.stroke(); }
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 6.29); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    wind.vx *= 0.8; wind.vy *= 0.8;
    if (overlay) overlay(ctx, now);
  }

  // Reduced motion: the picture is drawn in place, fading in; nothing flies.
  function still(now) {
    drawSky(now / 1000);
    fade = Math.min(1, fade + 0.08);
    ctx.globalAlpha = fade;
    for (const p of P) { ctx.fillStyle = rgb(p.c); ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 6.29); ctx.fill(); }
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    if (paused) { running = false; return; }
    const c0 = performance.now();
    if (full) step(now); else still(now);
    cost = performance.now() - c0;
    if (full || fade < 1) requestAnimationFrame(loop); else running = false;
  }
  function wake() { if (!running && !paused && W) { running = true; last = performance.now(); requestAnimationFrame(loop); } }

  resize();
  return {
    show(name, burst = true) { if (name === current) return; current = name; aim(name, burst && !intro.on); fade = 0; wake(); },
    setWind(x, y, vx, vy) { const fresh = wind.x < -1e3; wind = { x, y, vx: fresh ? 0 : clamp(vx, 30), vy: fresh ? 0 : clamp(vy, 30) }; },
    clearWind() { wind = { x: -1e4, y: -1e4, vx: 0, vy: 0 }; },
    blow(x, y) {
      if (!full) return;
      const R = W * 0.16;
      for (const p of P) { const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy) || 1;
        if (d < R) { const q = 1 - d / R; p.vx += dx / d * q * 22 + (Math.random() - 0.5) * 4; p.vy += dy / d * q * 22 - 6 * q; p.delay = 40 + Math.random() * 80; } }
    },
    setMagnet(m) { magnet = full ? m : null; },
    driveTractor() {
      if (!full || drive) return false;
      tinyT = assignTargets(targetsFor('tinyTractor'), 520);  // spread over the whole tractor, not its top rows
      drive = performance.now(); lastOff = null;
      return true;
    },
    setSky(name) { skyName = name; fade = Math.min(fade, 0.99); wake(); },
    setDim(on) { dim = on; },
    setOverlay(fn) { overlay = fn; },
    pause(on) { paused = on; if (!on) wake(); },
    resize,
    size: () => ({ W, H }),
  };
}
