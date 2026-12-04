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
import { apiErrorSchema } from '../../../app-http.js';
import { RequestRegistration } from '../application/use-cases/request-registration.js';
import { ConfirmRegistration } from '../application/use-cases/confirm-registration.js';
import { confirmRegistrationSchema } from '../validation/confirm-registration.schema.js';
import { requestRegistrationSchema } from '../validation/request-registration.schema.js';

const validationErrorSchema = apiErrorSchema.extend({
  code: z.literal('VALIDATION_ERROR'),
  fieldErrors: apiErrorSchema.shape.fieldErrors.unwrap(),
});
const badRequestSchema = z.object({ code: z.literal('BAD_REQUEST') });

@ApiNoContentResponse({ description: 'Запрос письма регистрации принят' })
@ApiBadRequestResponse({
  description: 'Некорректный запрос регистрации',
  standardSchema: z.discriminatedUnion('code', [
    validationErrorSchema,
    badRequestSchema,
  ]),
})
@ApiInternalServerErrorResponse({
  description: 'Не удалось обработать запрос регистрации',
  standardSchema: z.object({ code: z.literal('INTERNAL_SERVER_ERROR') }),
})
@Controller('auth')
export class RegistrationController {
  constructor(
    private readonly requestRegistration: RequestRegistration,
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
    @Body({ schema: requestRegistrationSchema })
    body: z.infer<typeof requestRegistrationSchema>,
  ): Promise<void> {
    return this.requestRegistration.execute(body.email, 'register');
  }

  @Post('resend-confirmation')
  @HttpCode(HttpStatus.NO_CONTENT)
  resendConfirmation(
    @Body({ schema: requestRegistrationSchema })
    body: z.infer<typeof requestRegistrationSchema>,
  ): Promise<void> {
    return this.requestRegistration.execute(body.email, 'resend');
  }
}
