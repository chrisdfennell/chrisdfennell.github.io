// The numbers that change: download counts and stars, read from data/stats.json, which a
// scheduled GitHub job rewrites every few hours. Anything missing stays hidden.

export const formatCount = n => Math.round(n).toLocaleString('en-US');

function age(updated, now) {
  const minutes = Math.max(0, Math.round((now - Date.parse(updated)) / 60000));
  if (minutes < 60) return `updated ${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `updated ${hours} hour${hours === 1 ? '' : 's'} ago`;
  return `updated ${Math.round(hours / 24)} days ago`;
}

export async function fillLiveNumbers(doc, fetchFn = fetch, now = Date.now()) {
  let s;
  try {
    const r = await fetchFn('data/stats.json', { cache: 'no-cache' });
    if (!r.ok) return;
    s = await r.json();
  } catch {
    return;
  }
  if (!s || typeof s !== 'object') return;
  const num = v => typeof v === 'number' && Number.isFinite(v);

  if (num(s.pickets_stars)) { doc.querySelector('.n-pickets').textContent = '★ ' + s.pickets_stars; doc.querySelector('[data-live="pickets"]').hidden = false; }
  if (num(s.dtm_repos)) { doc.querySelector('.n-dtm').textContent = String(s.dtm_repos); doc.querySelector('[data-live="dtm"]').hidden = false; }

  if (!num(s.total) || !s.repos || typeof s.repos !== 'object') return;
  const repos = Object.entries(s.repos).filter(([, n]) => num(n));
  doc.querySelector('.dl-total').textContent = formatCount(s.total);
  doc.querySelector('.dl-top').replaceChildren(...repos.sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, n]) => {
    const li = doc.createElement('li');
    li.textContent = `${name} — ${formatCount(n)}`;
    return li;
  }));
  if (s.updated && !Number.isNaN(Date.parse(s.updated))) doc.querySelector('.dl-age').textContent = age(s.updated, now);
  if (num(s.garmin_installs) && s.garmin_installs > 0) {
    const g = doc.querySelector('.dl-garmin');
    g.textContent = `${formatCount(s.garmin_installs)}+ installs on the Garmin Connect IQ store`;
    g.hidden = false;
  }
  for (const el of doc.querySelectorAll('.n-dl')) {
    const n = s.repos[el.dataset.repo];
    if (num(n)) { el.textContent = formatCount(n); el.hidden = false; }
  }
  doc.querySelector('.dl').hidden = false;
}

// Counts an element's number up from 0 when it first matters (the visitor reaches it).
export function rollUp(el, target, raf = requestAnimationFrame) {
  const t0 = performance.now();
  const tick = now => {
    const e = Math.min(1, (now - t0) / 1600);
    el.textContent = formatCount(target * (1 - Math.pow(1 - e, 3)));
    if (e < 1) raf(tick);
  };
  raf(tick);
}
