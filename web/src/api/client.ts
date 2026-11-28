import createClient from 'openapi-fetch';
import type { paths } from './contract';

export const apiClient = createClient<paths>({ credentials: 'same-origin' });
