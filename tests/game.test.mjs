import test from 'node:test';
import assert from 'node:assert/strict';
import { newGame, stepGame, catcherY, scale } from '../js/game.js';

const BOX = { x: 700, y: 0, w: 800, h: 900 };
const idle = { x: null, left: false, right: false };
const never = () => 0.99;

test('a seed right above the catcher is caught', () => {
  const g = newGame(0, BOX);
  const seed = { x: g.px, y: catcherY(g) - scale(g) * 0.02, v: 0, p: 0 };
  g.seeds.push(seed);
  const after = stepGame(g, 16, idle, never);
  assert.equal(after.score, 1);
  assert.ok(!after.seeds.includes(seed), 'the caught seed is gone');
});

test('a seed far from the catcher is not caught', () => {
  const g = newGame(0, BOX);
  g.seeds.push({ x: g.px + scale(g) * 0.5, y: catcherY(g), v: 0, p: 0 });
  assert.equal(stepGame(g, 16, idle, never).score, 0);
});

test('the game ends after 20 seconds', () => {
  const g = newGame(1000, BOX);
  assert.equal(stepGame(g, 20999, idle, never).done, false);
  assert.equal(stepGame(g, 21000, idle, never).done, true);
});

test('arrow keys move the catcher, and it stays inside the picture', () => {
  const g = newGame(0, BOX);
  const start = g.px;
  stepGame(g, 16, { x: null, left: false, right: true }, never);
  assert.ok(g.px > start);
  for (let i = 0; i < 500; i++) stepGame(g, 16 + i, { x: null, left: false, right: true }, never);
  assert.ok(g.px <= BOX.x + BOX.w);
  for (let i = 0; i < 1000; i++) stepGame(g, 600 + i, { x: null, left: true, right: false }, never);
  assert.ok(g.px >= BOX.x);
});

test('seeds keep falling in', () => {
  const g = newGame(0, BOX);
  for (let i = 0; i < 60; i++) stepGame(g, i * 16, idle, () => 0.5);
  assert.ok(g.seeds.length >= 3);
});
