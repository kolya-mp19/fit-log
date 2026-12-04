import {
  Body,
  Controller,
  Header,
  Headers,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { parseCookie } from 'cookie';
import type { Response } from 'express';
import { z } from 'zod';
import { badRequestSchema, validationErrorSchema } from '../../../app-http.js';
import { verifyWebOrigin, webOriginToken } from '../../../http/web-origin.js';
import { AdminSessions } from '../application/admin-sessions.js';
import { adminLoginSchema } from '../validation/admin-login.schema.js';
import { adminCookie } from './admin.guard.js';

@Controller('admin')
@ApiForbiddenResponse({
  standardSchema: z.object({ code: z.literal('FORBIDDEN') }),
})
export class AdminLoginController {
  constructor(
    private readonly sessions: AdminSessions,
    @Inject(webOriginToken) private readonly webOrigin: URL,
  ) {}

  @Post('login')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Header('Cache-Control', 'no-store')
  @ApiNoContentResponse({
    description: 'Установлена HttpOnly cookie сессии администратора.',
  })
  @ApiBadRequestResponse({
    standardSchema: z.discriminatedUnion('code', [
      validationErrorSchema,
      badRequestSchema,
    ]),
  })
  @ApiUnauthorizedResponse({
    standardSchema: z.object({ code: z.literal('UNAUTHORIZED') }),
  })
  logIn(
    @Body({ schema: adminLoginSchema }) body: z.infer<typeof adminLoginSchema>,
    @Headers('origin') origin: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ) {
    verifyWebOrigin(this.webOrigin, origin);
    const session = this.sessions.logIn(body.login, body.password);
    if (!session) throw new UnauthorizedException({ code: 'UNAUTHORIZED' });
    response.cookie(adminCookie, session.token, {
      ...this.cookieOptions,
      expires: new Date(session.expiresAt),
    });
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Header('Cache-Control', 'no-store')
  @ApiNoContentResponse({ description: 'Сессия администратора завершена.' })
  logOut(
    @Headers('origin') origin: string | undefined,
    @Headers('cookie') cookies: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ) {
    verifyWebOrigin(this.webOrigin, origin);
    this.sessions.logOut(parseCookie(cookies ?? '')[adminCookie]);
    response.clearCookie(adminCookie, this.cookieOptions);
  }

  private get cookieOptions() {
    return {
      path: '/api/admin',
      httpOnly: true,
      sameSite: 'strict',
      secure: this.webOrigin.protocol === 'https:',
    } as const;
  }
}
