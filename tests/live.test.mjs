import test from 'node:test';
import assert from 'node:assert/strict';
import { fillLiveNumbers } from '../js/live.js';

// Just enough of a document for live.js: elements found by selector, with text, hidden and data-repo.
function fakeDoc() {
  const make = (attrs = {}) => ({ textContent: '', hidden: true, children: [], dataset: {}, ...attrs,
    replaceChildren(...kids) { this.children = kids; } });
  const els = {
    '.n-pickets': make({ hidden: false }), '.n-dtm': make({ hidden: false }),
    '[data-live="pickets"]': make(), '[data-live="dtm"]': make(), '.dl': make(),
    '.dl-total': make({ hidden: false }), '.dl-top': make({ hidden: false }), '.dl-age': make({ hidden: false }), '.dl-garmin': make(),
  };
  const chips = [make({ dataset: { repo: 'Pickets' } }), make({ dataset: { repo: 'Skein' } }), make({ dataset: { repo: 'Nope' } })];
  return {
    els, chips,
    querySelector: s => els[s] || null,
    querySelectorAll: s => (s === '.n-dl' ? chips : []),
    createElement: () => make({ hidden: false }),
  };
}

const NOW = Date.parse('2026-12-06T21:00:00Z');
const STATS = {
  updated: '2026-12-06T18:00:00Z', total: 5297, garmin_installs: 2860, pickets_stars: 44, dtm_repos: 41,
  repos: { Pickets: 1764, Skein: 1272, LabbyTwo: 1328, lumina: 491, FS25_CourseCorrect: 15, Penumbra: 4 },
};
const ok = body => async () => ({ ok: true, json: async () => body });

test('fills every number from the stats file', async () => {
  const doc = fakeDoc();
  await fillLiveNumbers(doc, ok(STATS), NOW);
  const e = doc.els;
  assert.equal(e['.n-pickets'].textContent, '★ 44');
  assert.equal(e['.n-dtm'].textContent, '41');
  assert.equal(e['[data-live="pickets"]'].hidden, false);
  assert.equal(e['[data-live="dtm"]'].hidden, false);
  assert.equal(e['.dl'].hidden, false);
  assert.equal(e['.dl-total'].textContent, '5,297');
  assert.deepEqual(e['.dl-top'].children.map(li => li.textContent),
    ['Pickets — 1,764', 'LabbyTwo — 1,328', 'Skein — 1,272', 'lumina — 491', 'FS25_CourseCorrect — 15']);
  assert.equal(doc.chips[1].textContent, '1,272');
  assert.equal(doc.chips[1].hidden, false);
  assert.equal(doc.chips[2].hidden, true, 'a repo not in the file stays hidden');
  assert.equal(e['.dl-age'].textContent, 'updated 3 hours ago');
  assert.equal(e['.dl-garmin'].textContent, '2,860+ installs on the Garmin Connect IQ store');
  assert.equal(e['.dl-garmin'].hidden, false);
});

test('no Garmin line without the store number', async () => {
  const doc = fakeDoc();
  const { garmin_installs, ...rest } = STATS;
  await fillLiveNumbers(doc, ok(rest), NOW);
  assert.equal(doc.els['.dl-garmin'].hidden, true);
  assert.equal(doc.els['.dl'].hidden, false);
});

test('a fresh file says minutes', async () => {
  const doc = fakeDoc();
  await fillLiveNumbers(doc, ok({ ...STATS, updated: '2026-12-06T20:35:00Z' }), NOW);
  assert.equal(doc.els['.dl-age'].textContent, 'updated 25 minutes ago');
});

test('an old file says days', async () => {
  const doc = fakeDoc();
  await fillLiveNumbers(doc, ok({ ...STATS, updated: '2026-11-26T21:00:00Z' }), NOW);
  assert.equal(doc.els['.dl-age'].textContent, 'updated 10 days ago');
});

for (const [why, fetchFn] of [
  ['the request fails', async () => { throw new Error('offline'); }],
  ['the file is missing', async () => ({ ok: false, json: async () => ({}) })],
  ['the file is not JSON', async () => ({ ok: true, json: async () => { throw new SyntaxError('bad'); } })],
  ['the file has no numbers', ok({ message: 'nope' })],
  ['the file is null', ok(null)],
]) {
  test(`nothing shows when ${why}`, async () => {
    const doc = fakeDoc();
    await fillLiveNumbers(doc, fetchFn, NOW);
    for (const key of ['[data-live="pickets"]', '[data-live="dtm"]', '.dl', '.dl-garmin']) assert.equal(doc.els[key].hidden, true, key);
    assert.ok(doc.chips.every(c => c.hidden));
    for (const el of Object.values(doc.els)) assert.doesNotMatch(el.textContent, /…|undefined|NaN/);
  });
}
