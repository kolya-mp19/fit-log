export interface SessionLifetime {
  issuedAt: number;
  accessExpiresAt: number;
  refreshExpiresAt: number;
}

export function calculateSessionLifetime(
  now: Date,
  deadline?: number,
): SessionLifetime {
  const issuedAt = Math.floor(now.getTime() / 1000);
  const refreshExpiresAt = deadline ?? issuedAt + 24 * 60 * 60;
  return {
    issuedAt,
    accessExpiresAt: Math.min(issuedAt + 15 * 60, refreshExpiresAt),
    refreshExpiresAt,
  };
}
