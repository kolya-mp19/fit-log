import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module.js';
import { PrismaService } from '../database/prisma.service.js';
import { MailModule, RegistrationMail } from '../mail/mail.module.js';
import { RequestRegistration } from './application/use-cases/request-registration.js';
import { createRegistrationToken } from './infrastructure/adapters/create-registration-token.js';
import { PrismaRegistrationRepository } from './infrastructure/persistence/prisma-registration.repository.js';
import { RegistrationController } from './presentation/registration.controller.js';

@Module({
  imports: [DatabaseModule, MailModule],
  controllers: [RegistrationController],
  providers: [
    {
      provide: RequestRegistration,
      inject: [PrismaService, RegistrationMail],
      useFactory: (prisma: PrismaService, mail: RegistrationMail) =>
        new RequestRegistration(
          new PrismaRegistrationRepository(prisma),
          mail,
          createRegistrationToken,
          () => new Date(),
        ),
    },
  ],
})
export class AccountsModule {}
