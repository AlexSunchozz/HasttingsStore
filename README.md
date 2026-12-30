# HasttingsStore

Статическая вёрстка. Проверено с Node 22.11.0 и npm 10.9.0. Из корня выполнить `npm ci`, затем одну из команд. В PowerShell при запрете npm.ps1 использовать npm.cmd.

- `npm run dev` собирает сайт с внешними картами CSS и JS, запускает BrowserSync с watch и открывает браузер локально.
- `npm run build` очищает dist, собирает production, форматирует авторские файлы и проверяет результат.
- `npm run preview` собирает production и запускает сервер без watch, открывает браузер локально. Адрес http://127.0.0.1:3000/ при свободном порте. Для Remote SSH пробросить этот порт в VS Code и открыть локальный адрес; на сервере автооткрытие отключено. `BROWSER_OPEN=0` отключает автооткрытие, `BROWSER_OPEN=1` принудительно включает.

## Исходники

```text
gulpfile.mjs + project.config.mjs + package.json + package-lock.json
scripts/comments.js + comments.test.js
src/
  index.html
  layout/          head, header, catalog, search, form, footer, scripts
  pages/index/     hero/ и about/
  ui/              button/ и model/
  sections/        общие секции
  data/            slides.json и forms.json
  scss/            template_styles → tools, core, секции
  js/              main, core, vendors
  vendor/          Bootstrap Modal, Offcanvas, Swiper и стили библиотеки
  fonts/ img/ icons/ root/
```

Страница содержит подключение layout/head.html. src/index.html открывается как /, src/pages/catalog/item.html как /catalog/item или /pages/catalog/item.html. Маршрутизация без расширения работает в dev и preview, на хостинге требуется аналогичное правило. Папка с одноимённым HTML без head — секция. Имена общих и уникальных секций не должны повторяться. Пути include и loop относительно src. @@root вычисляется после раскрытия шаблонов.

Сборка основана на Imperia. Изменены набор модулей и шрифты, автоматическое открытие браузера включено для dev и preview при локальном запуске. В dist/css создаются vendor.css и template_styles.css, в dist/js — vendor.js и script.js. Подключать vendor первым. JS приложения — IIFE ES2018. Тексты лицензий вынесены в корень dist. Изображения PNG копируются побайтно. Отдельные SVG обрабатываются как XML, sprite.svg собирается при наличии исходников в icons. В scripts/comments.js используются parse5, Acorn, токенизатор PostCSS и SAX. Проверка выполняется после Prettier. Исходные директивы шаблонов не форматировать как обычный HTML внутри JSON-строк.

`project.config.mjs` содержит название, префикс, адрес/порт, источники шрифтов и список лицензий. `npm run test:build-checks` проверяет удаление комментариев; если их удаление склеивает CSS-токены, сборка явно остановится, исправьте исходник.

## Интеграция

- Детальная страница `/catalog/hasttings-evok` подключает общий шаблон товара и демонстрационные данные из `src/data/product-detail/evok.json`. Значение `available: false` включает предзаказ. Пустые значения для необязательных блоков скрывают соответствующие секции. В `data-hs-product-split` можно подставить виджет Яндекс Сплит. `videoUrl` и `instructionHref` задают источники видео и инструкции.
- Формы товара используют `hs:submit` с типами `product-one-click`, `product-price-match`, `product-invoice`, `product-preorder`, `product-delivery-request`, `product-review` и `product-manager`. В `detail.data` приходят идентификатор `product`, артикул `sku` и поля формы в `FormData`. После подтверждённого запроса счёта обработчик вызывает на форме `new CustomEvent('hs:invoice-confirmed', { bubbles: true })`. Предел для видеоотзыва настраивается атрибутом `data-hs-video-max-bytes` на поле вложений.
- Общая корзина получает код товара через `hs:add-to-cart` с прежним `detail.product`. Демо-источник в `src/sections/cart/cart.js` хранит состав в `localStorage` и обновляет счётчики шапки и мобильного меню. В шаге заявки событие `hs:submit` с типом `cart-request` передаёт контакты, согласия и JSON-массив `items` из пар `id` и `quantity`. При подключении 1С-Битрикс используйте его данные о наличии, составе комплекта и цене и подключите серверные обработчики.

- Товары секции «Сейчас выбирают» задаются в `src/data/featured-products.json`. Кнопка покупки открывает `hs-buy`. Код товара доступен в `event.relatedTarget.dataset.hsProduct` события `show.bs.modal`. Кнопка корзины отправляет всплывающее событие `hs:add-to-cart` с кодом товара в `detail.product`.
- Товары секции «Новинки» задаются в `src/data/new-arrivals.json`. Секция использует тот же шаблон карточки, окно покупки и событие корзины.
- В `/catalog` сборка рендерит тестовые карточки из `src/data/catalog-demo-products.json` через общий шаблон. `catalog-demo.js` фильтрует и сортирует готовые карточки, показывает по 12 товаров и размещает промобаннеры между ними. Демонстрационная форма отправляет событие `hs:catalog-filters` с парами `[имя, значение]` в `detail.entries`. При сбросе массив пуст.
- Для интеграции с 1С-Битрикс удалите `data-hs-catalog-demo` с секции, чтобы отключить демонстрационный модуль. Если модуль больше нигде не используется, удалите его импорт и вызов из `src/js/main.js`. Замените цикл тестовых данных, обработку форм и ссылки страниц шаблонами стандартных компонентов каталога, умного фильтра и навигации. Рендерите карточки, пустое состояние и промобаннеры на сервере. Имена параметров и адреса задаются при интеграции. Сохраните классы, Bootstrap-атрибуты и хуки покупки и корзины для существующего оформления и действий.
- В `/blog` Gulp рендерит категории из `src/data/blog-categories.json` и карточки из `src/data/blog-articles.json`. Демонстрационный `blog-demo.js` фильтрует готовую разметку, показывает 8 карточек до 768 px или 12 с 768 px и открывает ещё по 4. Для 1С-Битрикс уберите `data-hs-blog-demo`, замените тестовые циклы, атрибуты скрытия и обработку кнопки выводом списка, фильтра и пагинации, заполните адреса карточек. У формы подписки блога тот же интерфейс, что у каталога.
- На `/blog/kak-vybrat-begovuyu-dorozhku` показан шаблон детальной статьи. В 1С-Битрикс выводите HTML редактора внутри `.hs-article__prose`, а заголовок, вводный текст, метаданные и ссылки оглавления заполняйте из полей статьи. Используйте уникальные ID заголовков и соответствующие им якоря. Скрывайте пустые подборки и оглавление без пунктов. Передайте канонический URL страницы, адреса карточек, политики конфиденциальности и мессенджеров.
- Формы статьи используют существующее событие `hs:submit`. Тип `article-question` передаёт `name`, `email`, `comment`, `attachment` и `consent`. Тип `article-selection` передаёт `name`, `phone`, `comment`, `attachment` и `consent`. Подключите обработчики `detail.data` (`FormData`) и серверную проверку файлов на тех же условиях, что у формы страницы контактов. Встроенная карточка и карусель рекомендаций передают существующее событие `hs:add-to-cart`.
- Поле `photo` в обоих списках указывает на имя файла в `src/img/featured-products/`. Загружайте готовое фото в пропорции 309:225 с белым фоном для «Сейчас выбирают» и со светло-серым фоном #f4f4f4 для «Новинок».

- Все слайдеры используют Swiper. Hero начинается с первого слайда. Автопереход через 3 секунды продолжается после ручного переключения и отключён при prefers-reduced-motion: reduce. Для отдельной фотографии заменить поле photo в src/data/slides.json, например на hero-3, и положить hero-3-mobile.png и hero-3-desktop.png в src/img/hero. До замены у всех один набор.
- Кнопка подбора открывает hs-call, подпись модели — hs-buy. HTML-валидация предшествует всплывающему событию hs:submit на форме. detail.type равен call, buy или search. detail.data — FormData с name, phone и consent либо query. Серверный обработчик, ответы и навигация по результатам отсутствуют.
- Встроенная форма секции «Подбор оборудования» использует то же событие `hs:submit`. Для неё `detail.type` равен `equipment-selection`, а `detail.data` содержит `name`, `phone`, `comment` и `consent`.
- Нижняя форма на `/home-gym` использует `equipment-selection` и дополнительно передаёт опциональное поле `attachment`. Допустимые форматы вложения — PDF, DOC, DOCX, XLS, XLSX, TXT, PNG, JPEG и JPG до 10 МБ.
- Форма на `/brands` использует `equipment-selection` и дополнительно передаёт опциональное поле `attachment`. На мобильных принимаются PDF, DOC, DOCX, XLS, XLSX, TXT, PNG, JPEG, JPG, MP4 и WebM до 10 МБ. При интеграции укажите источник для `#hs-brands-video video` и адреса подборок XTERRA и UFC.
- Во всех формах обратной связи `detail.data` содержит `marketingConsent` со значением `on`, только если отмечено согласие на рассылки.
- Форма подписки каталога отправляет `hs:submit` с `detail.type` равным `newsletter` и полями `email` и `consent` в `detail.data`. Обработчик подписки и адрес политики конфиденциальности задаются при интеграции.
- В `/contacts` виджет карты общий с главной. Встроенная форма отправляет `hs:submit` с `detail.type` равным `contacts-request` и полями `name`, `phone`, `topic`, `comment`, `attachment` и `consent` в `detail.data`. Для 1С-Битрикс подключите обработчик `FormData`, проверку файла на сервере и адреса политики конфиденциальности и мессенджеров. Допустимые расширения файла — PDF, DOC, DOCX, XLS, XLSX, TXT. Максимальный размер — 10 МБ.
- В `/professional-equipment` формы используют `hs:submit`. Тип `professional-callback` передаёт `name`, `phone` и `consent` в `detail.data`. Тип `professional-cooperation` дополнительно передаёт `company`, `city`, `comment` и `attachment`. Обе формы передают `marketingConsent`, если пользователь отметил согласие на рассылки. Для вложений действуют те же расширения и лимит, что и на странице контактов.
- Страницы `/buyers/registration`, `/buyers/payment`, `/buyers/delivery`, `/buyers/warranty`, `/buyers/assembly` и `/buyers/return` используют общий каркас. Данные FAQ находятся в `src/data/buyers/`. Формы передают существующее событие `hs:submit` с типом `buyer-<имя страницы>` и `FormData` в `detail.data`. Поля регистрации и возврата перечислены в атрибутах `name` их форм. Остальные формы передают `name`, `phone`, `comment` и `consent`. Для гарантии, сборки и возврата поле `attachment` принимает один файл PDF, DOC, DOCX, XLS, XLSX, TXT, PNG, JPEG, JPG, MP4 или WebM до 10 МБ. При интеграции подключите обработчики форм, повторите проверку вложений на сервере и заполните адрес инструкций производителя на странице сборки.
- Места для будущих адресов отмечены data-hs-link. Указать href после получения маршрутов. Закрепление меню и измерение высоты панели настроены в `src/layout/header.js`. С 1200 px прокрутка к якорям учитывает высоту закреплённой панели.
- Визуальные правила и источники собраны в PROJECT_RULES.md, ограничения — в TODO.md.

## Адаптивный QA (V8)

- npm run qa -- --help — Fast / Standard / Full QA, локальный или MCP-режим.
- npm run test:qa — тесты параметров QA.
- Инструкция: [docs/FRONTEND_QA.md](docs/FRONTEND_QA.md).

## GitHub Pages

- `npm run build:pages` — production-сборка в `dist/` и отдельная публикационная сборка в `gh-pages/`.
- В GitHub: Settings → Pages → Build and deployment → Source → GitHub Actions.
- Workflow запускается при push в `main` или вручную через Actions.
- Префикс определяется по `GITHUB_REPOSITORY`; локально по умолчанию `/HasttingsStore`. Для другого имени задайте `GITHUB_REPOSITORY=owner/repository`.
- `dist/` и `gh-pages/` не коммитятся. Основная сборка остаётся неизменной при подготовке Pages.
- Маршрут `pages/catalog/item.html` публикуется как `catalog/item/index.html`.
