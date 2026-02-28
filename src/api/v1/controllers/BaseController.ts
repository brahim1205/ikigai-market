import { Response } from 'express';
import { AppError } from '../../../core/errors/AppError';
import { ResponseCodes } from '../../../core/enums/responseCodes';

/**
 * Base Controller - Réduit la duplication du code de gestion d'erreurs
 * Les contrôleurs peuvent hériter de cette classe pour utiliser handleError
 */
export abstract class BaseController {
  /**
   * Méthode utilitaire pour gérer les erreurs de manière cohérente
   * Tous les contrôleurs peuvent utiliser cette méthode au lieu de dupliquer leur propre logique
   */
  protected handleError(error: unknown, res: Response): void {
    // Si c'est déjà une AppError, utiliser ses propriétés
    if (error instanceof AppError) {
      res.status(error.statusCode).json({
        success: false,
        code: error.code,
        message: error.message,
        errors: error.errors || [],
      });
      return;
    }

    // Erreur validation Zod
    if (error && typeof error === 'object' && 'name' in error && (error as any).name === 'ZodError') {
      const zodError = error as any;
      res.status(400).json({
        success: false,
        code: ResponseCodes.VALIDATION_ERROR,
        message: 'Données invalides',
        errors: zodError.issues?.map((issue: any) => ({
          field: issue.path.join('.'),
          message: issue.message,
        })) || [],
      });
      return;
    }

    // Erreur Prisma
    if (error && typeof error === 'object' && 'code' in error && (error as any).code === 'P2025') {
      res.status(404).json({
        success: false,
        code: ResponseCodes.NOT_FOUND,
        message: 'Ressource non trouvée',
      });
      return;
    }

    // Erreur par défaut - logging et réponse générique
    console.error('Controller error:', error);
    
    res.status(500).json({
      success: false,
      code: ResponseCodes.INTERNAL_SERVER_ERROR,
      message: 'Erreur interne du serveur',
    });
  }

  /**
   * Réponse de succès standardisée
   */
  protected success<T>(res: Response, data: T, message = 'Succès'): void {
    res.status(200).json({
      success: true,
      message,
      data,
    });
  }

  /**
   * Réponse de création standardisée
   */
  protected created<T>(res: Response, data: T, message = 'Ressource créée'): void {
    res.status(201).json({
      success: true,
      message,
      data,
    });
  }

  /**
   * Réponse d'erreur de validation
   */
  protected validationError(res: Response, message: string, errors: any[] = []): void {
    res.status(400).json({
      success: false,
      code: ResponseCodes.VALIDATION_ERROR,
      message,
      errors,
    });
  }

  /**
   * Réponse 404 Not Found
   */
  protected notFound(res: Response, message = 'Ressource non trouvée'): void {
    res.status(404).json({
      success: false,
      code: ResponseCodes.NOT_FOUND,
      message,
    });
  }

  /**
   * Réponse 401 Unauthorized
   */
  protected unauthorized(res: Response, message = 'Non autorisé'): void {
    res.status(401).json({
      success: false,
      code: ResponseCodes.UNAUTHORIZED,
      message,
    });
  }

  /**
   * Réponse 403 Forbidden
   */
  protected forbidden(res: Response, message = 'Accès interdit'): void {
    res.status(403).json({
      success: false,
      code: ResponseCodes.FORBIDDEN,
      message,
    });
  }
}
