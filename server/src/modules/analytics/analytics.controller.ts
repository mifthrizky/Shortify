import type { Request, Response } from 'express';
import { AppError } from '../../lib/errors.js';
import type { ValidatedData } from '../../middleware/validate.js';
import type { LinkIdParams } from '../links/links.validator.js';
import { analyticsService } from './analytics.service.js';
import type { AnalyticsQuery } from './analytics.validator.js';

export const analyticsController = {
  async getLinkAnalytics(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    }
    const { params, query } = res.locals.validated as ValidatedData<
      unknown,
      AnalyticsQuery,
      LinkIdParams
    >;
    const analytics = await analyticsService.getLinkAnalytics(
      params.id,
      req.user.userId,
      query.days,
    );
    res.status(200).json({ data: analytics });
  },
};
