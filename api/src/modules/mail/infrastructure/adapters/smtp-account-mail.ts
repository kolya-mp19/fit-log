import type { Mailer } from '@nestjs/mail';
import type {
  AccountMail,
  AccountMailPurpose,
} from '../../application/ports/account-mail.js';

const templates = {
  registration: {
    path: '/confirm-email',
    subject: 'Регистрация в Fit Log',
    instructions:
      'Чтобы задать пароль и завершить регистрацию в Fit Log, откройте ссылку:',
  },
  'password-reset': {
    path: '/reset-password',
    subject: 'Восстановление пароля в Fit Log',
    instructions:
      'Чтобы задать новый пароль, откройте ссылку в течение 30 минут:',
  },
};

export class SmtpAccountMail implements AccountMail {
  constructor(
    private readonly mailer: Mailer,
    private readonly webOrigin: URL,
  ) {}

  async sendAccountEmail(
    email: string,
    token: string,
    purpose: AccountMailPurpose,
  ): Promise<void> {
    const template = templates[purpose];
    const link = new URL(template.path, this.webOrigin);
    link.searchParams.set('token', token);

    await this.mailer.send({
      to: email,
      subject: template.subject,
      text: `${template.instructions}\n\n${link.href}`,
    });
  }
}
