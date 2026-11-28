# Fit Log

Fit Log — личный дневник силовых тренировок. Атлет ведёт календарь занятий, записывает подходы и сравнивает результаты завершённых тренировок. Первая версия работает локально в браузере.

## Локальный запуск

Перед первым запуском установи зависимости по [инструкции для чистого клона][local-development]. Затем в PowerShell из корня репозитория собери React и запусти Nest.

```powershell
pnpm --dir web run build
pnpm --dir api run start:dev
```

Nest раздаёт сборку React из `web/dist` и отвечает на запросы к API.

- [http://localhost:3000/][local-web] открывает интерфейс React.
- [http://localhost:3000/api][local-api] возвращает `Hello World!`.

После изменений в React выполни `pnpm --dir web run build` в другом терминале и обнови страницу. Чтобы остановить Nest, нажми `Ctrl+C` в терминале, где он запущен.

## Документация

- [Требования первой версии][requirements]
- [Сценарии приёмки][acceptance]
- [Словарь предметной области][context]
- [Обзор продукта и журнал ADR][architecture]

[local-web]: http://localhost:3000/
[local-api]: http://localhost:3000/api
[local-development]: docs/architecture/local-development.md
[requirements]: docs/requirements/README.md
[acceptance]: docs/requirements/acceptance.md
[context]: CONTEXT.md
[architecture]: docs/architecture/README.md
