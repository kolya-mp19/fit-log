import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiInternalServerErrorResponse,
  ApiNoContentResponse,
} from '@nestjs/swagger';
import { z } from 'zod';
import { apiErrorSchema } from '../../../app-http.js';
import { RequestRegistration } from '../application/use-cases/request-registration.js';
import { requestRegistrationSchema } from '../validation/request-registration.schema.js';

@ApiNoContentResponse({ description: 'Запрос письма регистрации принят' })
@ApiBadRequestResponse({
  description: 'Некорректный запрос регистрации',
  standardSchema: z.discriminatedUnion('code', [
    apiErrorSchema.extend({
      code: z.literal('VALIDATION_ERROR'),
      fieldErrors: apiErrorSchema.shape.fieldErrors.unwrap(),
    }),
    z.object({ code: z.literal('BAD_REQUEST') }),
  ]),
})
@ApiInternalServerErrorResponse({
  description: 'Не удалось обработать запрос регистрации',
  standardSchema: z.object({ code: z.literal('INTERNAL_SERVER_ERROR') }),
})
@Controller('auth')
export class RegistrationController {
  constructor(private readonly requestRegistration: RequestRegistration) {}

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
