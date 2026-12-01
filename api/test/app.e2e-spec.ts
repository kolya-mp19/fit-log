import { Test, TestingModule } from '@nestjs/testing';
import { Body, Controller, Post, type INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { z } from 'zod';
import { configureHttpApp } from '../src/app-http.js';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/modules/database/prisma.service.js';

const requestSchema = z.object({ name: z.string().min(1) });

@Controller('validation-test')
class ValidationTestController {
  @Post()
  echo(@Body({ schema: requestSchema }) body: z.infer<typeof requestSchema>) {
    return body;
  }
}

describe('HTTP API (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [ValidationTestController],
    })
      .overrideProvider(PrismaService)
      .useValue({})
      .compile();

    app = moduleFixture.createNestApplication();
    configureHttpApp(app);
    await app.init();
  });

  it('serves the existing greeting under /api', () => {
    return request(app.getHttpServer())
      .get('/api')
      .expect(200)
      .expect('Hello World!');
  });

  it('returns the health response as JSON', () => {
    return request(app.getHttpServer())
      .get('/api/health')
      .expect('Content-Type', /application\/json/)
      .expect(200, { status: 'ok' });
  });

  it('returns an error code for an unknown API route', () => {
    return request(app.getHttpServer())
      .get('/api/unknown')
      .expect(404, { code: 'NOT_FOUND' });
  });

  it('returns field errors for invalid request bodies', () => {
    return request(app.getHttpServer())
      .post('/api/validation-test')
      .send({ name: '' })
      .expect(400, {
        code: 'VALIDATION_ERROR',
        fieldErrors: [{ path: ['name'], code: 'INVALID_VALUE' }],
      });
  });

  it('exports the request schema used by validation', () => {
    const metadata = new DocumentBuilder().setTitle('Fit Log API').build();
    const document = SwaggerModule.createDocument(app, metadata);

    expect(
      document.paths['/api/validation-test']?.post?.requestBody,
    ).toMatchObject({
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['name'],
            properties: { name: { type: 'string', minLength: 1 } },
          },
        },
      },
    });
  });

  afterEach(async () => {
    await app.close();
  });
});
