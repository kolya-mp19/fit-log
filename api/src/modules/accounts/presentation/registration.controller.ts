import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiInternalServerErrorResponse,
  ApiNoContentResponse,
} from '@nestjs/swagger';
import { z } from 'zod';
import { validationErrorSchema, badRequestSchema } from '../../../app-http.js';
import { RequestAccountEmail } from '../application/use-cases/request-account-email.js';
import { SetPasswordByLink } from '../application/use-cases/set-password-by-link.js';
import { setPasswordByLinkSchema } from '../validation/set-password-by-link.schema.js';
import { accountEmailSchema } from '../validation/account-email.schema.js';

@ApiNoContentResponse({ description: 'Запрос письма регистрации принят' })
@ApiBadRequestResponse({
  description: 'Некорректный запрос',
  standardSchema: z.discriminatedUnion('code', [
    validationErrorSchema,
    badRequestSchema,
  ]),
})
@ApiInternalServerErrorResponse({
  description: 'Не удалось обработать запрос',
  standardSchema: z.object({ code: z.literal('INTERNAL_SERVER_ERROR') }),
})
@Controller('auth')
export class RegistrationController {
  constructor(
    private readonly requestAccountEmail: RequestAccountEmail,
    private readonly setPasswordByLink: SetPasswordByLink,
  ) {}

  @Post('confirm-email')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Пароль сохранён, email подтверждён' })
  @ApiBadRequestResponse({
    description: 'Некорректный запрос или недействительная ссылка регистрации',
    standardSchema: z.discriminatedUnion('code', [
      validationErrorSchema,
      badRequestSchema,
      z.object({ code: z.literal('INVALID_CONFIRMATION_LINK') }),
    ]),
  })
  async confirmEmail(
    @Body({ schema: setPasswordByLinkSchema })
    body: z.infer<typeof setPasswordByLinkSchema>,
  ): Promise<void> {
    const confirmed = await this.setPasswordByLink.execute(
      body.token,
      body.password,
      'REGISTRATION',
    );
    if (!confirmed)
      throw new BadRequestException({ code: 'INVALID_CONFIRMATION_LINK' });
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Новый пароль сохранён' })
  @ApiBadRequestResponse({
    description:
      'Некорректный запрос или недействительная ссылка восстановления',
    standardSchema: z.discriminatedUnion('code', [
      validationErrorSchema,
      badRequestSchema,
      z.object({ code: z.literal('INVALID_RESET_LINK') }),
    ]),
  })
  async resetPassword(
    @Body({ schema: setPasswordByLinkSchema })
    body: z.infer<typeof setPasswordByLinkSchema>,
  ): Promise<void> {
    const saved = await this.setPasswordByLink.execute(
      body.token,
      body.password,
      'PASSWORD_RESET',
    );
    if (!saved) throw new BadRequestException({ code: 'INVALID_RESET_LINK' });
  }

  @Post('register')
  @HttpCode(HttpStatus.NO_CONTENT)
  register(
    @Body({ schema: accountEmailSchema })
    body: z.infer<typeof accountEmailSchema>,
  ): Promise<void> {
    return this.requestAccountEmail.execute(body.email, 'register');
  }

  @Post('resend-confirmation')
  @HttpCode(HttpStatus.NO_CONTENT)
  resendConfirmation(
    @Body({ schema: accountEmailSchema })
    body: z.infer<typeof accountEmailSchema>,
  ): Promise<void> {
    return this.requestAccountEmail.execute(body.email, 'resend');
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Запрос письма восстановления принят' })
  requestPasswordReset(
    @Body({ schema: accountEmailSchema })
    body: z.infer<typeof accountEmailSchema>,
  ): Promise<void> {
    return this.requestAccountEmail.execute(body.email, 'password-reset');
  }
}
