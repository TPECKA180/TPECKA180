# Справка для продолжения работы над сайтом TPECKA180

Обновлено: 4 декабря 2026 года. Документ предназначен для владельца сайта и следующего ИИ-помощника. Это рабочая инструкция по исходникам, сборке, автоматическому обновлению и публикации.

## 1. Проект и адреса

- Локальный репозиторий в текущей среде: `C:\Users\1\Documents\Codex\2026-12-01\TPECKA180-repo`
- Удалённый репозиторий: `https://github.com/TPECKA180/TPECKA180`
- Основная ветка: `main`
- Публичный сайт GitHub Pages: `https://tpecka180.github.io/TPECKA180/`
- Параметры сборки: `SITE_BASE_URL=https://tpecka180.github.io/TPECKA180`, `SITE_PATH_PREFIX=/TPECKA180`
- Основной адрес ChatGPT Site: `https://tpecka180.branchingdragonfly2.chatgpt.site/` — отдельная площадка и отдельный путь публикации.
- Сайт — GitHub Pages project site. Поэтому внутренние файлы и URL должны учитывать префикс `/TPECKA180/`. Адрес корня `https://tpecka180.github.io/` этим репозиторием не управляется.

Публичные машинно-читаемые адреса:

- Sitemap: `https://tpecka180.github.io/TPECKA180/sitemap.xml`
- Дополнительный файл карты для ручной отправки в Search Console: `https://tpecka180.github.io/TPECKA180/sitemap-yandex.xml`
- Robots: `https://tpecka180.github.io/TPECKA180/robots.txt`
- Краткий контекст для ИИ: `https://tpecka180.github.io/TPECKA180/llms.txt`
- Полный контекст: `https://tpecka180.github.io/TPECKA180/llms-full.txt`
- Машиночитаемый каталог: `https://tpecka180.github.io/TPECKA180/catalog.json`
- RSS публикаций: `https://tpecka180.github.io/TPECKA180/feeds/articles.xml`
- RSS активности: `https://tpecka180.github.io/TPECKA180/rss.xml`
- IndexNow key file: `https://tpecka180.github.io/TPECKA180/d380a80c1e4f450e9bc6fa220c71c445.txt`

## 2. Где лежит проект на диске

Корень репозитория: `C:\Users\1\Documents\Codex\2026-12-01\TPECKA180-repo`.

- `build-site.mjs` — главная версия сайта: локализованные главные страницы, публикации, страницы статей, SEO, основные JSON-LD-сущности.
- `build-v3.mjs` — дополнительные разделы каталога: Activity, Knowledge, Engineering Lab, Media, Ecosystem, Releases, локализованные страницы, sitemap, RSS, `catalog.json`, `llms.txt` и `llms-full.txt`.
- `static/` — исходные публичные ресурсы, которые копируются в результат сборки: стили, JavaScript, изображения, файлы подтверждения и ASCII-арт.
- `static/catalog.js` — поведение интерфейса и пасхалка DevTools с ручными алиасами `TPECKA180`, `tpecka180`, `treska180`.
- `static/mascot-ascii.txt` — исходный моноширинный рисунок маскота.
- `scripts/prepare-pages.mjs` — адаптирует пути для project site, добавляет `.nojekyll`, зеркало ChatGPT Site в футер и безопасный ASCII-комментарий в `<body>` всех сгенерированных HTML.
- `scripts/update-publications.mjs` — загрузка и объединение DEV/Hashnode, дедупликация кросспостов, сохранение прежних данных при ошибке источника.
- `scripts/update-projects.mjs` — обновление открытых данных GitHub, репозиториев и релизов.
- `scripts/notify-indexnow.mjs` — уведомления IndexNow после успешной публикации.
- `scripts/test-automation.mjs` — проверки разбора лент, дедупликации, лимита хранения и устойчивости к сбоям источников.
- `scripts/test-pages-output.mjs` — проверки project-site префикса, sitemap, robots, файлов и числа страниц.
- `validate-site.mjs` — проверка сгенерированного HTML, внутренних ссылок, SEO и JSON-LD.
- `data/catalog.json` — профили автора, описания проектов, проверенные публикации и временная шкала.
- `data/synced-publications.json` — автоматически синхронизированные DEV/Hashnode публикации, до 200 записей.
- `data/author-supplied-publications.json` — публикации, вручную переданные автором (включая Dzen); не смешивать их с автоматически синхронизированными.
- `data/releases.json`, `data/github-snapshot.json` — данные релизов и снимок GitHub.
- `.github/workflows/sync-and-deploy.yml` — автоматическая синхронизация, сборка, проверки и публикация GitHub Pages.
- `.github/workflows/backup-site.yml` — месячный/ручной архив проверенной статической версии в GitHub Releases.
- `dist/` — временный результат сборки; игнорируется Git и заново генерируется workflow. Не редактировать вручную.
- `README.md` — README профиля GitHub. Это не исходник сайта; сохранять без отдельного запроса.
- `docs/` — заметки по хостингу, восстановлению, ограничениям и настройке индексации.

## 3. Архитектура и сборка

Сайт полностью статический. На GitHub Actions выполняется последовательность:

```text
node scripts/test-automation.mjs
node scripts/update-publications.mjs
node scripts/update-projects.mjs        # по расписанию — ежедневный запуск; при ручном запуске/пуше также выполняется
сохранение изменившихся JSON в Git
node build-site.mjs
node build-v3.mjs
node scripts/prepare-pages.mjs
node validate-site.mjs
node scripts/test-pages-output.mjs
загрузка dist как Pages artifact и deploy-pages
проверка главной и уведомление IndexNow
```

Локальная сборка из корня репозитория в PowerShell:

```powershell
$env:SITE_BASE_URL='https://tpecka180.github.io/TPECKA180'
$env:SITE_PATH_PREFIX='/TPECKA180'
node build-site.mjs
node build-v3.mjs
node scripts/prepare-pages.mjs
node validate-site.mjs
node scripts/test-pages-output.mjs
```

Сборка создаёт 270 индексируемых HTML-страниц в десяти языковых версиях: `en`, `ru`, `es`, `de`, `fr`, `pt-br`, `zh-cn`, `ja`, `ko`, `it`. Не запускай `prepare-pages.mjs` несколько раз подряд без новой сборки: он префиксует пути в HTML/JS/CSS.

## 4. Автоматические обновления

Workflow `Sync public data and publish Pages`:

- публикации DEV/Hashnode проверяются по расписанию каждые 30 минут (cron `13,43 * * * *`, UTC; ориентир по Москве — `:13` и `:43`), плюс при ручном запуске и пуше;
- данные проектов/релизов GitHub проверяются ежедневно (`43 6 * * *`, UTC) и при ручном запуске/пуше;
- данные коммитятся `github-actions[bot]`, если JSON действительно изменился;
- при новом содержимом сборка проходит проверки и публикует обновлённый `dist`;
- GitHub Actions schedule — best effort, не гарантия запуска в точную минуту. Для срочной синхронизации: GitHub → Actions → `Sync public data and publish Pages` → Run workflow.
- если один источник недоступен, система сохраняет прежний снимок, не очищает каталог и не создаёт пустую ленту. Hashnode читается через RSS; Dzen не входит в автоматическую синхронизацию.
- синхронизированные статьи показываются как карточки с заголовком, началом описания и ссылками источников; локальные страницы для каждой синхронизированной статьи не создаются.

Месячный backup workflow `Archive website snapshot` сохраняет архив `dist` в GitHub Releases. Для восстановления см. `docs/RECOVERY.md`.

## 5. Как менять сайт без потери данных

1. Перед изменениями проверь `git status`, `git log -n 3`, подтяни `origin/main` через fast-forward, если рабочее дерево чистое.
2. Найди исходник нужного элемента. Не редактируй файлы в `dist/`.
3. Изменения каталога вноси в `data/catalog.json`; публикационные карточки, пришедшие из лент, принадлежат `data/synced-publications.json` и поддерживаются скриптом автоматизации.
4. Для новых статических ресурсов добавляй исходник в `static/`, а включение в сайт выполняй через генератор.
5. Не удаляй старые профили, подтверждения Google/Yandex, robots, sitemap, feeds, IndexNow key или существующие тексты без прямой просьбы владельца.
6. Проверь сборку командами из раздела 3, а затем `git diff --check`.
7. Перед публикацией просмотри `git diff` и убедись, что в коммит не попали пользовательские данные, токены или временные файлы.
8. Закоммить и отправь в `main`; следи за запуском `Sync public data and publish Pages` до состояния success.
9. Проверь опубликованный URL и конечный HTML/JSON/XML по сети. Успешный Actions сам по себе не доказывает содержимое всех страниц.

Рабочий порядок публикации:

```powershell
git status -sb
git diff --check
git diff
git add <точные файлы>
git commit -m "Краткое описание изменения"
git push origin main
```

## 6. Профиль автора и структурированные данные

- `Person` главной формируется в `build-site.mjs`; одинаковый `@id`: `https://tpecka180.github.io/TPECKA180/#person`.
- Person и вспомогательные сущности дополнительных страниц формируются в `build-v3.mjs`.
- `sameAs` главной строится из `PERSON_SAME_AS` в `build-site.mjs`; список включает старые адреса и аккаунты Reddit, DTF, Дзен, Habr и GitFlic.
- видимый блок Official profiles & sites и статистика verified resources строятся по `data/catalog.json`.
- при добавлении официального аккаунта обновляй и каталог, и `PERSON_SAME_AS`; проверь все 10 корневых языковых страниц.
- JSON-LD проверяй разбором первого `<script type="application/ld+json">` в HTML после сборки и проверяй наличие нужного `Person` в `@graph`.

## 7. Индексация и внешние ограничения

- Sitemap строится из статических маршрутов и содержит 270 URL под `/TPECKA180/`. `sitemap-yandex.xml` — копия карты с отдельным именем для ручной подачи.
- В `robots.txt` указан основной `sitemap.xml`. Для GSC/Yandex Webmaster при необходимости добавляется относительное имя файла в пределах выбранного свойства сайта.
- Состояние `Unknown`/`Не получено` сразу после отправки может означать, что Search Console ещё не обработал sitemap. Проверяй прямой HTTP 200, XML, robots и детали последней попытки; статусы обработки могут запаздывать.
- IndexNow запускается после deploy для языковых entry pages, ответ API означает принятие уведомления, а не гарантированную индексацию.
- GitHub Pages project site не может управлять host-root `https://tpecka180.github.io/robots.txt`; корневой robots аккаунта находится вне данного project repository.
- Файлы подтверждения поиска лежат в `static/`; значения HTML verification из Actions подставляются из repository variables `GOOGLE_SITE_VERIFICATION` и `YANDEX_SITE_VERIFICATION`. Не публикуй секреты в чат или коммит.
- Статические страницы доступны независимо от компьютера автора, но сам обновляющий workflow исполняется на инфраструктуре GitHub и может быть задержан/отключён внешними условиями.

## 8. Состояние на момент подготовки

- Последний увиденный commit до этого документа: `d730337` (`chore: refresh public data`), ветка `main` синхронизирована с `origin/main`.
- Последнее функциональное изменение: `5b22385` — консольные алиасы ASCII-пасхалки; публикация проверена HTTP 200.
- ASCII-пасхалка выводит арт автоматически при обнаружении DevTools и вручную при чтении `window.TPECKA180`, `window.tpecka180` или `window.treska180`; каждый getter возвращает короткую строку.
- Комментарий с рисунком добавляется перед первым содержимым `<body>`; последовательности `--` внутри комментария заменяются.
- В репозитории есть `sitemap.xml`, дополнительный `sitemap-yandex.xml`, `robots.txt`, две версии `llms` и автообновляемые DEV/Hashnode-публикации.

## 9. Команды для аудита репозитория

```powershell
git status -sb
git log -n 5 --oneline --decorate
git fetch origin
git status -sb
gh run list --workflow sync-and-deploy.yml --limit 10
gh run watch <RUN_ID> --exit-status
```

После каждого изменения ориентируйся на фактическое состояние GitHub и опубликованного URL; не предполагай, что расписание, каталог или Pages сработали только потому, что исходный код выглядит правильно.
