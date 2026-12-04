import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { Module } from '@nestjs/common';
import { readWebOrigin } from '../../config/web-origin.js';
import { webOriginToken } from '../../http/web-origin.js';
import { AdminSessions } from './application/admin-sessions.js';
import { AdminGuard } from './presentation/admin.guard.js';
import { AdminLoginController } from './presentation/admin-login.controller.js';

export { AdminGuard, adminCookie } from './presentation/admin.guard.js';

function digestCredentials(login: string, password: string) {
  return createHash('sha256')
    .update(JSON.stringify([login, password]))
    .digest();
}

function createAdminSessions() {
  const login = process.env.ADMIN_LOGIN?.trim();
  const password = process.env.ADMIN_PASSWORD;
  const credentials =
    login && password ? digestCredentials(login, password) : null;
  return new AdminSessions(
    (providedLogin, providedPassword) =>
      credentials !== null &&
      timingSafeEqual(
        credentials,
        digestCredentials(providedLogin, providedPassword),
      ),
    () => randomBytes(32).toString('base64url'),
    Date.now,
  );
}

@Module({
  controllers: [AdminLoginController],
  providers: [
    { provide: webOriginToken, useFactory: readWebOrigin },
    { provide: AdminSessions, useFactory: createAdminSessions },
    AdminGuard,
  ],
  exports: [AdminGuard, AdminSessions, webOriginToken],
})
export class AdminAccessModule {}
