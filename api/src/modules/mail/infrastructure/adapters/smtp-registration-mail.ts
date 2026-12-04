import type { Mailer } from '@nestjs/mail';
import type { RegistrationMail } from '../../application/ports/registration-mail.js';

export class SmtpRegistrationMail implements RegistrationMail {
  constructor(
    private readonly mailer: Mailer,
    private readonly webOrigin: URL,
  ) {}

  async sendRegistrationEmail(email: string, token: string): Promise<void> {
    const confirmationUrl = new URL('/confirm-email', this.webOrigin);
    confirmationUrl.searchParams.set('token', token);

    await this.mailer.send({
      to: email,
      subject: 'Регистрация в Fit Log',
      text: `Чтобы задать пароль и завершить регистрацию в Fit Log, откройте ссылку:\n\n${confirmationUrl.href}`,
    });
  }
}
