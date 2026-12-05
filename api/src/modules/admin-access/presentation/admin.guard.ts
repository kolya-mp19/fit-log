import { Inject, Injectable, UnauthorizedException, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { parseCookie } from 'cookie';
import type { Request } from 'express';
import { verifyWebOrigin, webOriginToken } from '../../../http/web-origin.js';
import { AdminSessions } from '../application/admin-sessions.js';

export const adminCookie = 'fit_log_admin';

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(
    private readonly sessions: AdminSessions,
    @Inject(webOriginToken) private readonly webOrigin: URL,
  ) {}

  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<Request>();

    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
      verifyWebOrigin(this.webOrigin, request.headers.origin);
    }

    const token = parseCookie(request.headers.cookie ?? '')[adminCookie];

    if (!this.sessions.isActive(token)) {
      throw new UnauthorizedException({ code: 'UNAUTHORIZED' });
    }

    return true;
  }
}
