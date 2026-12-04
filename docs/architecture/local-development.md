# Локальное окружение Fit Log

## Запуск с чистого клона

Команды выполняются в PowerShell из корня репозитория. Текущий каркас проверен с Node.js 24 и pnpm 11. Установи зависимости по lock-файлам обоих пакетов.

```powershell
pnpm --dir api install --frozen-lockfile
pnpm --dir web install --frozen-lockfile
```

Сгенерируй Prisma Client перед сборкой, тестами или экспортом OpenAPI. Повторяй команду после изменений в `api/prisma/schema.prisma`.

```powershell
pnpm --dir api exec prisma generate --config prisma7.config.ts
```

Для локального запуска нужен Docker с Compose. В новом клоне создай `api/.env` из примера. Если файл уже есть, сверь его с `api/.env.example`. Подними PostgreSQL и Mailpit и примени миграции из репозитория.

```powershell
if (!(Test-Path api/.env)) { Copy-Item api/.env.example api/.env }
if (!(Select-String -Quiet -Path api/.env -Pattern '^JWT_SECRET=.+')) {
  node -e "require('node:fs').appendFileSync('api/.env', '\nJWT_SECRET=' + require('node:crypto').randomBytes(32).toString('hex') + '\n')"
}
docker compose up -d --wait postgres mailpit
pnpm --dir api exec prisma migrate deploy --config prisma7.config.ts
```

PostgreSQL доступен на `127.0.0.1:55432`. Для параллельного запуска в другом worktree задай свободный порт через `$env:FIT_LOG_POSTGRES_PORT` перед запуском Compose и укажи его в `DATABASE_URL` этого worktree. Для собственной базы нужен PostgreSQL 17 или новее с кодировкой UTF8. Укажи её URL и подними в Compose только Mailpit. После изменения моделей создай миграцию в локальной базе командой `pnpm --dir api exec prisma migrate dev --config prisma7.config.ts --name <имя>`.

API отправляет письма через `SMTP_URL` (локально `smtp://127.0.0.1:1025`). Адрес приложения в ссылках берётся из `WEB_ORIGIN`, по умолчанию `http://localhost:3000`. Если меняешь порт интерфейса Mailpit через `MAILPIT_WEB_PORT`, задай соответствующий `VITE_MAILPIT_URL` перед сборкой React или запуском Vite.

Для доступа к [справочнику администратора](http://localhost:3000/admin) задай собственные `ADMIN_LOGIN` и `ADMIN_PASSWORD` в `api/.env` и перезапусти Nest. При пустом значении любой из этих переменных вход в админку отключён. Сессия администратора действует один час и завершается при выходе или перезапуске API.

Собери React и запусти Nest. Nest CLI загрузит `api/.env`. При старте Nest проверяет соединение с базой.

```powershell
pnpm --dir web run build
pnpm --dir api run start:dev
```

Открой [форму регистрации][app], введи email и нажми «Получить ссылку». Письмо появится в [Mailpit][mailpit]. С [экрана проверки API][health] можно вызвать `GET /api/health`. Сервер останавливается по `Ctrl+C` в терминале запуска. Затем `docker compose stop postgres mailpit` остановит локальные сервисы с сохранением данных PostgreSQL.

## Разработка React через Vite

Запусти Nest и Vite в отдельных терминалах. В терминале Nest задай `WEB_ORIGIN` равным адресу Vite. Этот адрес используется в письмах и при проверке источника запроса на вход.

```powershell
$env:WEB_ORIGIN = 'http://localhost:5173'
pnpm --dir api run start:dev
pnpm --dir web run dev
```

Открой адрес, который напечатал Vite, обычно [localhost:5173][vite]. Vite передаёт запросы `/api` на `http://127.0.0.1:3000`. Если Nest использует другой порт, задай `FIT_LOG_API_ORIGIN` в терминале Vite перед запуском. Например, `$env:FIT_LOG_API_ORIGIN = 'http://127.0.0.1:3001'`.

## Ant Design и MCP

Frontend использует `antd` через `web/src/shared/ui-kit`. `UiProvider` задаёт локаль и общую тему; компоненты приложения импортируют UI из этого слоя.

Официальный MCP-сервер установлен как devDependency `@ant-design/cli` в `web`. После клонирования достаточно `pnpm --dir web install --frozen-lockfile`. Конфигурация Codex находится в `.codex/config.toml`; путь запуска относительный, поэтому открывай сессию Codex из корня репозитория. Codex читает её для доверенного проекта. После добавления сервера перезапусти подключение MCP в клиенте или открой новую сессию проекта. Проверить конфигурацию можно командой `codex mcp get antd` из корня репозитория.

Сервер запускается клиентом через stdio, отдельный HTTP-порт не нужен. Для диагностики запуска из корня:

```powershell
node web/scripts/antd-mcp.mjs
```

Процесс ожидает MCP-запросы в stdin; остановить его можно по `Ctrl+C`. Launcher берёт точную версию установленного `antd`, чтобы документация соответствовала библиотеке. После обновления зависимостей перезапусти сервер. На машине нужны Node.js и установленные devDependencies `web`.

При frontend-реализации скилл `fit-log-implement` требует одновременно `frontend-design` и реальные запросы к MCP `antd`: API затронутых компонентов, а при необходимости — примеры, токены и semantic hooks. Описание сервера: [Ant Design MCP](https://ant.design/docs/react/mcp/).

## Обновление HTTP-контрактов

После изменения маршрута, параметров или ответа обнови описание в Nest. Используй схему Zod для проверки входных данных и укажи в OpenAPI статусы и схемы ответов. Обнови типы в `web/src/api/contract.d.ts` и включи их в тот же коммит.

```powershell
pnpm --dir web run api:generate
pnpm --dir web run api:check
```

Перед запуском этих команд установи зависимости обоих пакетов и сгенерируй Prisma Client командой `pnpm --dir api exec prisma generate --config prisma7.config.ts`. Экспорт использует Nest в режиме предварительного просмотра. Он пишет промежуточный OpenAPI JSON в `api/node_modules/.cache/openapi/openapi.json` и работает без запущенного Nest, PostgreSQL и Mailpit. Команда `api:check` завершится с ошибкой, если сохранённые типы устарели. Такой же командой можно проверять контракт в CI.

Пакет `web/openapi` устанавливается вместе с зависимостями `web/` и использует TypeScript 5 для генерации. Приложение React собирается своим компилятором TypeScript 7.

## Проверки

Prettier использует общий конфиг в корне репозитория. Команда `format` применяет его к исходникам пакета, а `format:check` проверяет формат. Сгенерированный TypeScript-контракт проверяется командой `api:check`.

```powershell
pnpm --dir api run format:check
pnpm --dir web run format:check
pnpm --dir api run lint
pnpm --dir web run lint
pnpm --dir api run test
pnpm --dir api run test:e2e
```

В Nest Oxlint проверяет код с учётом типов. Во фронтенде встроенные правила Oxlint для React проверяют вызовы хуков и полноту зависимостей эффектов.

## Целевой порядок запуска первого сценария

Полный сценарий включает установку пароля и вход в календарь.

1. Установить зависимости обоих пакетов по lock-файлам.
2. Создать `api/.env` по `api/.env.example`. Настроить адрес PostgreSQL, SMTP Mailpit, публичный адрес React и секрет подписи JWT. Локальные значения хранятся в `api/.env`.
3. Поднять PostgreSQL и Mailpit из одного Docker Compose. PostgreSQL хранит данные в именованном томе. PostgreSQL, SMTP и веб-интерфейс Mailpit доступны через loopback.
4. Сгенерировать Prisma Client и отдельно применить миграции из репозитория. Дождаться успешного завершения миграций перед запуском Nest.
5. Собрать React и запустить Nest теми же командами, что для каркаса.
6. Открыть приложение, запросить регистрационное письмо и перейти по ссылке из Mailpit. После установки пароля войти и открыть пустой календарь.

Для остановки локального окружения сначала завершить Nest через `Ctrl+C`, затем остановить сервисы Compose. Данные PostgreSQL сохраняются в томе между запусками.

[health]: http://localhost:3000/health
[mailpit]: http://localhost:8025/
[app]: http://localhost:3000/
[vite]: http://localhost:5173/
