# Google Play — графика и сборка

Сборка: `release/Zoomerki-1.2-10202.aab` (подписана ключом загрузки, см. README → Android). При первой загрузке согласиться на Play App Signing.

## Графика (Play Console → Развитие → Оформление магазина)

| Поле в Play Console | Требование | Файл |
|---|---|---|
| Значок приложения | 512×512 PNG | `docs/googleplay/icon-512.png` |
| Картинка для рекламы (Feature graphic) | 1024×500, без прозрачности | `docs/googleplay/feature-graphic-en.png` (ru, ko — для переводов) |
| Скриншоты телефона | 2–8 шт., не длиннее 2:1 | `docs/screenshots/play-phone/<язык>/` — 1080×1920 |
| Скриншоты планшета 7" | до 8 шт. | `docs/screenshots/play-tablet-7/<язык>/` — 1200×1920 |
| Скриншоты планшета 10" | до 8 шт. | `docs/screenshots/play-tablet-10/<язык>/` — 1600×2560 |

В каждой папке 7 кадров: меню, Колхоз, Мегаполис, Вайбпедия, Челленджи, Бали, Марс. Основной язык — English (`en`), переводы — `ru`, `ko` (корейский — черновик).

Пересъёмка: скрипт `store-shots.mjs` в headless Chrome (размеры `play-phone`, `play-tablet-7`, `play-tablet-10`); баннер — `feature.html` с теми же спрайтами, что на сайте.
