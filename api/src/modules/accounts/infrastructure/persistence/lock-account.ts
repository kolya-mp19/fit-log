import type { Prisma } from '../../../../generated/prisma/client.js';

export async function lockAccount(
  tx: Prisma.TransactionClient,
  where: Prisma.AccountWhereUniqueInput,
) {
  // PostgreSQL locks the matching row until commit even when the value stays
  // the same. Adding zero preserves the password version used by sessions.
  const accounts = await tx.account.updateManyAndReturn({
    where,
    data: { passwordVersion: { increment: 0 } },
    select: { id: true },
  });
  return accounts.at(0);
}
