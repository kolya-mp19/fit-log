import { Prisma } from '../../../../generated/prisma/client.js';
import type { RegistrationConfirmationRepository } from '../../application/ports/registration-confirmation.js';
import type { PrismaService } from '../../../database/prisma.service.js';
import type {
  RegistrationAction,
  RegistrationLink,
  RegistrationRepository,
} from '../../application/ports/registration.js';

export class PrismaRegistrationRepository
  implements RegistrationRepository, RegistrationConfirmationRepository
{
  constructor(private readonly prisma: PrismaService) {}

  async hasActiveRegistrationLink(tokenHash: string): Promise<boolean> {
    const activeLink = await this.prisma.emailLink.findFirst({
      where: {
        tokenHash,
        purpose: 'REGISTRATION',
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: { accountId: true },
    });
    return activeLink !== null;
  }

  async confirmWithActiveLink(
    tokenHash: string,
    passwordHash: string,
  ): Promise<boolean> {
    // Resend also locks the account first. Recheck the token after that lock
    // so a concurrent resend or confirmation cannot reuse the old link.
    const confirmedAccounts = await this.prisma.$executeRaw`
      WITH locked_account AS (
        SELECT a.id FROM "Account" a
        JOIN "EmailLink" l ON l."accountId" = a.id
        WHERE l."tokenHash" = ${tokenHash} AND a."emailConfirmedAt" IS NULL
        FOR UPDATE OF a
      ), confirmation AS MATERIALIZED (
        SELECT id, clock_timestamp() AS confirmed_at FROM locked_account
      ), used_link AS (
        UPDATE "EmailLink" l SET "usedAt" = c.confirmed_at
        FROM confirmation c
        WHERE l."accountId" = c.id AND l."tokenHash" = ${tokenHash}
          AND l.purpose = 'REGISTRATION' AND l."usedAt" IS NULL AND l."expiresAt" > c.confirmed_at
        RETURNING l."accountId", l."usedAt"
      )
      UPDATE "Account" a SET "passwordHash" = ${passwordHash}, "emailConfirmedAt" = l."usedAt"
      FROM used_link l WHERE a.id = l."accountId"
    `;
    return confirmedAccounts === 1;
  }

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
