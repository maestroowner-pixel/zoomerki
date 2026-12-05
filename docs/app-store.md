# Zoomerki — тексты и настройки для App Store Connect

**Основной язык — English (U.S.).** Сначала заполняется английская карточка (раздел «English (U.S.) — основной язык» ниже), затем через «Добавить язык» — русская и корейская.

Всё ниже копируется в App Store Connect как есть. Лимиты символов проверены.

## Ссылки
| Поле | Значение |
|---|---|
| Страница в App Store | https://apps.apple.com/app/zummerki/id6843353688 (Apple ID 6843353688) |
| Privacy Policy URL | https://zoomerki.kuka-soft.com/privacy.html |
| Support URL | https://zoomerki.kuka-soft.com/support.html |
| Marketing URL (необязательно) | https://zoomerki.kuka-soft.com/ — лендинг |

## Основное
| Поле | Значение | Символов |
|---|---|---|
| Основной язык | English (U.S.) | |
| Название | Zoomerki | 8/30 |
| Подзаголовок | Dodge the cringe, catch vibes | 29/30 |
| Название под иконкой (iOS) | Zoomerki | |
| Bundle ID | com.kukasoft.zoomerki | |
| SKU | zoomerki-ios-1 | |
| Категория | Игры → Аркады | |
| Доп. категория | Игры → Казуальные | |
| Цена | Бесплатно (решаешь ты) | |
| Copyright | © 2026 Kuka Soft | |
| Версия | 1.0 (сборка 1) | |

## Русский (локализация)
| Поле | Значение | Символов |
|---|---|---|
| Название | Зуммерки | 8/30 |
| Подзаголовок | Уворачивайся от кринжа | 22/30 |

### Промотекст (134/170)
```
Из колхоза — в мегаполис и на Марс! Лови энергос, собирай корешей на тусу и уворачивайся от звонков, дедлайнов и «а вот в наше время».
```

### Ключевые слова (93/100)
```
аркада,зумер,мемы,сленг,кринж,вайб,пиксель,энергетик,туса,ретро,казуальная,приколы,пиксельарт
```
Слова из названия и подзаголовка (зуммерки, кринж) Apple индексирует и так — «кринж» оставлен, его можно заменить на другое слово, если нужно место.

### Описание (1261/4000)
```
Зуммерки — пиксельная аркада со стёбом про жизнь поколения Z.

Сверху сыплется кринж: звонки без предупреждения, будильник на 8:00, налоговая, петух в 5 утра, созвон в 9:00 и ипотека на 30 лет. Уворачивайся, лови базу — лапшу, чипсы, бабл-ти, шаурму в 3 ночи — и держи вайб как можно дольше.

ИЗ КОЛХОЗА — К ЗВЁЗДАМ
9 локаций, и у каждой свой кринж и свой вайб: Колхоз «Рассвет», Райцентр, Большой город, Мегаполис, Метро в час пик, Фестиваль, Релокация на Бали, Метавселенная и Колония на Марсе.

ЭНЕРГОС — ЭТО РИСК
Каждые 5 банок — буст и замедление времени. Но четыре банки подряд без еды — и начинается тряска: управление «плывёт».

КОРЕША И ТУСА
Лови корешей — они бегают рядом, ловят еду и принимают кринж на себя. Собрал троих — начинается ТУСА: дискотека и двойные очки.

БОНУСЫ
Шаурма даёт иммунитет к кринжу, острая лапша — x2 очков, кольцевая лампа — «залёт в реки»: всё хорошее летит к тебе само.

ВЕРДИКТ
В конце забега игра скажет, кто ты: от «Бумера-стажёра» до «Зуммера-космонавта». Поделись результатом с друзьями.

• 2 героя на выбор: Пинки и Мятный
• 40+ предметов и больше сотни шуток
• Управление одним пальцем
• Пиксель-арт и синтезированный бит, который ускоряется с каждой локацией
• Работает офлайн
• Без рекламы, без покупок, без сбора данных
```

### Что нового в версии 1.0
```
Первый релиз! 9 локаций, кореша, туса и целая гора кринжа.
```

## Конфиденциальность приложения (App Privacy)
- «Собираете ли вы данные?» → **Нет, мы не собираем данные** (Data Not Collected).
- Трекинг → нет. ATT-запрос не нужен.

## Возрастной рейтинг (анкета)
На все вопросы о насилии, азартных играх, алкоголе/табаке, страшных сценах, сексуальном контенте, нецензурной лексике — **«Нет»**.
Медицинская информация, неограниченный доступ в интернет, общение пользователей, покупки — **«Нет»**.
Ожидаемый рейтинг: **4+**. (Юмор мягкий: падающие предметы, бытовые шутки, без насилия.)

## Экспортное шифрование
В Info.plist уже стоит `ITSAppUsesNonExemptEncryption = NO` — вопрос при загрузке сборки не появится.

## Заметки для проверяющего (App Review → Notes)
```
The game works fully offline. No account, no purchases, no data collection.
Controls: slide your finger along the dark strip at the bottom of the screen — the hero follows.
Pause: ⏸ button in the top right. Language: 🌐 button in the main menu (English / Russian / Korean).
```
Аккаунт для входа: не нужен (поставить галочку «Sign-in not required»).

## Скриншоты
По 7 кадров: меню, Колхоз, Мегаполис, Вайбпедия, Челленджи, Бали, Марс.

| Устройство | Размер | English (основная карточка) | Русский | 한국어 (черновик) |
|---|---|---|---|---|
| iPhone 6.3" — «iPhone с Dynamic Island (средний дисплей)» | 1206×2622 | `docs/screenshots/iphone-6.3/en/` | `docs/screenshots/iphone-6.3/ru/` | `docs/screenshots/iphone-6.3/ko/` |
| iPhone 6.9" — большой дисплей, если App Store Connect его просит | 1320×2868 | `docs/screenshots/iphone-6.9/en/` | `docs/screenshots/iphone-6.9/ru/` | `docs/screenshots/iphone-6.9/ko/` |
| iPad 13" — «iPad, дисплей 13 дюймов» | 2064×2752 | `docs/screenshots/ipad/en/` | `docs/screenshots/ipad/ru/` | `docs/screenshots/ipad/ko/` |

Каждый набор — в свой слот на вкладке устройства. Остальные размеры App Store делает сам.

## Чек-лист отправки
1. Apple Developer Program — оформлен.
2. App Store Connect → Мои приложения → «+» → Новое приложение: платформа iOS, имя «Zoomerki», основной язык English (U.S.), Bundle ID `com.kukasoft.zoomerki`, SKU.
3. `npm run ios:open` → Xcode → таргет App → Signing & Capabilities → Team.
4. Product → Archive → Distribute App → App Store Connect → Upload.
5. В App Store Connect: TestFlight — поставить на свой iPhone и поиграть.
6. Заполнить карточку (этот файл), загрузить скриншоты, выбрать сборку → «Отправить на проверку».

## iPad
Приложение универсальное (iPhone + iPad). На iPad — любая ориентация и окна iPadOS 26: игра открывается почти на весь экран, а при изменении окна перестраивается (меню сразу, забег — после окончания). Поле расширяется, герой на широком поле бегает быстрее.
Скриншоты iPad 13" (2064×2752) — в `docs/screenshots/ipad/`.

# Английская и корейская карточки
Игра сама выбирает язык по языку телефона (ru / en / ko, остальные — en); в меню есть кнопка 🌐.

## English (U.S.) — основной язык
| Поле | Значение | Символов |
|---|---|---|
| Название | Zoomerki | 8/30 |
| Подзаголовок | Dodge the cringe, catch vibes | 29/30 |

Промотекст (129/170)
```
From a tiny farm town to Mars! Grab energy drinks, gather your squad for a party and dodge calls, deadlines and “back in my day”.
```
Ключевые слова (92/100)
```
arcade,genz,zoomer,meme,slang,cringe,vibe,pixel,retro,casual,funny,dodge,endless,party,squad
```
Описание (1343/4000)
```
Zoomerki is a pixel arcade game that roasts Gen Z life.

Cringe is falling from the sky: surprise phone calls, 8 AM alarms, tax bills, 5 AM roosters, 9 AM stand-ups and 30-year mortgages. Dodge it, catch the good stuff — cup noodles, chips, bubble tea, a 3 AM kebab — and keep the vibe alive as long as you can.

FROM A FARM TOWN TO THE STARS
9 locations, each with its own cringe and its own vibe: Tiny Farm Town, Small Town, Big City, Megacity, Subway Rush Hour, Festival, Remote Life in Bali, the Metaverse and a Mars Colony.

ENERGY DRINKS ARE A RISK
Every 5 cans — a boost that slows down time. But four cans in a row without food and you get the jitters: your controls go wobbly.

HOMIES AND PARTIES
Catch your homies — they run next to you, grab food and take the cringe for you. Get three and it's a PARTY: disco lights and double points.

POWER-UPS
A kebab makes you immune to cringe, fire noodles give x2 points, and a ring light makes you go viral — all the good stuff flies straight to you.

THE VERDICT
At the end of each run the game tells you who you are: from “Boomer Intern” to “Zoomer Astronaut”. Share it with your friends.

• 2 heroes: Pinky and Minty
• 40+ items and 100+ jokes
• One-finger controls
• Pixel art and a synth beat that speeds up with every location
• Plays offline
• No ads, no purchases, no data collection
```
Что нового
```
First release! 9 locations, homies, parties and a mountain of cringe.
```

## 한국어 (Korean) — ЧЕРНОВИК, проверить у носителя
| Поле | Значение | Символов |
|---|---|---|
| Название | Zoomerki | 8/30 |
| Подзаголовок | 오글거림 피하고 바이브 잡기 | 15/30 |

Промотекст (67/170)
```
시골 마을에서 메가시티, 그리고 화성까지! 에너지 드링크 마시고, 찐친 모아 파티하고, 갑자기 전화·마감·꼰대를 피해라.
```
Ключевые слова (50/100)
```
아케이드,MZ,밈,신조어,오글,바이브,픽셀,레트로,캐주얼,꼰대,갓생,찐친,피하기,무한,웃긴
```
Описание (677/4000)
```
Zoomerki는 MZ세대의 일상을 유쾌하게 비트는 픽셀 아케이드 게임입니다.

하늘에서 오글거림이 쏟아진다: 갑자기 걸려오는 전화, 아침 8시 알람, 세금 고지서, 새벽 5시 닭, 아침 9시 화상회의, 영끌 대출 30년. 피하고, 좋은 것만 잡아라 — 컵라면, 과자, 버블티, 새벽 3시 야식 — 그리고 바이브를 최대한 오래 지켜라.

시골에서 우주까지
9개 장소, 장소마다 다른 오글거림과 바이브: 시골 마을, 읍내, 대도시, 메가시티, 출근길 지옥철, 페스티벌, 발리 한달살기, 메타버스, 그리고 화성 식민지.

에너지 드링크는 양날의 검
5캔마다 부스트 — 시간이 느려진다. 하지만 밥 없이 4캔 연속이면 손떨림: 조작이 흔들린다.

찐친과 파티
찐친을 잡으면 옆에서 같이 뛰고, 음식을 대신 잡고, 오글거림을 대신 맞아준다. 세 명이 모이면 파티 타임: 디스코 조명에 점수 2배.

아이템
야식은 오글 면역, 매운 라면은 점수 2배, 링라이트는 알고리즘 떡상 — 좋은 건 다 너한테 날아온다.

판정
게임이 끝나면 네가 누군지 알려준다: '꼰대 인턴'부터 '우주 MZ'까지. 친구들에게 공유해 보자.

• 캐릭터 2명: 핑키와 민트
• 아이템 40개 이상, 드립 100개 이상
• 한 손가락 조작
• 픽셀 아트와 장소마다 빨라지는 비트
• 오프라인 플레이
• 광고 없음, 결제 없음, 데이터 수집 없음
```
Что нового
```
첫 출시! 9개 장소, 찐친, 파티, 그리고 산더미 같은 오글거림.
```
