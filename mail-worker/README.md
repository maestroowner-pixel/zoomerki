# mail.kuka-soft.com — форма обращений

Форма на сайте (`site/contact.html`) отправляет сообщение сюда, Worker пересылает его в Telegram-группу через бота @kukasoft_bot. Почта нигде не показывается.

## Выложить (один раз, в Терминале, из этой папки)

```bash
cd ~/Zoomerki/mail-worker
npx wrangler login                       # вход в Cloudflare в браузере
npx wrangler secret put TG_TOKEN < "$HOME/Library/Application Support/CCShell/telegram-token"
npx wrangler secret put TG_CHAT  < "$HOME/Library/Application Support/CCShell/telegram-chat"
npx wrangler deploy                      # создаст домен mail.kuka-soft.com (DNS уже в Cloudflare)
```

Проверка: открыть https://zoomerki.kuka-soft.com/contact.html и отправить тестовое сообщение — оно придёт в группу.

Защита: принимаются запросы только с сайтов Kuka Soft, есть скрытое поле-ловушка для ботов, сообщение не длиннее 3000 символов.
