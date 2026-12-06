// Загрузка стикеров в Telegram: создаёт набор «Zoomerki» (t.me/addstickers/zoomerki_by_Zoomerki_Bot) от бота @Zoomerki_Bot.
//   node scripts/tg-stickers.mjs <id владельца>          — создать набор из docs/telegram/stickers (stickers.json)
//   node scripts/tg-stickers.mjs <id> --add 24-new.png 😀 — добавить один стикер в готовый набор
//   SET=en|clean node scripts/tg-stickers.mjs <id> …      — английский набор / без подписей (по умолчанию — русский «Zoomerki»)
// Владелец набора — пользователь (так требует Telegram), его имя в наборе не показывается. Токен: ~/Keys/zoomerki/tg-bot-token.
import fs from 'node:fs';
import os from 'node:os';
const TOK = fs.readFileSync(os.homedir() + '/Keys/zoomerki/tg-bot-token', 'utf8').trim();
const API = `https://api.telegram.org/bot${TOK}`;
const SET = process.env.SET || 'ru';
const DIR = new URL(`../docs/telegram/stickers${SET === 'ru' ? '' : '-' + SET}/`, import.meta.url).pathname;
const TITLE = { ru: 'Zoomerki', en: 'Zoomerki (English)', clean: 'Zoomerki — без слов / no words' }[SET];
const [owner, mode, file, emoji] = process.argv.slice(2);
const me = await (await fetch(`${API}/getMe`)).json();
const NAME = `zoomerki${SET === 'ru' ? '' : '_' + SET}_by_${me.result.username}`;

async function call(method, form) {
  const r = await (await fetch(`${API}/${method}`, { method: 'POST', body: form })).json();
  if (!r.ok) throw new Error(`${method}: ${r.description}`);
  return r.result;
}
const blob = (f) => new Blob([fs.readFileSync(DIR + f)], { type: 'image/png' });

if (mode === '--add') {
  const fd = new FormData();
  fd.append('user_id', owner);
  fd.append('name', NAME);
  fd.append('sticker', JSON.stringify({ sticker: 'attach://s', format: 'static', emoji_list: [emoji] }));
  fd.append('s', blob(file), file);
  await call('addStickerToSet', fd);
  console.log(`✅ добавлен ${file} → https://t.me/addstickers/${NAME}`);
} else {
  const list = JSON.parse(fs.readFileSync(DIR + 'stickers.json', 'utf8'));
  const fd = new FormData();
  fd.append('user_id', owner);
  fd.append('name', NAME);
  fd.append('title', TITLE);
  fd.append('sticker_type', 'regular');
  fd.append('stickers', JSON.stringify(list.map((s, i) => ({ sticker: `attach://s${i}`, format: 'static', emoji_list: [s.emoji] }))));
  list.forEach((s, i) => fd.append(`s${i}`, blob(s.file), s.file));
  await call('createNewStickerSet', fd);
  console.log(`✅ набор создан: ${list.length} стикеров → https://t.me/addstickers/${NAME}`);
}
