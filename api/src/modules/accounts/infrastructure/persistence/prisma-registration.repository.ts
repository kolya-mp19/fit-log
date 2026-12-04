import { Prisma } from '../../../../generated/prisma/client.js';
import type { PrismaService } from '../../../database/prisma.service.js';
import type {
  RegistrationAction,
  RegistrationLink,
  RegistrationRepository,
} from '../../application/ports/registration.js';

export class PrismaRegistrationRepository implements RegistrationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async saveLinkForUnconfirmedAccount(
    email: string,
    link: RegistrationLink,
    action: RegistrationAction,
  ): Promise<boolean> {
    // Both paths lock the account before rotating its link. Resending never creates an account.
    const lockUnconfirmedAccount =
      action === 'register'
        ? Prisma.sql`
        INSERT INTO "Account" ("normalizedEmail") VALUES (${email})
        ON CONFLICT ("normalizedEmail") DO UPDATE SET "normalizedEmail" = EXCLUDED."normalizedEmail"
          WHERE "Account"."emailConfirmedAt" IS NULL
        RETURNING id`
        : Prisma.sql`
        SELECT id FROM "Account" WHERE "normalizedEmail" = ${email} AND "emailConfirmedAt" IS NULL
        FOR UPDATE`;
    const issuedLinks = await this.prisma.$executeRaw`
      WITH unconfirmed_account AS (${lockUnconfirmedAccount}), initial_login_attempts AS (
        INSERT INTO "LoginAttemptState" ("accountId")
        SELECT id FROM unconfirmed_account
        ON CONFLICT ("accountId") DO NOTHING
      )
      INSERT INTO "EmailLink" ("accountId", purpose, "tokenHash", "expiresAt")
      SELECT id, 'REGISTRATION'::"EmailLinkPurpose", ${link.tokenHash}, ${link.expiresAt}
      FROM unconfirmed_account
      ON CONFLICT ("accountId", purpose) DO UPDATE
      SET "tokenHash" = EXCLUDED."tokenHash", "expiresAt" = EXCLUDED."expiresAt", "usedAt" = NULL
    `;
    return issuedLinks === 1;
  }
}
