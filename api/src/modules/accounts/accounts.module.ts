import { Module } from '@nestjs/common';
import { readWebOrigin } from '../../config/web-origin.js';
import { randomBytes } from 'node:crypto';
import { hash as hashPassword, verify } from '@node-rs/argon2';
import { DatabaseModule } from '../database/database.module.js';
import { PrismaService } from '../database/prisma.service.js';
import { MailModule, RegistrationMail } from '../mail/mail.module.js';
import { RequestRegistration } from './application/use-cases/request-registration.js';
import {
  createRegistrationToken,
  hashRegistrationToken,
} from './infrastructure/adapters/create-registration-token.js';
import { ConfirmRegistration } from './application/use-cases/confirm-registration.js';
import { PrismaRegistrationRepository } from './infrastructure/persistence/prisma-registration.repository.js';
import { RegistrationController } from './presentation/registration.controller.js';
import { LogIn } from './application/use-cases/log-in.js';
import { RefreshSession } from './application/use-cases/refresh-session.js';
import { AthleteSession } from './application/ports/athlete-session.js';
import { JwtAthleteSession } from './infrastructure/adapters/jwt-athlete-session.js';
import { PrismaLoginRepository } from './infrastructure/persistence/prisma-login.repository.js';
import {
  LoginController,
  webOriginToken,
} from './presentation/login.controller.js';

@Module({
  imports: [DatabaseModule, MailModule],
  controllers: [RegistrationController, LoginController],
  providers: [
    {
      provide: webOriginToken,
      useFactory: readWebOrigin,
    },
    {
      provide: AthleteSession,
      useFactory: () => new JwtAthleteSession(process.env.JWT_SECRET),
    },
    {
      provide: PrismaLoginRepository,
      inject: [PrismaService],
      useFactory: (prisma: PrismaService) => new PrismaLoginRepository(prisma),
    },
    {
      provide: RefreshSession,
      inject: [PrismaLoginRepository, AthleteSession],
      useFactory: (
        repository: PrismaLoginRepository,
        session: AthleteSession,
      ) => new RefreshSession(repository, session, () => new Date()),
    },
    {
      provide: LogIn,
      inject: [PrismaLoginRepository, AthleteSession],
      useFactory: async (
        repository: PrismaLoginRepository,
        session: AthleteSession,
      ) => {
        // Unknown and unconfirmed addresses incur the same verification cost.
        const dummyHash = await hashPassword(randomBytes(32));
        return new LogIn(
          repository,
          (hash, password) => verify(hash ?? dummyHash, password),
          () => new Date(),
          session,
        );
      },
    },
    {
      provide: PrismaRegistrationRepository,
      inject: [PrismaService],
      useFactory: (prisma: PrismaService) =>
        new PrismaRegistrationRepository(prisma),
    },
    {
      provide: ConfirmRegistration,
      inject: [PrismaRegistrationRepository],
      useFactory: (repository: PrismaRegistrationRepository) =>
        new ConfirmRegistration(
          repository,
          hashRegistrationToken,
          hashPassword,
        ),
    },
    {
      provide: RequestRegistration,
      inject: [PrismaRegistrationRepository, RegistrationMail],
      useFactory: (
        repository: PrismaRegistrationRepository,
        mail: RegistrationMail,
      ) =>
        new RequestRegistration(
          repository,
          mail,
          createRegistrationToken,
          () => new Date(),
        ),
    },
  ],
})
export class AccountsModule {}
