import { Module } from '@nestjs/common';
import {
  Mailer,
  MailModule as NestMailModule,
  SmtpTransport,
} from '@nestjs/mail';
import { RegistrationMail } from './application/ports/registration-mail.js';
import { SmtpRegistrationMail } from './infrastructure/adapters/smtp-registration-mail.js';

export { RegistrationMail };

@Module({
  imports: [
    NestMailModule.forRootAsync({
      useFactory: () => ({
        transport: new SmtpTransport({
          url: process.env.SMTP_URL ?? 'smtp://127.0.0.1:1025',
        }),
        from: 'Fit Log <noreply@fit-log.test>',
      }),
    }),
  ],
  providers: [
    {
      provide: RegistrationMail,
      inject: [Mailer],
      useFactory: (mailer: Mailer) =>
        new SmtpRegistrationMail(
          mailer,
          new URL(process.env.WEB_ORIGIN ?? 'http://localhost:3000'),
        ),
    },
  ],
  exports: [RegistrationMail],
})
export class MailModule {}
