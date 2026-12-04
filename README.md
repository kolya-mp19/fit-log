# Fit Log

Fit Log — личный дневник силовых тренировок. Атлет ведёт календарь занятий, записывает подходы и сравнивает результаты завершённых тренировок. Первая версия работает локально в браузере.

## Локальный запуск

Перед первым запуском установи зависимости по [инструкции для чистого клона][local-development]. Затем в PowerShell из корня репозитория собери React и запусти Nest.

```powershell
pnpm --dir web run build
pnpm --dir api run start:dev
```

Nest раздаёт сборку React из `web/dist` и отвечает на запросы к API.

- На [странице регистрации][local-web] укажи email и открой последнее письмо в [Mailpit][mailpit]. По ссылке задай пароль длиной от шести символов. Сохранение пароля подтверждает email и завершает регистрацию.
- На [странице входа][login] введи подтверждённый email и пароль. Откроется календарь текущего месяца. При перезагрузке страницы приложение проверяет вход.
- [http://localhost:3000/api][local-api] возвращает `Hello World!`.
- На [странице проверки API][health] кнопка «Проверить API» вызывает `GET /api/health` и показывает результат.

Для разработки с автоматическим обновлением React запусти `pnpm --dir web run dev` в отдельном терминале. Vite перенаправит запросы `/api` в Nest. Как обновлять и проверять типы для фронтенда, описано в [инструкции по локальному запуску][local-development].

## Документация

- [Требования первой версии][requirements]
- [Сценарии приёмки][acceptance]
- [Словарь предметной области][context]
- [Обзор продукта и журнал ADR][architecture]
- [Неизменяемый прототип интерфейса][prototype]

[local-web]: http://localhost:3000/
[login]: http://localhost:3000/login
[mailpit]: http://localhost:8025/
[health]: http://localhost:3000/health
[local-api]: http://localhost:3000/api
[local-development]: docs/architecture/local-development.md
[requirements]: docs/requirements/README.md
[acceptance]: docs/requirements/acceptance.md
[context]: CONTEXT.md
[architecture]: docs/architecture/README.md
[prototype]: docs/prototype/README.md
