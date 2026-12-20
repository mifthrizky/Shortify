import { env } from '../../config/env.js';
import type { Link } from '../../db/schema.js';
import { AppError } from '../../lib/errors.js';
import { isReservedCode } from '../../lib/reservedCodes.js';
import { generateShortCode } from '../../lib/shortCode.js';
import { linksRepository } from './links.repository.js';
import type { CreateLinkInput, ListLinksQuery, UpdateLinkInput } from './links.validator.js';

const MAX_COLLISION_RETRIES = 5;

export interface LinkDto {
  id: number;
  userId: number | null;
  shortCode: string;
  shortUrl: string;
  originalUrl: string;
  title: string | null;
  isActive: boolean;
  clicksCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedLinksResult {
  data: LinkDto[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export function toLinkDto(link: Link): LinkDto {
  return {
    id: link.id,
    userId: link.userId,
    shortCode: link.shortCode,
    shortUrl: `${env.BASE_URL}/${link.shortCode}`,
    originalUrl: link.originalUrl,
    title: link.title,
    isActive: link.isActive,
    clicksCount: link.clicksCount,
    createdAt: link.createdAt.toISOString(),
    updatedAt: link.updatedAt.toISOString(),
  };
}

function isPgUniqueViolation(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) return false;
  const code = (err as { code?: string; cause?: { code?: string } }).code;
  const causeCode = (err as { cause?: { code?: string } }).cause?.code;
  return code === '23505' || causeCode === '23505';
}

export const linksService = {
  async createLink(input: CreateLinkInput, userId?: number): Promise<LinkDto> {
    if (input.alias) {
      const existing = await linksRepository.findByShortCode(input.alias);
      if (existing) {
        throw new AppError(409, 'ALIAS_TAKEN', 'This custom alias is already in use');
      }

      try {
        const created = await linksRepository.create({
          userId: userId ?? null,
          shortCode: input.alias,
          originalUrl: input.originalUrl,
          title: input.title ?? null,
        });
        return toLinkDto(created);
      } catch (err) {
        if (isPgUniqueViolation(err)) {
          throw new AppError(409, 'ALIAS_TAKEN', 'This custom alias is already in use');
        }
        throw err;
      }
    }

    // Generate random 7-char base62 code with up to 5 collision retries (FR-S2)
    for (let attempt = 1; attempt <= MAX_COLLISION_RETRIES; attempt++) {
      let candidate = generateShortCode();
      while (isReservedCode(candidate)) {
        candidate = generateShortCode();
      }

      try {
        const created = await linksRepository.create({
          userId: userId ?? null,
          shortCode: candidate,
          originalUrl: input.originalUrl,
          title: input.title ?? null,
        });
        return toLinkDto(created);
      } catch (err) {
        if (isPgUniqueViolation(err) && attempt < MAX_COLLISION_RETRIES) {
          continue;
        }
        if (isPgUniqueViolation(err)) {
          throw new AppError(
            500,
            'INTERNAL_ERROR',
            'Failed to generate a unique short code, please try again',
          );
        }
        throw err;
      }
    }

    throw new AppError(500, 'INTERNAL_ERROR', 'Failed to generate a unique short code');
  },

  async listLinks(userId: number, query: ListLinksQuery): Promise<PaginatedLinksResult> {
    const { items, total } = await linksRepository.listByUser({
      userId,
      page: query.page,
      limit: query.limit,
      q: query.q,
      sort: query.sort,
    });

    return {
      data: items.map(toLinkDto),
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / query.limit),
      },
    };
  },

  async updateLink(id: number, userId: number, input: UpdateLinkInput): Promise<LinkDto> {
    const updated = await linksRepository.updateByIdAndUserId(id, userId, {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.originalUrl !== undefined ? { originalUrl: input.originalUrl } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    });

    if (!updated) {
      // Per FR-D4: return 404 (not 403) when missing or owned by another user
      throw new AppError(404, 'NOT_FOUND', 'Link not found');
    }

    return toLinkDto(updated);
  },

  async deleteLink(id: number, userId: number): Promise<void> {
    const deleted = await linksRepository.deleteByIdAndUserId(id, userId);
    if (!deleted) {
      throw new AppError(404, 'NOT_FOUND', 'Link not found');
    }
  },
};
