import { z } from 'zod';
import { env } from '../../config/env.js';
import { isReservedCode } from '../../lib/reservedCodes.js';
import { validateDestinationUrl } from '../../lib/urlValidator.js';

const ALIAS_REGEX = /^[A-Za-z0-9_-]{3,32}$/;

const destinationUrlField = z
  .string()
  .trim()
  .min(1, 'Original URL is required')
  .superRefine((val, ctx) => {
    const result = validateDestinationUrl(val, env.BASE_URL);
    if (!result.valid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: result.reason ?? 'Invalid URL',
      });
    }
  });

const optionalAliasField = z.preprocess(
  (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
  z
    .string()
    .trim()
    .regex(
      ALIAS_REGEX,
      'Alias must be 3-32 characters and contain only letters, numbers, hyphens, or underscores',
    )
    .refine((val) => !isReservedCode(val), {
      message: 'This alias is reserved and cannot be used',
    })
    .optional(),
);

const optionalTitleField = z.preprocess(
  (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
  z.string().trim().max(120, 'Title must be at most 120 characters').optional(),
);

export const createLinkSchema = z.object({
  originalUrl: destinationUrlField,
  alias: optionalAliasField,
  title: optionalTitleField,
});

export const listLinksQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  q: z.preprocess(
    (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
    z.string().trim().max(200).optional(),
  ),
  sort: z.enum(['created_at', 'clicks']).default('created_at'),
});

export const linkIdParamsSchema = z.object({
  id: z.coerce.number().int().positive('Link ID must be a positive integer'),
});

export const updateLinkSchema = z
  .object({
    title: z.preprocess(
      (val) => (typeof val === 'string' && val.trim() === '' ? null : val),
      z.string().trim().max(120, 'Title must be at most 120 characters').nullable().optional(),
    ),
    originalUrl: destinationUrlField.optional(),
    isActive: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.title !== undefined || data.originalUrl !== undefined || data.isActive !== undefined,
    {
      message: 'At least one field (title, originalUrl, isActive) must be provided',
    },
  );

export type CreateLinkInput = z.infer<typeof createLinkSchema>;
export type ListLinksQuery = z.infer<typeof listLinksQuerySchema>;
export type LinkIdParams = z.infer<typeof linkIdParamsSchema>;
export type UpdateLinkInput = z.infer<typeof updateLinkSchema>;
