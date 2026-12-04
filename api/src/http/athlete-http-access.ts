import {
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { parseCookie } from 'cookie';
import { AthleteSession } from '../modules/accounts/application/ports/athlete-session.js';

export const webOriginToken = Symbol('webOrigin');
export const accessCookie = 'fit_log_access';

@Injectable()
export class AthleteHttpAccess {
  constructor(
    private readonly session: AthleteSession,
    @Inject(webOriginToken) readonly webOrigin: URL,
  ) {}

  async requireAthlete(cookies: string | undefined) {
    const token = parseCookie(cookies ?? '')[accessCookie];
    const identity = token && (await this.session.readAccess(token));
    if (!identity) throw new UnauthorizedException({ code: 'UNAUTHORIZED' });
    return identity;
  }

  async requireDiaryOwner(cookies: string | undefined, requestedId: string) {
    const athlete = await this.requireAthlete(cookies);
    if (String(athlete.id) !== requestedId)
      throw new ForbiddenException({ code: 'DIARY_OWNER_CHANGED' });
    return athlete.id;
  }

  verifyOrigin(origin: string | undefined) {
    if (origin !== this.webOrigin.origin)
      throw new ForbiddenException({ code: 'FORBIDDEN' });
  }
}
