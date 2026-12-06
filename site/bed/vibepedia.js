// Вайбпедия «Stay in Bed» на сайте: все предметы из data/vibepedia.json (собирается в проекте игры: node scripts/site-data.mjs)
(function () {
  const grid = document.querySelector('.vp-grid');
  const counter = document.querySelector('.vp-count');
  if (!grid) return;
  let data = null;
  let filter = 'all';

  const T = {
    vibe: { en: 'VIBE', ru: 'ВАЙБ', ko: '바이브', i: '✨' },
    anti: { en: 'CRINGE', ru: 'КРИНЖ', ko: '크린지', i: '💀' },
    phone: { en: 'PHONE CRINGE', ru: 'ТЕЛЕФОННЫЙ КРИНЖ', ko: '폰 크린지', i: '📵' },
    everywhere: { en: 'everywhere', ru: 'везде', ko: '어디서나' },
    count: {
      en: (v, c) => `${v} vibes · ${c} cringe`,
      ru: (v, c) => `${v} вайбов · ${c} кринжей`,
      ko: (v, c) => `바이브 ${v} · 크린지 ${c}`,
    },
  };
  const ORDER = { vibe: 0, anti: 1, phone: 2 };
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
