// Connects the page to the blooms: scrolling picks the picture, the pointer is wind.
import { activeSection, motionMode, particleCount } from './core.js';
import { createSeeds } from './seeds.js';

const canvas = document.getElementById('seeds');
const secs = [...document.querySelectorAll('.sec')];
const navLinks = [...document.querySelectorAll('.bar nav a')];
const buds = [...document.querySelectorAll('.rail .bud')];
const grow = document.querySelector('.rail .grow');
const mode = motionMode(matchMedia('(prefers-reduced-motion: reduce)').matches, location.search);

// The picture's part of the window: the right side on a desktop, the top on a phone.
const boxFor = (W, H) => (W >= 760 ? { x: W * 0.46, y: 0, w: W * 0.52, h: H } : { x: 0, y: 56, w: W, h: H * 0.45 - 56 });

await document.fonts.load('700 40px Rajdhani');  // the FSS letters are drawn with it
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
  navLinks.forEach(a => a.classList.toggle('on', a.hash === '#' + id || (id === 'gamelaunch' && a.hash === '#pawbulous')));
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
document.addEventListener('pointerleave', calm);

// No work while the tab is hidden.
document.addEventListener('visibilitychange', () => seeds.pause(document.hidden));

export { seeds, mode, secs };
