# Локальное окружение Fit Log

## Запуск текущего каркаса с чистого клона

Команды выполняются в PowerShell из корня репозитория. Текущий каркас проверен с Node.js 24 и pnpm 11. Установи зависимости по lock-файлам обоих пакетов.

```powershell
pnpm --dir api install --frozen-lockfile
pnpm --dir web install --frozen-lockfile
```

Собери React и запусти Nest. Nest CLI загрузит `api/.env`, если файл есть.

```powershell
pnpm --dir web run build
pnpm --dir api run start:dev
```

Сборку React можно открыть на [localhost:3000][app], а ответ `Hello World!` — на [localhost:3000/api][api]. После изменений React снова выполни сборку `web`. Сервер останавливается по `Ctrl+C` в терминале запуска.

Проверки каркаса запускаются из того же каталога.

```powershell
pnpm --dir api run lint
pnpm --dir api run test
pnpm --dir api run test:e2e
pnpm --dir web run lint
```

## Целевой порядок запуска первого сценария

Этот порядок применяется после добавления `compose.yaml`, примера окружения и конфигурации Prisma.

1. Установить зависимости обоих пакетов по lock-файлам.
2. Создать `api/.env` по `api/.env.example`. Настроить адрес PostgreSQL, SMTP Mailpit, публичный адрес React и секрет подписи JWT. Локальные значения хранятся в `api/.env`.
3. Поднять PostgreSQL и Mailpit из одного Docker Compose. PostgreSQL хранит данные в именованном томе. PostgreSQL, SMTP и веб-интерфейс Mailpit доступны через loopback.
4. Сгенерировать Prisma Client и отдельно применить миграции из репозитория. Дождаться успешного завершения миграций перед запуском Nest.
5. Собрать React и запустить Nest теми же командами, что для каркаса.
6. Открыть приложение, запросить регистрационное письмо и перейти по ссылке из Mailpit. После установки пароля войти и открыть пустой календарь.

Для остановки локального окружения сначала завершить Nest через `Ctrl+C`, затем остановить сервисы Compose. Данные PostgreSQL сохраняются в томе между запусками.

[api]: http://localhost:3000/api
[app]: http://localhost:3000/
