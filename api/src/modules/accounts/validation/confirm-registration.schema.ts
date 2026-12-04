import { z } from 'zod';

const minimumPasswordLength = 6;

export const confirmRegistrationSchema = z.object({
  token: z.string().min(1),
  password: z
    .string()
    .refine((password) => Array.from(password).length >= minimumPasswordLength)
    .meta({ minLength: minimumPasswordLength }),
});
