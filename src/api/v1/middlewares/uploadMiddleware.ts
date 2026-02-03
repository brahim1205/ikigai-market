import multer from 'multer';
import { Request } from 'express';
import { CloudinaryService } from '../../../core/services/cloudinaryService';

// Configuration du stockage en mémoire pour Multer
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const storage = multer.memoryStorage();

// Filtre pour les fichiers images
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  // Types MIME autorisés
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];

  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('INVALID_IMAGE_FORMAT'));
  }
};

// Configuration Multer pour les images de catégories
export const uploadCategoryImage = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 2 * 1024 * 1024, // 2MB max
    files: 1, // 1 fichier maximum
  },
});

// Configuration Multer pour les images de produits (upload unique)
export const uploadProductImage = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max par image
    files: 1, // 1 fichier maximum par upload
  },
});

// Configuration Multer pour les images de produits (upload multiple pour création)
export const uploadProductImages = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max par image (augmenté pour éviter "File too large")
    files: 4, // 4 fichiers maximum
  },
});

// Middleware de validation d'image
export const validateImageUpload = (req: Request, res: any, next: any) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'BAD_REQUEST',
          message: 'Aucun fichier image fourni',
        },
      });
    }

    // Validation supplémentaire avec notre service
    CloudinaryService.validateImageFile(req.file);

    next();
  } catch (error: any) {
    return res.status(400).json({
      success: false,
      error: {
        code: error.message,
        message:
          error.message === 'INVALID_IMAGE_FORMAT'
            ? 'Le fichier doit être au format JPG, PNG ou GIF'
            : 'Erreur lors de la validation du fichier',
      },
    });
  }
};
