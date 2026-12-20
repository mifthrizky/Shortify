import { z } from 'zod';

export const analyticsQuerySchema = z.object({
  days: z.coerce
    .number()
    .int('days must be an integer')
    .min(7, 'days must be between 7 and 30')
    .max(30, 'days must be between 7 and 30')
    .default(7),
});

export type AnalyticsQuery = z.infer<typeof analyticsQuerySchema>;
