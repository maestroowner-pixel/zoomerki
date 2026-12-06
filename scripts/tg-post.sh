#!/bin/zsh
# Пост в Telegram-канал Zoomerki (t.me/zoomerki) от бота @kukasoft_bot (админ канала с правом публикации).
# Токен — вне репозитория: ~/Library/Application Support/CCShell/telegram-token.
#   zsh scripts/tg-post.sh "текст"                      — текстовый пост
#   zsh scripts/tg-post.sh --photo file.png "подпись"   — картинка с подписью (до 1024 символов)
#   zsh scripts/tg-post.sh --album a.png b.png -- "подпись" — альбом (2–10 картинок, подпись у первой)
#   CHANNEL=@другой zsh scripts/tg-post.sh …             — другой канал
# Разметка — HTML (<b>, <i>, <a href="…">). Claude публикует только после согласия пользователя.
set -e
CHANNEL=${CHANNEL:-@zoomerki}
TOK=$(<"$HOME/Library/Application Support/CCShell/telegram-token")
API="https://api.telegram.org/bot$TOK"
ok() { python3 -c "import sys,json;d=json.load(sys.stdin);print('✅ опубликовано: https://t.me/${CHANNEL#@}/'+str((d['result'][0] if isinstance(d['result'],list) else d['result'])['message_id'])) if d.get('ok') else (print('❌',d.get('description')),sys.exit(1))"; }

if [[ $1 == --photo ]]; then
  curl -s "$API/sendPhoto" --form-string chat_id="$CHANNEL" --form-string parse_mode=HTML --form-string caption="$3" -F "photo=@$2" | ok
elif [[ $1 == --album ]]; then
  shift; files=(); while [[ $1 != -- && -n $1 ]]; do files+=$1; shift; done; shift; cap=$1
  media="["; args=(); i=0
  for f in $files; do
    [[ $i -gt 0 ]] && media+=","
    if [[ $i -eq 0 ]]; then
      media+=$(python3 -c "import json,sys;print(json.dumps({'type':'photo','media':'attach://p0','caption':sys.argv[1],'parse_mode':'HTML'}))" "$cap")
    else
      media+="{\"type\":\"photo\",\"media\":\"attach://p$i\"}"
    fi
    args+=(-F "p$i=@$f"); i=$((i+1))
  done
  media+="]"
  curl -s "$API/sendMediaGroup" --form-string chat_id="$CHANNEL" --form-string media="$media" $args | ok
else
  curl -s "$API/sendMessage" --form-string chat_id="$CHANNEL" --form-string parse_mode=HTML --form-string disable_web_page_preview=false --form-string text="$1" | ok
fi
