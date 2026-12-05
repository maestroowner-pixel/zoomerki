// Вайбпедия на сайте: все предметы игры из data/vibepedia.json (собирается scripts/site-data.mjs)
(function () {
  const grid = document.querySelector('.vp-grid');
  const counter = document.querySelector('.vp-count');
  if (!grid) return;
  let data = null;
  let filter = 'all';

  const EFFECT = {
    heal: { en: '+1 life', ru: '+1 жизнь', ko: '목숨 +1', i: '💖' },
    invuln: { en: 'Invincible', ru: 'Неуязвимость', ko: '무적', i: '🛡' },
    double: { en: 'Points ×2', ru: 'Очки ×2', ko: '점수 ×2', i: '🌶' },
    magnet: { en: 'Goes viral: pulls vibes', ru: 'Залетел в реки: притягивает', ko: '떡상: 끌어당김', i: '💡' },
    boost: { en: 'Every 5th — boost', ru: 'Каждая 5-я — буст', ko: '5개마다 부스트', i: '⚡' },
    friend: { en: 'Joins your run', ru: 'Бежит с тобой', ko: '같이 달린다', i: '🤝' },
  };
  const T = {
    vibe: { en: 'VIBE', ru: 'ВАЙБ', ko: '바이브' },
    cringe: { en: 'CRINGE', ru: 'КРИНЖ', ko: '크린지' },
    everywhere: { en: 'everywhere', ru: 'везде', ko: '어디서나' },
    pts: { en: 'pts', ru: 'очк.', ko: '점' },
    count: { en: (v, c) => `${v} vibes · ${c} cringe`, ru: (v, c) => `${v} вайбов · ${c} кринжей`, ko: (v, c) => `바이브 ${v} · 크린지 ${c}` },
  };
  const lang = () => document.documentElement.dataset.lang || 'en';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  function render() {
    if (!data) return;
    const L = lang();
    // сначала вайб, потом кринж
    const list = [...data.items.filter((i) => i.kind !== 'cringe'), ...data.items.filter((i) => i.kind === 'cringe')]
      .filter((it) => filter === 'all' || (filter === 'cringe') === (it.kind === 'cringe'));
    grid.innerHTML = list
      .map((it) => {
        const bad = it.kind === 'cringe';
        const where = it.levels ? it.levels.map((id) => data.levels[id][L]).join(', ') : T.everywhere[L];
        const eff = it.effect && EFFECT[it.effect];
        return `<article class="vp-card ${bad ? 'bad' : 'good'}">
          <div class="vp-art"><img src="img/sprites/${esc(it.sprite)}.png" alt="" loading="lazy"></div>
          <div class="vp-body">
            <div class="vp-tags"><span class="vp-kind">${bad ? '💀' : '✨'} ${T[bad ? 'cringe' : 'vibe'][L]}</span>${
              eff ? `<span class="vp-eff">${eff.i} ${esc(eff[L])}</span>` : ''
            }${it.points ? `<span class="vp-pts">+${it.points} ${T.pts[L]}</span>` : ''}</div>
            <h3>${esc(it.name[L])}</h3>
            <p>${esc(it.desc[L])}</p>
            <div class="vp-where">📍 ${esc(where)}</div>
          </div>
        </article>`;
      })
      .join('');
    const v = data.items.filter((i) => i.kind !== 'cringe').length;
    if (counter) counter.textContent = T.count[L](v, data.items.length - v);
  }

  document.querySelectorAll('.vp-filter button').forEach((b) =>
    b.addEventListener('click', () => {
      filter = b.dataset.f;
      document.querySelectorAll('.vp-filter button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      render();
    }),
  );
  // язык переключили — перерисовать
  new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['data-lang'] });

  fetch('data/vibepedia.json')
    .then((r) => r.json())
    .then((d) => {
      data = d;
      render();
    });
})();
