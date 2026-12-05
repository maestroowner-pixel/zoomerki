#!/bin/zsh
# Собирает APK Zoomerki (игра как в релизе, подпись отладочным ключом — ставится напрямую)
# и отправляет его в Telegram-группу через бота @kukasoft_bot (как в VesselSim / CC Shell).
# Токен и id группы — вне репозитория: ~/Library/Application Support/CCShell/telegram-token и telegram-chat.
# Запуск: npm run apk:tg [-- "подпись"]
set -e
cd "$(dirname "$0")/.."
export JAVA_HOME=${JAVA_HOME:-/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home}
export ANDROID_HOME=${ANDROID_HOME:-$HOME/Library/Android/sdk}
npx vite build >/dev/null
npx cap sync android >/dev/null
(cd android && ./gradlew -q assembleDebug)
APK=android/app/build/outputs/apk/debug/app-debug.apk
(( $(stat -f %z $APK) < 50 * 1024 * 1024 )) || { echo "APK больше 50 МБ — бот не отправит"; exit 1; }
DIR=~/Library/Application\ Support/CCShell
VERSION=$(grep -m1 'versionName' android/app/build.gradle | cut -d'"' -f2)
H=$(git log -1 --format=%h)
SUBJ=$(git log -1 --format=%s)  # обрезаем по символам (zsh), а не по байтам — иначе бьётся кириллица
CAPTION="Zoomerki $VERSION (Android, тестовая) · $H ${SUBJ[1,70]} · $(date '+%d.%m %H:%M')"
[[ -n $* ]] && CAPTION="$CAPTION"$'\n'"$*"
curl -sf "https://api.telegram.org/bot$(<$DIR/telegram-token)/sendDocument" \
  --form-string chat_id="$(<$DIR/telegram-chat)" --form-string caption="$CAPTION" \
  -F "document=@$APK;filename=Zoomerki-$VERSION-$H.apk" >/dev/null
echo "Отправлено: $CAPTION"
