// The logic of the page that needs no browser: geometry, sampling, and small decisions.
// Tested with `npm test`.

const RAD = Math.PI / 180;

// The flower head, the same geometry as make_brand.py's umbel(): seven stems fanning up from
// (cx, by), each ending in six rays. Returns the stem ends and the ray ends (where blooms sit).
export function umbelPoints(cx, by, h, bend = 0) {
  const stems = [];
  for (let i = 0; i < 7; i++) {
    const a = (-58 + 116 * i / 6) * RAD + bend;
    const len = h * (0.80 + 0.12 * Math.cos(a * 1.5));
    const ex = cx + Math.sin(a) * len, ey = by - Math.cos(a) * len;
    const rays = [];
    for (let j = 0; j < 6; j++) {
      const b = a + (-62 + 124 * j / 5) * RAD;
      rays.push([ex + Math.sin(b) * h * 0.17, ey - Math.cos(b) * h * 0.17]);
    }
    stems.push({ ex, ey, rays });
  }
  return stems;
}

// Every step-th pixel that is clearly drawn (alpha over 140), with its color.
export function pickPoints(rgba, w, h, step) {
  const pts = [];
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const i = (y * w + x) * 4;
      if (rgba[i + 3] > 140) pts.push([x, y, [rgba[i], rgba[i + 1], rgba[i + 2]]]);
    }
  }
  return pts;
}

// One target point per particle, spread evenly over the whole picture: shuffle (Fisher-Yates),
// then deal the points out in turn.
export function assignTargets(points, n, rand = Math.random) {
  const p = points.slice();
  for (let i = p.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  return Array.from({ length: n }, (_, i) => p[i % p.length]);
}

// The last section whose top is at or above probeY (sections may be taller than the window).
export function activeSection(tops, probeY) {
  let k = 0;
  for (let i = 0; i < tops.length; i++) if (tops[i] <= probeY) k = i;
  return k;
}

export function skyFor(hour) {
  if (hour >= 5 && hour < 8) return 'dawn';
  if (hour >= 8 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'dusk';
  return 'night';
}

// The visitor's "reduce motion" setting, unless the address asks otherwise (?motion=reduce|full).
export function motionMode(prefersReduced, search) {
  const forced = new URLSearchParams(search).get('motion');
  if (forced === 'reduce') return 'reduced';
  if (forced === 'full') return 'full';
  return prefersReduced ? 'reduced' : 'full';
}

export function particleCount(viewW) {
  return viewW >= 1800 ? 3600 : viewW >= 760 ? 2600 : 1200;
}
