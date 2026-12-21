# SealedIn model pages: implementation report

Дата: 21 декабря 2026. Изменения локальные, production deployment не выполнен.

## Обновлённые страницы и запросы

Все 14 страниц моделей сохранены по прежним URL. Полный список и закреплённые запросы: [keyword-map.md](keyword-map.md). Категорийные страницы и MCP получают общие Twitter metadata; отдельные дублирующие SEO-лендинги не создавались.

## Что реализовано

- Фирменные paper/ink/yellow цвета и существующие локальные шрифты; адаптивные карточки характеристик, крупные заголовки, навигация по секциям.
- Для каждой модели: отдельные lead/overview, сценарий оценки, нейтральный тестовый prompt, рекомендация о выборе альтернативы, FAQ, источники и дата редакционной проверки.
- Справка по официальной карточке базовой модели отдельно от фактов API-маршрута. Лимиты и цены размещения не заменены параметрами базовых весов.
- Калькулятор стоимости запроса, дня и 30-дневного месяца; двусторонняя связь объёмов day/month; проверка некорректных значений и лимитов модели.
- Сравнение выбранной модели с альтернативой по ценам, лимитам и alignment label. Никаких вымышленных качественных рейтингов.
- Пять вариантов интеграции: cURL, Python/OpenAI SDK, JavaScript/OpenAI SDK, streaming Python, Anthropic SDK. Копирование и обработка ошибок; повторные платные запросы автоматически не выполняются.
- Раскрываемая схема Client → Gateway → Inference → Response с границами данных и ссылками на trust/privacy.
- Переход в существующий chat, без создания нового публичного inference endpoint или сбора ключей на маркетинговой странице.
- Однократные/пользовательские события существующего GA: model_page_view, get_api_key_click, try_model_click, code_example_copied, pricing_calculator_interaction, model_comparison_interaction, documentation_click. В событиях только публичный model ID, без пользовательского ввода.
- Existing checkout events не изменены. Playground started/completed не выдумываются: эта страница inference не запускает. First successful API request не связывается с веб-аналитикой без подходящей архитектуры согласия и идентификации.
- Сохранены canonical, один H1, индексируемый HTML, ссылки, sitemap, WebPage/BreadcrumbList. Добавлены Twitter title/description. Markdown twins и llms-full.txt синхронизированы.
- Отдельный необязательный `tools/measure_model.mjs` для одного реального измерения с явным --run и бюджетом оценки. Он не запускался на платном API. Выходной файл локальный, с моделью, датой, параметрами, usage, ответом и полной latency. Это не TTFT, TPS или оценка качества.

## Архитектура и файлы

- `content/models/editorial.json`: редакционные данные и ссылки на model cards, отдельно от каталога цен.
- `tools/model-experience.mjs`: общие HTML/Markdown блоки и code examples.
- `tools/discovery.mjs`: подключение блоков, SEO shell, navigation и snapshot публичного каталога.
- `site/assets/model-page.css`: фирменные адаптивные компоненты.
- `site/assets/model-page.mjs`, `model-math.mjs`: progressive enhancement и чистый расчёт стоимости.
- `site/assets/catalog.js`: событие обновления каталога для синхронизации интерактивных блоков без дополнительного запроса.
- `tools/model-experience.test.mjs`, `tools/check_model_pages.py`, обновлённый `tools/discovery.test.mjs`: проверки.
- `site/model-*.html`, `site/model-*.md`, `site/llms-full.txt`: сгенерированный результат.

## Данные, которые ещё нужны

Сохранённые реальные ответы и измерения каждой размещённой модели; соответствие exact upstream checkpoint/revision; проверенная feature matrix tools/vision/structured output; точная quantization и условия лицензии изменённых вариантов. Без этих данных соответствующие обещания не публикуются. Базовые лицензии в справке не выдаются за юридическую оценку производных моделей.

## Следующие шаги после проверки изменений

Опубликовать только после отдельного разрешения. Затем проверить чтение sitemap Google, запросить индексирование приоритетных страниц через Search Console и повторить URL Inspection. После появления показов оценивать query/page данные, а не только общий органический трафик. Для дополнительных performance examples запускать небольшой согласованный тестовый набор и публиковать реальные результаты с методологией.

## Проверки

- Build: `node tools/sync_catalog.mjs --from tools/testdata/catalog.json --bonus tools/testdata/bonus-terms.json`. Каталог моделей совпал с live API при проверке.
- Автотесты: `node --test tools/*.test.mjs`: 28/28. Проверяются обновление каталога, HTML/Markdown, schema CSP hash, новые/удалённые модели, уникальность URL, калькулятор и редакционные записи.
- `python3 tools/check_model_pages.py`: 14 страниц, локальные и якорные ссылки, уникальные ID; 70 сниппетов проверены на структуру/синтаксис. Это не оплаченный end-to-end inference.
- Chrome/Playwright: все 14 страниц на ширинах 390, 768, 1440 (42 проверки). Нет document overflow и pageerror; calculator и code tabs работают.
- Отдельно проверены обновление live цены, отзыв модели из каталога, отсутствие JS: основной контент и все примеры остаются доступны.
- `git diff --check`: без ошибок. Проект не имеет отдельного общего lint/typecheck pipeline; проверены JS syntax, Python AST и существующие тесты.
- Финальный Lighthouse, локальный mobile lab: performance 98, accessibility 100, SEO 100, best practices 92. LCP 1.1 s, CLS 0.083, TBT 0 ms.
- Best practices снижен из-за намеренной блокировки внешней аналитики и live catalog в локальном preview CSP. Production сетевые показатели этим запуском не измеряются.
- INP и реальные Core Web Vitals требуют полевых данных после публикации; TBT не выдаётся за INP.
- Исправлен контраст подсказки на жёлтом фоне, добавлен preload основных фирменных шрифтов для сокращения layout shift.
- Скриншоты и Lighthouse JSON сохранены в `output/model-upgrade-2026-12-21/`.

Локальное превью можно запустить командой `python3 tools/preview.py` из `seo-implementation`.
