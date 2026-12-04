import { errors, jwtVerify, SignJWT } from 'jose';
import { z } from 'zod';
import { AthleteSession } from '../../application/ports/athlete-session.js';
import type { SessionAthlete } from '../../application/ports/login.js';
import type { SessionLifetime } from '../../domain/session-lifetime.js';

const issuer = 'fit-log';
const algorithm = 'HS256';
const accessAudience = 'athlete-access';
const refreshAudience = 'athlete-refresh';
const sessionClaims = z.object({
  sub: z
    .string()
    .regex(/^[1-9]\d*$/)
    .transform(Number)
    .pipe(z.int().positive()),
  email: z.string(),
  exp: z.int(),
  // Sessions issued before password versioning belong to the initial version.
  passwordVersion: z.int().nonnegative().default(0),
});

export class JwtAthleteSession extends AthleteSession {
  private readonly key: Uint8Array;

  constructor(secret: string | undefined) {
    super();
    this.key = new TextEncoder().encode(secret);
    if (this.key.length < 32)
      throw new Error('JWT_SECRET must contain at least 32 bytes');
  }

  async issue(athlete: SessionAthlete, lifetime: SessionLifetime) {
    const sign = async (audience: string, expiration: number) => {
      const claims =
        audience === refreshAudience
          ? { email: athlete.email, passwordVersion: athlete.passwordVersion }
          : { email: athlete.email };
      const value = await new SignJWT(claims)
        .setProtectedHeader({ alg: algorithm, typ: 'JWT' })
        .setIssuer(issuer)
        .setAudience(audience)
        .setSubject(String(athlete.id))
        .setIssuedAt(lifetime.issuedAt)
        .setExpirationTime(expiration)
        .sign(this.key);
      return { value, expires: new Date(expiration * 1000) };
    };
    const [access, refresh] = await Promise.all([
      sign(accessAudience, lifetime.accessExpiresAt),
      sign(refreshAudience, lifetime.refreshExpiresAt),
    ]);
    return { access, refresh };
  }

  async readAccess(token: string) {
    const claims = await this.verifyClaims(token, accessAudience);
    return claims && { id: claims.sub, email: claims.email };
  }

  async readRefresh(token: string) {
    const claims = await this.verifyClaims(token, refreshAudience);
    return (
      claims && {
        athlete: {
          id: claims.sub,
          email: claims.email,
          passwordVersion: claims.passwordVersion,
        },
        expiresAt: claims.exp,
      }
    );
  }

  private async verifyClaims(token: string, audience: string) {
    try {
      const { payload } = await jwtVerify(token, this.key, {
        algorithms: [algorithm],
        issuer,
        audience,
        requiredClaims: ['sub', 'iat', 'exp', 'email'],
      });
      const claims = sessionClaims.safeParse(payload);
      return claims.success ? claims.data : null;
    } catch (error) {
      if (error instanceof errors.JOSEError) return null;
      throw error;
    }
  }
}
