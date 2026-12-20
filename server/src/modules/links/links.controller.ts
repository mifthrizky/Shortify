import type { Request, Response } from 'express';
import { AppError } from '../../lib/errors.js';
import type { ValidatedData } from '../../middleware/validate.js';
import { linksService } from './links.service.js';
import type {
  CreateLinkInput,
  LinkIdParams,
  ListLinksQuery,
  UpdateLinkInput,
} from './links.validator.js';

export const linksController = {
  async create(req: Request, res: Response): Promise<void> {
    const { body } = res.locals.validated as ValidatedData<CreateLinkInput>;
    const link = await linksService.createLink(body, req.user?.userId);
    res.status(201).json({ data: link });
  },

  async list(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    }
    const { query } = res.locals.validated as ValidatedData<unknown, ListLinksQuery>;
    const result = await linksService.listLinks(req.user.userId, query);
    res.status(200).json(result);
  },

  async update(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    }
    const { params, body } = res.locals.validated as ValidatedData<
      UpdateLinkInput,
      unknown,
      LinkIdParams
    >;
    const link = await linksService.updateLink(params.id, req.user.userId, body);
    res.status(200).json({ data: link });
  },

  async remove(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    }
    const { params } = res.locals.validated as ValidatedData<unknown, unknown, LinkIdParams>;
    await linksService.deleteLink(params.id, req.user.userId);
    res.status(204).send();
  },
};
