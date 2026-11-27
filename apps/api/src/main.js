import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { mountAdmin } from './admin/mount-admin.js';
import { AppModule } from './app.module.js';
import { serveWeb } from './serve-web.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.enableShutdownHooks();

  if (process.env.ADMINJS_PROBE === '1') {
    await mountAdmin(app);
  }

  if (process.argv.includes('--serve-web')) {
    app.use(serveWeb());
  }

  await app.listen(3000, '127.0.0.1');
}

bootstrap();
