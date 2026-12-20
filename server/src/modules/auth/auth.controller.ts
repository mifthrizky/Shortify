import type { Request, Response } from 'express';
import { AppError } from '../../lib/errors.js';
import type { ValidatedData } from '../../middleware/validate.js';
import { authService } from './auth.service.js';
import type { LoginInput, RegisterInput } from './auth.validator.js';

export const authController = {
  async register(_req: Request, res: Response): Promise<void> {
    const { body } = res.locals.validated as ValidatedData<RegisterInput>;
    const result = await authService.register(body);
    res.status(201).json({ data: result });
  },

  async login(_req: Request, res: Response): Promise<void> {
    const { body } = res.locals.validated as ValidatedData<LoginInput>;
    const result = await authService.login(body);
    res.status(200).json({ data: result });
  },

  async me(req: Request, res: Response): Promise<void> {
    if (!req.user) {
      throw new AppError(401, 'UNAUTHORIZED', 'Authentication required');
    }
    const user = await authService.getMe(req.user.userId);
    res.status(200).json({ data: { user } });
  },
};
