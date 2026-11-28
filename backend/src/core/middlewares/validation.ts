import { Request, Response, NextFunction } from 'express';
import { ZodSchema } from 'zod';
import { ValidationError } from '../errors/AppError';
import { Sanitizer } from '../utils/sanitizer';

export const validateRequest = (schema: ZodSchema, sanitize: boolean = true) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      // Sanitiser les données d'entrée si demandé
      if (sanitize && req.body) {
        req.body = Sanitizer.sanitizeUserInput(req.body);
      }

      // Express 5 laisse req.body à undefined pour une requête sans corps
      schema.parse(req.body ?? {});
      next();
    } catch (error: any) {
       
      const validationErrors =
        error.issues?.map((issue: any) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })) || [];
      next(new ValidationError('Données invalides', validationErrors));
    }
  };
};
