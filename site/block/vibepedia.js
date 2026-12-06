// Вайбпедия «Skate the Block» на сайте: предметы, Школа трюков и Трюк-лист из data/vibepedia.json
// (собирается в проекте игры: node scripts/site-data.mjs)
(function () {
  const grid = document.querySelector('.vp-grid');
  const guide = document.querySelector('.vp-guide');
  const tl = document.querySelector('.vp-tl');
  const counter = document.querySelector('.vp-count');
  const tlTotal = document.querySelector('.vp-tl-total');
  if (!grid) return;
  let data = null;
  let filter = 'all';

  const T = {
    vibe: { en: 'VIBE', ru: 'ВАЙБ', ko: '바이브', i: '✨' },
    ground: { en: 'CRINGE ON THE GROUND', ru: 'КРИНЖ НА АСФАЛЬТЕ', ko: '바닥 크린지', i: '💀' },
    air: { en: 'CRINGE IN THE AIR', ru: 'КРИНЖ В ВОЗДУХЕ', ko: '공중 크린지', i: '🕊' },
    everywhere: { en: 'everywhere', ru: 'везде', ko: '어디서나' },
    pts: { en: 'points', ru: 'очки', ko: '점수' },
    count: {
      en: (v, c) => `${v} vibes · ${c} cringe`,
      ru: (v, c) => `${v} вайбов · ${c} кринжей`,
      ko: (v, c) => `바이브 ${v} · 크린지 ${c}`,
    },
    total: {
      en: (n, c) => `${n} tasks · 🥫 ${c} cans in total.`,
      ru: (n, c) => `${n} заданий · всего 🥫 ${c} банок.`,
      ko: (n, c) => `과제 ${n}개 · 총 🥫 ${c}캔.`,
    },
  };
  // картинка героя к карточке Школы трюков
  const POSE = { grind: 'pinky-grind', set: 'mint-air', ramp: 'pinky-freestyle', duck: 'mint-ride', grab: 'pinky-air', bigAir: 'mint-freestyle' };
  const ORDER = { vibe: 0, ground: 1, air: 2 };
  const lang = () => document.documentElement.dataset.lang || 'en';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  function render() {
    if (!data) return;
    const L = lang();
    const locName = Object.fromEntries(data.locations.map((l) => [l.id, l.name[L]]));
    const list = [...data.items].sort((a, b) => ORDER[a.kind] - ORDER[b.kind]).filter((it) => filter === 'all' || it.kind === filter);
    grid.innerHTML = list
      .map((it) => {
        const bad = it.kind !== 'vibe';
        const where = it.locs ? it.locs.map((id) => locName[id]).join(', ') : T.everywhere[L];
        const jokes = it.jokes[L].map((j) => `<p><i>${esc(j)}</i></p>`).join('');
        return `<article class="vp-card ${bad ? 'bad' : 'good'}">
          <div class="vp-art"><img src="img/sprites/${esc(it.id)}.png" alt="" loading="lazy"></div>
          <div class="vp-body">
            <div class="vp-tags"><span class="vp-kind">${T[it.kind].i} ${T[it.kind][L]}</span></div>
            <h3>${esc(it.name[L])}</h3>
            <p><b>${esc(it.effect[L])}</b></p>
            ${jokes}
            <div class="vp-where">📍 ${esc(where)}</div>
          </div>
        </article>`;
      })
      .join('');
    const v = data.items.filter((i) => i.kind === 'vibe').length;
    if (counter) counter.textContent = T.count[L](v, data.items.length - v);

    if (guide)
      guide.innerHTML = data.guide
        .map((g, i) => {
          const [name, how, tip] = g.text[L];
          const pose = POSE[g.id] ?? (i % 2 ? 'mint-air' : 'pinky-air');
          return `<article class="vp-card good">
            <div class="vp-art"><img src="img/sprites/${pose}.png" alt="" loading="lazy"></div>
            <div class="vp-body">
              <div class="vp-tags"><span class="vp-kind">${T.pts[L]}: ${esc(g.pts)}</span></div>
              <h3>${esc(name)}</h3>
              <p><b>${esc(how)}</b></p>
              <p>${esc(tip)}</p>
            </div>
          </article>`;
        })
        .join('');
    if (tl) {
      tl.innerHTML = data.tricklist.map((x) => `<li><b>${esc(x.name[L])}</b><small>+${x.cans} 🥫</small></li>`).join('');
      if (tlTotal) tlTotal.textContent = T.total[L](data.tricklist.length, data.tricklist.reduce((a, x) => a + x.cans, 0));
    }
  }

  document.querySelectorAll('.vp-filter button').forEach((b) =>
    b.addEventListener('click', () => {
      filter = b.dataset.f;
      document.querySelectorAll('.vp-filter button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      render();
    }),
  );
  new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['data-lang'] });

  fetch('data/vibepedia.json')
    .then((r) => r.json())
    .then((d) => {
      data = d;
      render();
    });
})();
