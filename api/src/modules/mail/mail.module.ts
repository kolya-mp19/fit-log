import { Module } from '@nestjs/common';
import { readWebOrigin } from '../../config/web-origin.js';
import {
  Mailer,
  MailModule as NestMailModule,
  SmtpTransport,
} from '@nestjs/mail';
import { AccountMail } from './application/ports/account-mail.js';
import { SmtpAccountMail } from './infrastructure/adapters/smtp-account-mail.js';

export { AccountMail };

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
      provide: AccountMail,
      inject: [Mailer],
      useFactory: (mailer: Mailer) =>
        new SmtpAccountMail(mailer, readWebOrigin()),
    },
  ],
  exports: [AccountMail],
})
export class MailModule {}
