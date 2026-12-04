import { errors, jwtVerify, SignJWT } from 'jose';
import { AthleteSession } from '../../application/ports/athlete-session.js';
import type { AthleteIdentity } from '../../application/ports/login.js';

const issuer = 'fit-log';
const algorithm = 'HS256';
const accessAudience = 'athlete-access';
const refreshAudience = 'athlete-refresh';

export class JwtAthleteSession extends AthleteSession {
  private readonly key: Uint8Array;

  constructor(secret: string | undefined) {
    super();
    this.key = new TextEncoder().encode(secret);
    if (this.key.length < 32)
      throw new Error('JWT_SECRET must contain at least 32 bytes');
  }

  async issue(identity: AthleteIdentity) {
    const issuedAt = Math.floor(Date.now() / 1000);
    const sign = async (audience: string, lifetimeSeconds: number) => {
      const expiration = issuedAt + lifetimeSeconds;
      const value = await new SignJWT({ email: identity.email })
        .setProtectedHeader({ alg: algorithm, typ: 'JWT' })
        .setIssuer(issuer)
        .setAudience(audience)
        .setSubject(String(identity.id))
        .setIssuedAt(issuedAt)
        .setExpirationTime(expiration)
        .sign(this.key);
      return { value, expires: new Date(expiration * 1000) };
    };
    const [access, refresh] = await Promise.all([
      sign(accessAudience, 15 * 60),
      sign(refreshAudience, 24 * 60 * 60),
    ]);
    return { access, refresh };
  }

  async readAccess(token: string): Promise<AthleteIdentity | null> {
    try {
      const { payload } = await jwtVerify(token, this.key, {
        algorithms: [algorithm],
        issuer,
        audience: accessAudience,
        requiredClaims: ['sub', 'iat', 'exp', 'email'],
      });
      const id = Number(payload.sub);
      if (
        !Number.isSafeInteger(id) ||
        id <= 0 ||
        typeof payload.email !== 'string'
      )
        return null;
      return { id, email: payload.email };
    } catch (error) {
      if (error instanceof errors.JOSEError) return null;
      throw error;
    }
  }
}
