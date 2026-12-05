import { Module } from '@nestjs/common';
import { readWebOrigin } from '../../config/web-origin.js';
import { randomBytes } from 'node:crypto';
import { hash as hashPassword, verify } from '@node-rs/argon2';
import { DatabaseModule, providePrismaRepository } from '../database/database.module.js';
import type { EmailLinkRepository } from './application/ports/account-email.js';
import type { LoginRepository } from './application/ports/login.js';
import type { PasswordByLinkRepository } from './application/ports/password-by-link.js';
import { MailModule, AccountMail } from '../mail/mail.module.js';
import { RequestAccountEmail } from './application/use-cases/request-account-email.js';
import { createEmailToken, hashEmailToken } from './infrastructure/adapters/create-email-token.js';
import { SetPasswordByLink } from './application/use-cases/set-password-by-link.js';
import { PrismaEmailLinkRepository } from './infrastructure/persistence/prisma-email-link.repository.js';
import { RegistrationController } from './presentation/registration.controller.js';
import { LogIn } from './application/use-cases/log-in.js';
import { RefreshSession } from './application/use-cases/refresh-session.js';
import { AthleteSession } from './application/ports/athlete-session.js';
import { JwtAthleteSession } from './infrastructure/adapters/jwt-athlete-session.js';
import { PrismaLoginRepository } from './infrastructure/persistence/prisma-login.repository.js';
import { LoginController } from './presentation/login.controller.js';
import { AthleteHttpAccess } from '../../http/athlete-http-access.js';
import { webOriginToken } from '../../http/web-origin.js';

@Module({
  imports: [DatabaseModule, MailModule],
  controllers: [RegistrationController, LoginController],
  exports: [AthleteHttpAccess],
  providers: [
    {
      provide: AthleteHttpAccess,
      inject: [AthleteSession, webOriginToken],
      useFactory: (session: AthleteSession, webOrigin: URL) => new AthleteHttpAccess(session, webOrigin),
    },
    {
      provide: webOriginToken,
      useFactory: readWebOrigin,
    },
    {
      provide: AthleteSession,
      useFactory: () => new JwtAthleteSession(process.env.JWT_SECRET),
    },
    providePrismaRepository(PrismaLoginRepository),
    {
      provide: RefreshSession,
      inject: [AthleteSession],
      useFactory: (session: AthleteSession) => new RefreshSession(session, () => new Date()),
    },
    {
      provide: LogIn,
      inject: [PrismaLoginRepository, AthleteSession],
      useFactory: async (repository: LoginRepository, session: AthleteSession) => {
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
    providePrismaRepository(PrismaEmailLinkRepository),
    {
      provide: SetPasswordByLink,
      inject: [PrismaEmailLinkRepository],
      useFactory: (repository: PasswordByLinkRepository) => new SetPasswordByLink(repository, hashEmailToken, hashPassword),
    },
    {
      provide: RequestAccountEmail,
      inject: [PrismaEmailLinkRepository, AccountMail],
      useFactory: (repository: EmailLinkRepository, mail: AccountMail) =>
        new RequestAccountEmail(repository, mail, createEmailToken, () => new Date()),
    },
  ],
})
export class AccountsModule {}
