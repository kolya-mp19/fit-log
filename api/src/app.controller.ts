import { Controller, Get } from '@nestjs/common';
import { ApiInternalServerErrorResponse, ApiOkResponse } from '@nestjs/swagger';
import { z } from 'zod';
import { apiErrorSchema } from './app-http.js';
import { AppService } from './app.service.js';

const healthResponseSchema = z.object({ status: z.literal('ok') });

@ApiInternalServerErrorResponse({
  description: 'Внутренняя ошибка API',
  standardSchema: apiErrorSchema,
})
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOkResponse({
    description: 'Приветствие',
    content: { 'text/html': { schema: { type: 'string' } } },
  })
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health')
  @ApiOkResponse({
    description: 'HTTP-сервер отвечает на запросы',
    standardSchema: healthResponseSchema,
  })
  getHealth(): z.infer<typeof healthResponseSchema> {
    return { status: 'ok' };
  }
}
