// Новые сообщения в «Zoomerki — чат» (комментарии под постами и просто чат) — их видит бот @Zoomerki_Bot (админ чата).
//   node scripts/tg-read.mjs        — показать новое с прошлого раза (и отметить прочитанным)
//   node scripts/tg-read.mjs --peek — показать, не отмечая
// Telegram хранит непрочитанное для бота 24 часа. Отметка прочитанного: ~/Keys/zoomerki/tg-offset.
import fs from 'node:fs';
import os from 'node:os';
const K = os.homedir() + '/Keys/zoomerki/';
const TOK = fs.readFileSync(K + 'tg-bot-token', 'utf8').trim();
const API = `https://api.telegram.org/bot${TOK}`;
const CHAT = -1005808096539;
const peek = process.argv.includes('--peek');
const offset = fs.existsSync(K + 'tg-offset') ? Number(fs.readFileSync(K + 'tg-offset', 'utf8')) : 0;
const r = await (await fetch(`${API}/getUpdates?offset=${offset}&timeout=0&allowed_updates=${encodeURIComponent('["message","edited_message"]')}`)).json();
if (!r.ok) throw new Error(r.description);
let last = offset;
const lines = [];
for (const u of r.result) {
  last = Math.max(last, u.update_id + 1);
  const m = u.message || u.edited_message;
  if (!m || m.chat.id !== CHAT) continue;
  const who = m.sender_chat ? `[${m.sender_chat.title}]` : m.from?.is_bot ? `🤖 ${m.from.first_name}` : `${m.from?.first_name ?? '?'}${m.from?.username ? ' @' + m.from.username : ''}`;
  const when = new Date(m.date * 1000).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const what = m.text ?? m.caption ?? (m.sticker ? `[стикер ${m.sticker.emoji ?? ''}]` : m.photo ? '[фото]' : m.new_chat_members ? '[вступил в чат]' : '[другое]');
  const re = m.reply_to_message ? ` ↪ на №${m.reply_to_message.message_id}` : '';
  const auto = m.is_automatic_forward ? ' (пост канала)' : '';
  lines.push(`№${m.message_id}  ${when}  ${who}${re}${auto}${u.edited_message ? ' (изменено)' : ''}\n   ${what.replace(/\n/g, '\n   ')}`);
}
console.log(lines.length ? lines.join('\n') : 'новых сообщений нет');
if (!peek) fs.writeFileSync(K + 'tg-offset', String(last));
