// Connects the page to the blooms: scrolling picks the picture, the pointer is wind.
import { activeSection, motionMode, particleCount, skyFor } from './core.js';
import { createSeeds } from './seeds.js';
import { fillLiveNumbers, rollUp } from './live.js';
import { newGame, stepGame, drawGame } from './game.js';

const canvas = document.getElementById('seeds');
const secs = [...document.querySelectorAll('.sec')];
const navLinks = [...document.querySelectorAll('.bar nav a')];
const buds = [...document.querySelectorAll('.rail .bud')];
const grow = document.querySelector('.rail .grow');
const mode = motionMode(matchMedia('(prefers-reduced-motion: reduce)').matches, location.search);

// The picture's part of the window: the right side on a desktop, the top on a phone.
const boxFor = (W, H) => (W >= 760 ? { x: W * 0.46, y: 0, w: W * 0.52, h: H } : { x: 0, y: 56, w: W, h: Math.max(1, H * 0.45 - 56) });

await document.fonts.load('700 40px Rajdhani').catch(() => {});  // the FSS letters are drawn with it; a fallback font is fine
const seeds = createSeeds(canvas, { mode, count: particleCount(innerWidth), boxFor });

let current = -1;
function onScroll() {
  const k = activeSection(secs.map(s => s.offsetTop), scrollY + innerHeight * 0.45);
  const max = document.documentElement.scrollHeight - innerHeight;
  grow.setAttribute('y2', 10 + 280 * (max > 0 ? Math.min(1, scrollY / max) : 0));
  if (k === current) return;
  current = k;
  secs.forEach((s, i) => s.classList.toggle('on', i === k));
  buds.forEach((b, i) => b.classList.toggle('on', i <= k));
  const id = secs[k].id;
  navLinks.forEach(a => a.classList.toggle('on', a.hash === '#' + id || (['gamelaunch', 'bless-you', 'games'].includes(id) && a.hash === '#pawbulous')));
  seeds.show(secs[k].dataset.picture);
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => { seeds.resize(); onScroll(); });
onScroll();

// Wind: the mouse, or a finger dragging on a touch screen.
let lastX = null, lastY = null;
addEventListener('pointermove', e => {
  if (e.pointerType === 'touch' && e.pressure === 0) return;
  const vx = lastX === null ? 0 : e.clientX - lastX, vy = lastY === null ? 0 : e.clientY - lastY;
  lastX = e.clientX; lastY = e.clientY;
  seeds.setWind(e.clientX, e.clientY, vx, vy);
}, { passive: true });
const calm = () => { lastX = lastY = null; seeds.clearWind(); };
addEventListener('pointerup', e => { if (e.pointerType === 'touch') calm(); });
addEventListener('pointercancel', calm);  // a drag that became a scroll
document.documentElement.addEventListener('pointerleave', calm);

// No work while the tab is hidden.
document.addEventListener('visibilitychange', () => seeds.pause(document.hidden));

/* ---- the extras ---- */
const full = mode === 'full';
const toastEl = document.querySelector('.toast');
function toast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('on');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => toastEl.classList.remove('on'), 2600);
}

// The sky follows the visitor's clock; the switch previews the others.
const skyButtons = [...document.querySelectorAll('.sky button')];
let skyMode = 'auto';
const skyNow = () => (skyMode === 'auto' ? skyFor(new Date().getHours()) : skyMode);
seeds.setSky(skyNow());
setInterval(() => { if (skyMode === 'auto') seeds.setSky(skyNow()); }, 60000);
skyButtons.forEach(b => b.addEventListener('click', () => {
  skyMode = b.dataset.sky;
  skyButtons.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  seeds.setSky(skyNow());
  toast(skyMode === 'auto' ? `Auto: it's ${skyNow()} where you are` : `Previewing ${skyMode}`);
}));
document.querySelector('.sky').hidden = false;

// The numbers: downloads and stars from data/stats.json. The total counts up when Free is reached.
fillLiveNumbers(document).then(() => {
  const totalEl = document.querySelector('.dl-total');
  const total = Number(totalEl.textContent.replace(/,/g, ''));
  if (!full || !total) return;
  totalEl.textContent = '0';
  new IntersectionObserver((entries, obs) => {
    if (entries.some(e => e.isIntersecting)) { rollUp(totalEl, total); obs.disconnect(); }
  }, { threshold: 0.6 }).observe(totalEl);
});

if (full) {
  // Buttons and chips pull blooms into a ring around them.
  for (const el of document.querySelectorAll('.go, .chips a')) {
    el.addEventListener('pointerenter', () => {
      const r = el.getBoundingClientRect(), pad = innerWidth * 0.012;
      seeds.setMagnet({ x: r.left + r.width / 2, y: r.top + r.height / 2, rx: r.width / 2 + pad, ry: r.height / 2 + pad });
    });
    el.addEventListener('pointerleave', () => seeds.setMagnet(null));
  }
  addEventListener('scroll', () => seeds.setMagnet(null), { passive: true });

  // A click on empty space blows the blooms away; they drift back.
  addEventListener('click', e => {
    if (game || e.target.closest('a, button, .t')) return;
    seeds.blow(e.clientX, e.clientY);
  });

  // Typing "tractor" sends a small tractor across the bottom.
  let typed = '';
  addEventListener('keydown', e => {
    if (e.target.closest?.('input, textarea, [contenteditable]') || e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-7);
    if (typed === 'tractor' && seeds.driveTractor()) toast('Coming through!');
  });

  // GameLaunch plays like a game: 20 seconds of catching seeds.
  const play = document.querySelector('.play'), scoreEl = document.querySelector('.score');
  const keys = { left: false, right: false };
  let game = null, pointerX = null;
  play.hidden = matchMedia('(pointer: coarse)').matches;  // steered by mouse or arrow keys; a finger drag scrolls
  addEventListener('pointermove', e => { pointerX = e.clientX; }, { passive: true });
  addEventListener('keydown', e => {
    if (!game) return;
    if (e.key === 'ArrowLeft') keys.left = true;
    else if (e.key === 'ArrowRight') keys.right = true;
    else return;
    e.preventDefault();
  });
  addEventListener('keyup', e => { if (e.key === 'ArrowLeft') keys.left = false; if (e.key === 'ArrowRight') keys.right = false; });
  const endGame = () => {
    if (!game) return;
    const n = game.score;
    game = null;
    seeds.setOverlay(null); seeds.setDim(false); scoreEl.classList.remove('on');
    toast(n ? `${n} seeds. GameLaunch would give you XP for that.` : 'Next time!');
  };
  play.addEventListener('click', () => {
    const { W, H } = seeds.size();
    game = newGame(performance.now(), boxFor(W, H));
    scoreEl.classList.add('on');
    seeds.setDim(true);
    toast('Catch the falling seeds: mouse or ← →');
    seeds.setOverlay((ctx, now) => {
      if (!game) return;
      stepGame(game, now, { x: pointerX, ...keys });
      scoreEl.querySelector('.sc').textContent = game.score;
      scoreEl.querySelector('.tm').textContent = Math.max(0, (game.end - now) / 1000).toFixed(1) + ' s';
      if (game.done) endGame(); else drawGame(ctx, game);
    });
  });
  // Leaving the section ends the game.
  addEventListener('scroll', () => { if (game && secs[current].id !== 'gamelaunch') endGame(); }, { passive: true });
}

export { seeds, mode, secs };
