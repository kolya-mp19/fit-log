import { ForbiddenException } from '@nestjs/common';

export const webOriginToken = Symbol('webOrigin');

export function verifyWebOrigin(expected: URL, received: string | undefined) {
  if (received !== expected.origin) {
    throw new ForbiddenException({ code: 'FORBIDDEN' });
  }
}
