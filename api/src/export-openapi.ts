import { writeFile } from 'node:fs/promises';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { configureHttpApp } from './app-http.js';
import { AppModule } from './app.module.js';
import { accessCookie } from './http/athlete-http-access.js';
import { refreshCookie } from './modules/accounts/presentation/login.controller.js';
import { adminCookie } from './modules/admin-access/admin-access.module.js';

const app = await NestFactory.create(AppModule, {
  preview: true,
  logger: false,
  abortOnError: false,
});

try {
  configureHttpApp(app);
  const config = new DocumentBuilder()
    .setTitle('Fit Log API')
    .addCookieAuth(accessCookie)
    .addCookieAuth(refreshCookie, undefined, refreshCookie)
    .addCookieAuth(adminCookie, undefined, adminCookie)
    .build();
  const document = SwaggerModule.createDocument(app, config);
  await writeFile(
    new URL('./openapi.json', import.meta.url),
    JSON.stringify(document, null, 2) + '\n',
  );
} finally {
  await app.close();
}
