# Fit Log

Локальный запуск требует Node.js 22.13 или новее и pnpm 11.21.0.

## Разработка

```sh
pnpm install
pnpm dev
```

Открой [дневник](http://localhost:5173/calendar). Vite передаёт запросы
к [API](http://localhost:5173/api/health) в NestJS на порту 3000.
Изменения React и NestJS подхватываются автоматически.

## Сборка и запуск

Останови `pnpm dev`, затем выполни команды из корня проекта.

```sh
pnpm build
pnpm start
```

NestJS отдаёт [дневник](http://localhost:3000/calendar) и
[API](http://localhost:3000/api/health) с одного адреса.
