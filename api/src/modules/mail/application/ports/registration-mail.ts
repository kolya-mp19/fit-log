export abstract class RegistrationMail {
  abstract sendRegistrationEmail(email: string, token: string): Promise<void>;
}
