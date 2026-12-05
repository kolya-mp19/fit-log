import { NestFactory } from '@nestjs/core';
import { configureHttpApp } from './app-http.js';
import { AppModule, ObserveInstrument } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });
  app.enableShutdownHooks();
  configureHttpApp(app);
  await app.listen(process.env.PORT ?? 3000);
}

await bootstrap();
