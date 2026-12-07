import test from 'node:test';
import assert from 'node:assert/strict';
import { umbelPoints, pickPoints, assignTargets, activeSection, skyFor, motionMode, particleCount } from '../js/core.js';

test('umbel geometry matches make_brand', () => {
  const stems = umbelPoints(0, 0, 100);
  assert.equal(stems.length, 7);
  assert.equal(stems.flatMap(s => s.rays).length, 42);
  const a = -58 * Math.PI / 180, L = 100 * (0.80 + 0.12 * Math.cos(1.5 * a));
  assert.ok(Math.abs(stems[0].ex - Math.sin(a) * L) < 1e-9);
  assert.ok(Math.abs(stems[0].ey + Math.cos(a) * L) < 1e-9);
});

test('pickPoints keeps opaque pixels with their color', () => {
  const w = 4, h = 2, rgba = new Uint8ClampedArray(w * h * 4);
  rgba.set([10, 20, 30, 255], (1 * w + 2) * 4);  // x=2, y=1, opaque
  rgba.set([99, 99, 99, 100], (0 * w + 0) * 4);  // too faint
  assert.deepEqual(pickPoints(rgba, w, h, 1), [[2, 1, [10, 20, 30]]]);
});

test('assignTargets covers a thin bar', () => {
  // Points arrive row by row, so a bar near the bottom is the tail of the list. The old fixed
  // stride (i * 7919 % length) walked the list in order for some lengths and never reached
  // it: that is how the F in "FSS" lost its middle bar. 7,000 + 918 = 7,918 points.
  const pts = [];
  for (let i = 0; i < 7000; i++) pts.push([i % 100, i / 100 | 0, [0, 0, 0]]);
  for (let x = 0; x < 918; x++) pts.push([x, 100, [0, 0, 0]]);
  let seed = 1;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const targets = assignTargets(pts, 2600, rand);
  assert.equal(targets.length, 2600);
  assert.ok(targets.filter(t => t[1] === 100).length >= 150, 'the bar gets its share (about 300)');
});

test('assignTargets with fewer points than particles', () => {
  const pts = [[1, 1, [0, 0, 0]], [2, 2, [0, 0, 0]], [3, 3, [0, 0, 0]]];
  const targets = assignTargets(pts, 10);
  assert.equal(targets.length, 10);
  assert.ok(targets.every(t => pts.includes(t)));
});

test('activeSection uses the real section tops', () => {
  const tops = [0, 800, 1900, 2700];  // the second section is taller than the window
  assert.equal(activeSection(tops, 0), 0);
  assert.equal(activeSection(tops, 799), 0);
  assert.equal(activeSection(tops, 800), 1);
  assert.equal(activeSection(tops, 1800), 1);
  assert.equal(activeSection(tops, 5000), 3);
  assert.equal(activeSection(tops, -10), 0);
});

test('skyFor', () => {
  const want = { 4: 'night', 5: 'dawn', 7: 'dawn', 8: 'day', 16: 'day', 17: 'dusk', 19: 'dusk', 20: 'night', 0: 'night' };
  for (const [hour, sky] of Object.entries(want)) assert.equal(skyFor(+hour), sky, `hour ${hour}`);
});

test('motion mode', () => {
  assert.equal(motionMode(true, ''), 'reduced');
  assert.equal(motionMode(false, '?motion=reduce'), 'reduced');
  assert.equal(motionMode(true, '?motion=full'), 'full');
  assert.equal(motionMode(false, ''), 'full');
});

test('particleCount', () => {
  assert.equal(particleCount(1440), 2600);
  assert.equal(particleCount(759), 1200);
  assert.equal(particleCount(2535), 3600);  // very wide screens get more blooms, so the pictures stay full
});
