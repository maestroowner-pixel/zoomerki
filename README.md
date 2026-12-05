# Зуммерки

2D-аркада со стёбом: уворачивайся от кринжа, лови еду и банки энергоса.

```bash
npm install
npm run dev      # локально, адрес покажет Vite (доступен и с телефона в той же сети)
npm run build    # сборка в dist/
npm run site     # сайт для GitHub Pages в _site/: лендинг + privacy + support, игра в _site/play/
```

## Сайт
`site/` — лендинг, `vibepedia.html`, `privacy.html`, `support.html` (EN / RU / KO, переключатель вверху). Музыка сайта — `site/music.mp3` по кругу (`music.js`, включается с первого касания, кнопка выключения запоминается). Данные Вайбпедии `site/data/vibepedia.json` собираются из игры: `node scripts/site-data.mjs` (запускается в `npm run site`). На GitHub Pages: лендинг — https://zoomerki.kuka-soft.com/, игра в браузере — https://zoomerki.kuka-soft.com/play/ (старый адрес maestroowner-pixel.github.io/zoomerki/ перенаправляет сюда). Домен: DNS на Cloudflare, CNAME `zoomerki` → `maestroowner-pixel.github.io`, без проксирования. Картинки в `site/img/` — уменьшенные скриншоты из `docs/screenshots/iphone-6.3/`.

## Где что менять
- `src/data/slang.json` — все фразы, слоганы и вердикты.
- `src/data/items.json` — падающие предметы: `kind` (cringe / food / can), вес выпадения, очки, эффект (`heal`, `invuln`, `double`, `magnet`), свои фразы.
- `src/data/heroes.json` — герои: цвета, скорость, жизни.
- `src/data/friends.json` — кореша (имя и цвета).
- `src/data/levels.json` — локации: название, порог очков, скорость, темп музыки.
- `src/art/sprites.js` — пиксель-арт предметов и героев; `src/art/backgrounds.js` — фоны локаций.
- У предмета поле `levels` — на каких локациях он падает (нет поля — везде).
- Константы баланса (буст, тряска, длительности) — вверху `src/scenes/Game.js`.

## Механики
- Кринж отнимает жизнь. Еда даёт очки, лапша лечит, шаурма даёт иммунитет, острая лапша — x2 очков, кольцевая лампа («залетел в реки») — 5 секунд притягивает еду и банки.
- Кореш присоединяется к тебе (до 3): ловит еду и банки, а если в тебя прилетел кринж — сливается вместо потери жизни. Трое в сборе — ТУСА: 6 секунд дискотеки и x2 очков, потом все по домам.
- Каждые 5 банок — буст (замедление времени). 4 банки подряд без еды — тряска (управление инвертируется).

## iOS (App Store)
Обёртка — Capacitor 8 (`capacitor.config.json`, проект в `ios/`). ID приложения: `com.kukasoft.zoomerki`.

```bash
npm run icons     # перерисовать иконку и заставку из пиксель-арта (assets/) и разложить в iOS-проект
npm run ios       # собрать веб-часть и скопировать в iOS-проект
npm run ios:open  # то же + открыть в Xcode
```

В Xcode: Signing & Capabilities → выбрать свою команду Apple Developer → Product → Archive → Distribute (TestFlight / App Store).
Настроено: iPhone (только портрет) и iPad (любая ориентация, окна iPadOS 26: игра открывается почти на весь экран и подстраивается, если окно растянуть), без строки состояния, без вопроса про шифрование.
Для скриншотов есть отладочные переменные сборки (в обычной сборке этого кода нет): `VITE_AUTOPLAY=<уровень>` — сразу забег, `VITE_SCREEN=<сцена>` и `VITE_TAB=challenges` — открыть экран, `VITE_LANG`, `VITE_SAFETOP` — отступ сверху, `VITE_DEBUG=1` — панель с тапами и ошибками.

## Языки
`src/i18n.js` — ru (оригинал), en, ko (черновик, проверить у носителя). Язык: выбор в меню (🌐) → язык устройства → en.
- `src/data/i18n/ru.json` — интерфейс и вывески на русском (остальные русские тексты — в `slang.json`, `items.json`, `levels.json`, `heroes.json`, `friends.json`).
- `src/data/i18n/en.json`, `ko.json` — интерфейс, вывески, шутки, вердикты, локации, предметы, имена корешей.
- Шутки не переводятся дословно, а заменяются местным кринжем (꼰대 «라떼는 말이야», 지옥철, «Per my last email» и т.п.).

## Android (Google Play)
Проект в `android/` (Capacitor 8), ID `com.kukasoft.zoomerki`, версия 1.2 (versionCode 10202). Сборка — JDK 21 и Android SDK:

```bash
export JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home ANDROID_HOME=~/Library/Android/sdk
zsh scripts/android-keystore.sh   # один раз: ключ загрузки ~/Keys/zoomerki/zoomerki-upload.jks + android/keystore.properties
npm run android:aab               # подписанный AAB → android/app/build/outputs/bundle/release/app-release.aab
```
Ключ и `keystore.properties` в git не попадают. Перед каждой новой загрузкой в Play увеличить `versionCode` в `android/app/build.gradle`.
