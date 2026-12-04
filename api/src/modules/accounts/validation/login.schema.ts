import { z } from 'zod';
import { accountEmailSchema } from './account-email.schema.js';

export const loginSchema = accountEmailSchema.extend({
  password: z.string().min(1),
});
