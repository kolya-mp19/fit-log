# Fit Log

Для локального запуска на Windows нужны Node.js 22.13 или новее, pnpm 11.21.0
и запущенный Docker Desktop в режиме Linux-контейнеров.

## Первый запуск

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
docker compose up -d --wait
pnpm install
pnpm db:generate
pnpm db:migrate
```

По умолчанию PostgreSQL доступен на `127.0.0.1:5433`, SMTP Mailpit на
`127.0.0.1:1025`. Если меняешь порт или реквизиты PostgreSQL в `.env`,
обнови и `DATABASE_URL`. NestJS подключается к базе при запуске.
`pnpm db:migrate` применяет сохранённые миграции. Первая миграция со
схемой аккаунтов появится в FL-04.

## Разработка

```powershell
pnpm dev
```

Открой [дневник](http://localhost:5173/calendar). Vite передаёт запросы
к [API](http://localhost:5173/api/health) в NestJS на порту 3000.
Изменения React и NestJS подхватываются автоматически.

## Сборка и запуск

Останови `pnpm dev`, затем выполни команды из корня проекта.

```powershell
pnpm build
pnpm start
```

NestJS отдаёт [дневник](http://localhost:3000/calendar) и
[API](http://localhost:3000/api/health) с одного адреса.

## Проверка совместимости AdminJS и Prisma

На Windows с Node.js 24.19.0 проверены AdminJS 7.8.17, адаптеры
`@adminjs/express` 6.1.1 и `@adminjs/prisma` 5.0.4 и Prisma 6.19.3. NestJS собирается
на Babel в CommonJS и загружает пакеты AdminJS через динамический `import()`.
Преобразование Babel действует на `apps/api/src`. Сборщик AdminJS обрабатывает
свой ESM-вход в `apps/api/dist/adminjs`.

Для проверки подними PostgreSQL и выполни команды из корня проекта.

```powershell
pnpm install --frozen-lockfile
pnpm db:generate
pnpm db:migrate
$env:ADMINJS_PROBE = '1'
pnpm dev
```

Открой [панель](http://localhost:3000/admin). Нажми на строку
«Проверочная запись» и проверь, что в карточке виден `ID 1`.
Повтори на десктопе и при ширине 360 CSS-пикселей.

Останови `pnpm dev` и повтори проверку на том же адресе после `pnpm build`
и `pnpm start`. Чтобы выключить проверочный режим для следующего запуска,
выполни `Remove-Item Env:ADMINJS_PROBE` в PowerShell.

## Проверка PostgreSQL и SMTP

Команды используют реквизиты и порты из `.env.example`.

Создай проверочную запись, перезапусти PostgreSQL и дождись готовности.

```powershell
docker compose exec -T postgres psql -U fit_log -d fit_log -v ON_ERROR_STOP=1 -c "CREATE TABLE fl02_check (id integer PRIMARY KEY); INSERT INTO fl02_check VALUES (1);"
docker compose restart postgres
docker compose up -d --wait postgres
docker compose exec -T postgres psql -U fit_log -d fit_log -v ON_ERROR_STOP=1 -c "SELECT id FROM fl02_check;"
```

В результате должен быть `id = 1`. Удали проверочную таблицу после проверки.

```powershell
docker compose exec -T postgres psql -U fit_log -d fit_log -c "DROP TABLE fl02_check;"
```

Отправь тестовое письмо по SMTP.

```powershell
@'
From: fit-log@example.test
To: athlete@example.test
Subject: Fit Log SMTP check

Mailpit received this test message.
'@ | curl.exe --crlf --url smtp://127.0.0.1:1025 --mail-from fit-log@example.test --mail-rcpt athlete@example.test --upload-file -
```

Открой письмо с темой `Fit Log SMTP check` в [Mailpit](http://localhost:8025).
Проверь получателя `athlete@example.test` и текст `Mailpit received this test message.`
