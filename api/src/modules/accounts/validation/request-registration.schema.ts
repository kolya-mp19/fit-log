import { z } from 'zod';

function removeEmailTag(email: string): string {
  const [local, domain] = email.split('@');
  return local.split('+')[0] + '@' + domain;
}

export const requestRegistrationSchema = z.object({
  email: z
    .string()
    .trim()
    .max(254)
    .check(z.email())
    .toLowerCase()
    .overwrite(removeEmailTag)
    .pipe(z.email()),
});
