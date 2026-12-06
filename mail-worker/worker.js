// mail.kuka-soft.com — приём обращений с сайта Kuka Soft и пересылка в Telegram-группу через бота.
// Почта нигде не публикуется. Секреты (задаются один раз): TG_TOKEN — токен бота, TG_CHAT — id группы.
const ORIGINS = ['https://zoomerki.kuka-soft.com', 'https://kuka-soft.com'];
const GAMES = { chill: 'Zoomerki: Just Chillin\'', bed: 'Zoomerki: Stay in Bed', block: 'Zoomerki: Skate the Block', other: 'Другое' };
const MAX = 3000;

function cors(origin) {
  const ok = ORIGINS.includes(origin);
  return {
    'Access-Control-Allow-Origin': ok ? origin : ORIGINS[0],
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    Vary: 'Origin',
  };
}
const json = (body, status, headers) => new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const origin = req.headers.get('Origin') || '';
    const h = cors(origin);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    // сам адрес ведёт на форму на сайте
    if (req.method === 'GET') return Response.redirect('https://zoomerki.kuka-soft.com/contact.html', 302);
    if (req.method !== 'POST' || url.pathname !== '/send') return json({ ok: false }, 404, h);
    if (!ORIGINS.includes(origin)) return json({ ok: false, error: 'origin' }, 403, h);

    let data;
    try {
      data = await req.json();
    } catch {
      return json({ ok: false, error: 'bad' }, 400, h);
    }
    // ловушка для ботов: скрытое поле должно быть пустым
    if (data.website) return json({ ok: true }, 200, h);
    const text = String(data.message || '').trim().slice(0, MAX);
    if (text.length < 3) return json({ ok: false, error: 'empty' }, 400, h);
    const reply = String(data.reply || '').trim().slice(0, 200);
    const game = GAMES[data.game] || GAMES.other;
    const topic = String(data.topic || '').slice(0, 40);
    const lang = String(data.lang || '').slice(0, 5);

    const msg = [`✉️ Обращение с сайта`, `🎮 ${game}${topic ? ` · ${topic}` : ''}${lang ? ` · ${lang}` : ''}`, '', text, '', reply ? `↩️ Ответить: ${reply}` : '↩️ Без контакта для ответа'].join('\n');
    const r = await fetch(`https://api.telegram.org/bot${env.TG_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: env.TG_CHAT, text: msg, disable_web_page_preview: true }),
    });
    return json({ ok: r.ok }, r.ok ? 200 : 502, h);
  },
};
