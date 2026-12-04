import {
  BadRequestException,
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  StandardSchemaValidationPipe,
  type ArgumentsHost,
  type INestApplication,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import type { Request } from 'express';
import { z } from 'zod';

const apiPrefix = 'api';
export const apiPath = new RegExp(`^/${apiPrefix}(?:[/?]|$)`);

export const apiErrorSchema = z.object({
  code: z.string(),
  fieldErrors: z
    .array(
      z.object({
        path: z.array(z.union([z.string(), z.number()])),
        code: z.string(),
      }),
    )
    .optional(),
});

export const validationErrorSchema = apiErrorSchema.extend({
  code: z.literal('VALIDATION_ERROR'),
  fieldErrors: apiErrorSchema.shape.fieldErrors.unwrap(),
});
export const badRequestSchema = z.object({ code: z.literal('BAD_REQUEST') });

@Catch()
class ApiExceptionFilter extends BaseExceptionFilter<unknown> {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  override catch(exception: unknown, host: ArgumentsHost) {
    const request = host.switchToHttp().getRequest<Request>();
    if (!apiPath.test(request.originalUrl)) {
      super.catch(exception, host);
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const error = apiErrorSchema.safeParse(exception.getResponse());
      const body = error.success
        ? error.data
        : { code: exception.errorCode ?? HttpStatus[status] ?? 'HTTP_ERROR' };
      super.catch(new HttpException(body, status), host);
      return;
    }

    const status = this.isHttpError(exception)
      ? exception.statusCode
      : HttpStatus.INTERNAL_SERVER_ERROR;
    if (status >= 500) {
      this.logger.error(exception);
    }
    super.catch(
      new HttpException({ code: HttpStatus[status] ?? 'HTTP_ERROR' }, status),
      host,
    );
  }
}

export function configureHttpApp(app: INestApplication) {
  app.setGlobalPrefix(apiPrefix);
  app.useGlobalFilters(new ApiExceptionFilter(app.getHttpAdapter()));
  app.useGlobalPipes(
    new StandardSchemaValidationPipe({
      exceptionFactory: (issues) => {
        const error = {
          code: 'VALIDATION_ERROR',
          fieldErrors: issues.map(({ path }) => ({
            path: (path ?? []).map((segment) => {
              const key = typeof segment === 'object' ? segment.key : segment;
              return typeof key === 'number' ? key : String(key);
            }),
            code: 'INVALID_VALUE',
          })),
        } satisfies z.infer<typeof apiErrorSchema>;
        return new BadRequestException(error);
      },
    }),
  );
}
