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
import { ConfirmRegistration } from '../application/use-cases/confirm-registration.js';
import { confirmRegistrationSchema } from '../validation/confirm-registration.schema.js';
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
    private readonly confirmRegistration: ConfirmRegistration,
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
    @Body({ schema: confirmRegistrationSchema })
    body: z.infer<typeof confirmRegistrationSchema>,
  ): Promise<void> {
    const confirmed = await this.confirmRegistration.execute(
      body.token,
      body.password,
    );
    if (!confirmed)
      throw new BadRequestException({ code: 'INVALID_CONFIRMATION_LINK' });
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
