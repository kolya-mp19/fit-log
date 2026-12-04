import { z } from 'zod';
import { requestRegistrationSchema } from './request-registration.schema.js';

export const loginSchema = requestRegistrationSchema.extend({
  password: z.string().min(1),
});
