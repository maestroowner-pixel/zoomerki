#!/bin/zsh
# Комментарий под постом канала Zoomerki — ответ в чате-обсуждении «Zoomerki — чат» от бота @kukasoft_bot (админ чата).
#   zsh scripts/tg-comment.sh "текст"            — под последним постом канала (его копия закреплена в чате)
#   zsh scripts/tg-comment.sh --to 34 "текст"     — ответ на сообщение чата с этим номером
#   zsh scripts/tg-comment.sh --chat "текст"      — просто сообщение в чат (не под постом)
# Разметка HTML. Claude пишет только после согласия пользователя; пользователь в чате не светится.
set -e
CHAT=${CHAT:--1005808096539}
TOK=$(<"$HOME/Library/Application Support/CCShell/telegram-token")
API="https://api.telegram.org/bot$TOK"
REPLY=""
if [[ $1 == --to ]]; then REPLY=$2; shift 2
elif [[ $1 == --chat ]]; then shift
else
  # копия последнего поста канала закрепляется в чате автоматически
  REPLY=$(curl -s "$API/getChat?chat_id=$CHAT" | python3 -c "import sys,json;p=(json.load(sys.stdin).get('result') or {}).get('pinned_message') or {};print(p.get('message_id','') if p.get('is_automatic_forward') else '')")
  [[ -z $REPLY ]] && { echo "❌ не нашла закреплённый пост канала в чате — укажите --to <номер>"; exit 1; }
fi
args=(--form-string chat_id="$CHAT" --form-string parse_mode=HTML --form-string text="$1")
[[ -n $REPLY ]] && args+=(--form-string reply_parameters="{\"message_id\":$REPLY}")
curl -s "$API/sendMessage" $args | python3 -c "import sys,json;d=json.load(sys.stdin);print('✅ отправлено в чат, сообщение', d['result']['message_id']) if d.get('ok') else (print('❌', d.get('description')), sys.exit(1))"
