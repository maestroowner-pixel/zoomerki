#!/bin/zsh
# Создаёт ключ загрузки (upload key) для Google Play и настройки подписи android/keystore.properties.
# Запускать самому в Терминале: zsh scripts/android-keystore.sh
# Пароль вводите вы — он не показывается на экране и никуда, кроме keystore.properties на этом Mac, не пишется.
set -e
cd "$(dirname "$0")/.."

KEYDIR="$HOME/Keys/zoomerki"
KEYSTORE="$KEYDIR/zoomerki-upload.jks"
ALIAS="zoomerki"
PROPS="android/keystore.properties"
KEYTOOL="${JAVA_HOME:-/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home}/bin/keytool"
[ -x "$KEYTOOL" ] || KEYTOOL="$(command -v keytool)"

if [ -f "$KEYSTORE" ]; then
  echo "Ключ уже есть: $KEYSTORE — не перезаписываю. Удалите его вручную, если точно нужен новый."
  exit 1
fi

echo "Пароль для ключа загрузки Zoomerki (минимум 8 символов). Сохраните его в менеджере паролей!"
while true; do
  read -s "P1?Пароль: "; echo
  read -s "P2?Ещё раз: "; echo
  [ "$P1" = "$P2" ] && [ ${#P1} -ge 8 ] && break
  echo "Пароли не совпадают или короче 8 символов — ещё раз."
done

mkdir -p "$KEYDIR"
chmod 700 "$KEYDIR"
export ZK_PASS="$P1"
"$KEYTOOL" -genkeypair -v -storetype PKCS12 \
  -keystore "$KEYSTORE" -alias "$ALIAS" \
  -keyalg RSA -keysize 4096 -validity 10000 \
  -dname "CN=Kuka Soft, O=Kuka Soft" \
  -storepass:env ZK_PASS -keypass:env ZK_PASS >/dev/null
chmod 600 "$KEYSTORE"

umask 077
cat > "$PROPS" <<EOF
storeFile=$KEYSTORE
storePassword=$P1
keyAlias=$ALIAS
keyPassword=$P1
EOF
unset P1 P2 ZK_PASS

echo "✅ Ключ: $KEYSTORE"
echo "✅ Настройки подписи: $PROPS (в git не попадает)"

# копия ключа на внешний диск Z — без пароля
if [ -d /Volumes/Z ]; then
  mkdir -p /Volumes/Z/Zoomerki-keys
  cp "$KEYSTORE" /Volumes/Z/Zoomerki-keys/
  echo "✅ Копия ключа: /Volumes/Z/Zoomerki-keys/zoomerki-upload.jks"
else
  echo "⚠️  Диск Z не подключён — сделайте копию $KEYSTORE сами."
fi
