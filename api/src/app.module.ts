import { resolve } from 'node:path';
import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { ServeStaticModule } from '@nestjs/serve-static';
import { apiPath } from './app-http.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AccountsModule } from './modules/accounts/accounts.module.js';
import { ExerciseCatalogModule } from './modules/exercise-catalog/exercise-catalog.module.js';
import { WorkoutsModule } from './modules/workouts/workouts.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com,
    // then run `npx @nestjs/observe link` to write your key pair into .env.
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'api',
    }),
    AccountsModule,
    ExerciseCatalogModule,
    WorkoutsModule,
    ServeStaticModule.forRoot({
      rootPath: resolve(import.meta.dirname, '../../web/dist'),
      exclude: apiPath,
    }),
  ],
  controllers: [AppController],
  providers: [{ provide: AppService, useFactory: () => new AppService() }],
})
export class AppModule {}
