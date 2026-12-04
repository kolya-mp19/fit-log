import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Header,
  Headers,
  HttpCode,
  HttpException,
  HttpStatus,
  Inject,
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
import { AthleteSession } from '../application/ports/athlete-session.js';
import { LogIn } from '../application/use-cases/log-in.js';
import { loginSchema } from '../validation/login.schema.js';

export const webOriginToken = Symbol('webOrigin');
export const accessCookie = 'fit_log_access';
const refreshCookie = 'fit_log_refresh';
const unauthorizedSchema = z.object({ code: z.literal('UNAUTHORIZED') });

@ApiInternalServerErrorResponse({
  standardSchema: z.object({ code: z.literal('INTERNAL_SERVER_ERROR') }),
})
@Controller('auth')
export class LoginController {
  constructor(
    private readonly login: LogIn,
    private readonly session: AthleteSession,
    @Inject(webOriginToken) private readonly webOrigin: URL,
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
  @ApiForbiddenResponse({
    standardSchema: z.object({ code: z.literal('FORBIDDEN') }),
  })
  @ApiUnauthorizedResponse({ standardSchema: unauthorizedSchema })
  @ApiTooManyRequestsResponse({
    standardSchema: z.object({ code: z.literal('ACCOUNT_LOCKED') }),
  })
  async logIn(
    @Body({ schema: loginSchema }) body: z.infer<typeof loginSchema>,
    @Headers('origin') origin: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    if (origin !== this.webOrigin.origin)
      throw new ForbiddenException({ code: 'FORBIDDEN' });
    const tokens = await this.login.execute(body.email, body.password);
    if (tokens === 'invalid')
      throw new UnauthorizedException({ code: 'UNAUTHORIZED' });
    if (tokens === 'locked')
      throw new HttpException(
        { code: 'ACCOUNT_LOCKED' },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    const options = {
      httpOnly: true,
      sameSite: 'lax',
      secure: this.webOrigin.protocol === 'https:',
    } as const;
    response.cookie(accessCookie, tokens.access.value, {
      ...options,
      path: '/api',
      expires: tokens.access.expires,
    });
    response.cookie(refreshCookie, tokens.refresh.value, {
      ...options,
      path: '/api/auth/refresh',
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
  async getCurrentAthlete(@Headers('cookie') cookies: string | undefined) {
    const token = parseCookie(cookies ?? '')[accessCookie];
    const identity = token && (await this.session.readAccess(token));
    if (!identity) throw new UnauthorizedException({ code: 'UNAUTHORIZED' });
    return identity;
  }
}
