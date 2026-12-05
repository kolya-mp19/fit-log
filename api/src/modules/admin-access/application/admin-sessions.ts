const sessionLifetimeMs = 60 * 60 * 1000;

export class AdminSessions {
  private readonly expirations = new Map<string, number>();

  constructor(
    private readonly verifyCredentials: (login: string, password: string) => boolean,
    private readonly createToken: () => string,
    private readonly now: () => number,
  ) {}

  logIn(login: string, password: string) {
    if (!this.verifyCredentials(login, password)) {
      return null;
    }

    const now = this.now();
    for (const [token, expires] of this.expirations) {
      if (expires <= now) {
        this.expirations.delete(token);
      }
    }

    const expiresAt = now + sessionLifetimeMs;
    const token = this.createToken();
    this.expirations.set(token, expiresAt);

    return { token, expiresAt };
  }

  isActive(token: string | undefined) {
    const expiresAt = token && this.expirations.get(token);
    return typeof expiresAt === 'number' && expiresAt > this.now();
  }

  logOut(token: string | undefined) {
    if (token !== undefined) {
      this.expirations.delete(token);
    }
  }
}
