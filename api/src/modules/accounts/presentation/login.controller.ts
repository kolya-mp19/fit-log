import {
  Body,
  Controller,
  Get,
  Header,
  Headers,
  HttpCode,
  HttpException,
  HttpStatus,
  Post,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiCookieAuth,
  ApiOperation,
  ApiForbiddenResponse,
  ApiInternalServerErrorResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { parseCookie } from 'cookie';
import type { Response } from 'express';
import { z } from 'zod';
import { validationErrorSchema, badRequestSchema } from '../../../app-http.js';
import type { AthleteTokens } from '../application/ports/athlete-session.js';
import {
  accessCookie,
  AthleteHttpAccess,
} from '../../../http/athlete-http-access.js';
import { LogIn } from '../application/use-cases/log-in.js';
import { RefreshSession } from '../application/use-cases/refresh-session.js';
import { loginSchema } from '../validation/login.schema.js';

export const refreshCookie = 'fit_log_refresh';
const sessionCookiePaths = {
  [accessCookie]: '/api',
  [refreshCookie]: '/api/auth/refresh',
} as const;
const unauthorizedSchema = z.object({ code: z.literal('UNAUTHORIZED') });
const forbiddenSchema = z.object({ code: z.literal('FORBIDDEN') });

@ApiInternalServerErrorResponse({
  standardSchema: z.object({ code: z.literal('INTERNAL_SERVER_ERROR') }),
})
@Controller('auth')
export class LoginController {
  constructor(
    private readonly login: LogIn,
    private readonly refresh: RefreshSession,
    private readonly access: AthleteHttpAccess,
  ) {}

  @Post('login')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    description:
      'Для входа нужен заголовок Origin с настроенным адресом веб-интерфейса (WEB_ORIGIN). Браузер передаёт его автоматически.',
  })
  @ApiNoContentResponse({
    description:
      'Вход выполнен. Ответ устанавливает HttpOnly cookies fit_log_access и fit_log_refresh.',
  })
  @ApiBadRequestResponse({
    standardSchema: z.discriminatedUnion('code', [
      validationErrorSchema,
      badRequestSchema,
    ]),
  })
  @ApiForbiddenResponse({ standardSchema: forbiddenSchema })
  @ApiUnauthorizedResponse({ standardSchema: unauthorizedSchema })
  @ApiTooManyRequestsResponse({
    standardSchema: z.object({ code: z.literal('ACCOUNT_LOCKED') }),
  })
  async logIn(
    @Body({ schema: loginSchema }) body: z.infer<typeof loginSchema>,
    @Headers('origin') origin: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    this.access.verifyOrigin(origin);
    const tokens = await this.login.execute(body.email, body.password);
    if (tokens === 'invalid')
      throw new UnauthorizedException({ code: 'UNAUTHORIZED' });
    if (tokens === 'locked')
      throw new HttpException(
        { code: 'ACCOUNT_LOCKED' },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    this.setSessionCookies(response, tokens);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Header('Cache-Control', 'no-store')
  @ApiCookieAuth(refreshCookie)
  @ApiOperation({
    description:
      'Продлевает вход по refresh-cookie до исходного срока. Требует Origin веб-интерфейса.',
  })
  @ApiNoContentResponse({
    description: 'Установлена новая пара HttpOnly cookies.',
  })
  @ApiUnauthorizedResponse({ standardSchema: unauthorizedSchema })
  @ApiForbiddenResponse({ standardSchema: forbiddenSchema })
  async refreshSession(
    @Headers('origin') origin: string | undefined,
    @Headers('cookie') cookies: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    this.access.verifyOrigin(origin);
    const token = parseCookie(cookies ?? '')[refreshCookie];
    const tokens = token && (await this.refresh.execute(token));
    if (!tokens) throw new UnauthorizedException({ code: 'UNAUTHORIZED' });
    this.setSessionCookies(response, tokens);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    description: 'Выход из текущего браузера. Требует Origin веб-интерфейса.',
  })
  @ApiNoContentResponse({ description: 'Обе cookies входа очищены.' })
  @ApiForbiddenResponse({ standardSchema: forbiddenSchema })
  logOut(
    @Headers('origin') origin: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): void {
    this.access.verifyOrigin(origin);
    response.clearCookie(accessCookie, this.getCookieOptions(accessCookie));
    response.clearCookie(refreshCookie, this.getCookieOptions(refreshCookie));
  }

  private getCookieOptions(name: keyof typeof sessionCookiePaths) {
    return {
      path: sessionCookiePaths[name],
      httpOnly: true,
      sameSite: 'lax',
      secure: this.access.webOrigin.protocol === 'https:',
    } as const;
  }

  private setSessionCookies(response: Response, tokens: AthleteTokens) {
    response.cookie(accessCookie, tokens.access.value, {
      ...this.getCookieOptions(accessCookie),
      expires: tokens.access.expires,
    });
    response.cookie(refreshCookie, tokens.refresh.value, {
      ...this.getCookieOptions(refreshCookie),
      expires: tokens.refresh.expires,
    });
  }

  @Get('me')
  @ApiCookieAuth()
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({
    standardSchema: z.object({ id: z.int().positive(), email: z.email() }),
  })
  @ApiUnauthorizedResponse({ standardSchema: unauthorizedSchema })
  getCurrentAthlete(@Headers('cookie') cookies: string | undefined) {
    return this.access.requireAthlete(cookies);
  }
}
