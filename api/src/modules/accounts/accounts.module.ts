import { Module } from '@nestjs/common';
import { hash as hashPassword } from '@node-rs/argon2';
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

@Module({
  imports: [DatabaseModule, MailModule],
  controllers: [RegistrationController],
  providers: [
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
