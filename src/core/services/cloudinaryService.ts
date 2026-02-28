import cloudinary from '../config/cloudinary';
import { Injectable } from '../decorators/Injectable';

@Injectable()
export class CloudinaryService {
  static async uploadCategoryImage(
    file: Express.Multer.File,
    categoryName: string
  ): Promise<string> {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const folder = process.env.CLOUDINARY_FOLDER || 'categories';

    try {
      // Pour memoryStorage, utiliser file.buffer au lieu de file.path
      const uploadOptions: any = {
        folder,
        public_id: `${categoryName.toLowerCase().replace(/\s+/g, '_')}_${Date.now()}`,
        transformation: [
          { width: 800, height: 600, crop: 'limit' },
          { quality: 'auto' },
          { format: 'webp' },
        ],
      };

      let result;
      if (file.buffer) {
        // Upload depuis le buffer (memoryStorage)
        result = await cloudinary.uploader.upload(
          `data:${file.mimetype};base64,${file.buffer.toString('base64')}`,
          uploadOptions
        );
      } else if (file.path) {
        // Upload depuis le chemin (diskStorage)
        result = await cloudinary.uploader.upload(file.path, uploadOptions);
      } else {
        throw new Error('IMAGE_UPLOAD_FAILED');
      }

      return result.secure_url;
    } catch (error) {
      console.error('Erreur upload Cloudinary:', error);
      throw new Error('IMAGE_UPLOAD_FAILED');
    }
  }

  static async deleteImage(publicId: string): Promise<void> {
    try {
      await cloudinary.uploader.destroy(publicId);
    } catch (error) {
      console.error('Erreur suppression Cloudinary:', error);
      // Ne pas throw ici car l'image peut déjà être supprimée
    }
  }

  static extractPublicId(url: string): string {
    try {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const parts = url.split('/');
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const publicIdWithFolder = parts.slice(-2).join('/').split('.')[0];
      return publicIdWithFolder;
    } catch (error) {
      console.error('Erreur extraction public_id:', error);
      return '';
    }
  }

  static async uploadProductImage(
    file: Express.Multer.File,
    productName: string,
    index: number
  ): Promise<string> {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const folder = process.env.CLOUDINARY_FOLDER || 'products';

    // DEBUG: Log Cloudinary config status
    console.log('[Cloudinary] Uploading image for product:', productName);
    console.log('[Cloudinary] CLOUDINARY_CLOUD_NAME:', process.env.CLOUDINARY_CLOUD_NAME ? 'SET' : 'NOT SET');
    console.log('[Cloudinary] CLOUDINARY_API_KEY:', process.env.CLOUDINARY_API_KEY ? 'SET' : 'NOT SET');
    console.log('[Cloudinary] CLOUDINARY_API_SECRET:', process.env.CLOUDINARY_API_SECRET ? 'SET' : 'NOT SET');
    console.log('[Cloudinary] File buffer length:', file.buffer?.length || 'NO BUFFER');
    console.log('[Cloudinary] File mimetype:', file.mimetype);

    try {
      // Pour memoryStorage, utiliser file.buffer au lieu de file.path
      const uploadOptions: any = {
        folder,
        public_id: `${productName.toLowerCase().replace(/\s+/g, '_')}_${Date.now()}_${index}`,
        transformation: [
          { width: 800, height: 600, crop: 'limit' },
          { quality: 'auto' },
          { format: 'webp' },
        ],
      };

      let result;
      if (file.buffer) {
        // Upload depuis le buffer (memoryStorage)
        result = await cloudinary.uploader.upload(
          `data:${file.mimetype};base64,${file.buffer.toString('base64')}`,
          uploadOptions
        );
      } else if (file.path) {
        // Upload depuis le chemin (diskStorage)
        result = await cloudinary.uploader.upload(file.path, uploadOptions);
      } else {
        throw new Error('IMAGE_UPLOAD_FAILED');
      }

      return result.secure_url;
    } catch (error) {
      console.error('Erreur upload Cloudinary:', error);
      throw new Error('IMAGE_UPLOAD_FAILED');
    }
  }

  static validateImageFile(
    file: Express.Multer.File,
    type: 'product' | 'category' = 'product'
  ): void {
    // Configuration par type
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const config = {
      product: {
        maxSize: 10 * 1024 * 1024, // 10MB (aligné avec Multer)
        minWidth: 100,
        minHeight: 100,
        maxWidth: 4000,
        maxHeight: 4000,
      },
      category: {
        maxSize: 2 * 1024 * 1024, // 2MB
        minWidth: 200,
        minHeight: 200,
        maxWidth: 2000,
        maxHeight: 2000,
      },
    };

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const settings = config[type];

    // 1. Vérifier que le fichier existe
    if (!file || !file.buffer) {
      throw new Error('FILE_MISSING');
    }

    // 2. Vérifier la taille
    if (file.size > settings.maxSize) {
      throw new Error('FILE_TOO_LARGE');
    }

    // 3. Vérifier le type MIME
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.mimetype)) {
      throw new Error('INVALID_FILE_TYPE');
    }

    // 4. Vérifier l'extension du fichier
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const allowedExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const fileExtension = file.originalname
      .toLowerCase()
      .substring(file.originalname.lastIndexOf('.'));
    if (!allowedExtensions.includes(fileExtension)) {
      throw new Error('INVALID_FILE_EXTENSION');
    }

    // 5. Vérifier que le nom de fichier n'est pas suspect
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const suspiciousPatterns = [
      /\.\./, // Directory traversal
      /[<>:"\\/\\\\|?*]/, // Invalid characters
      /^\./, // Hidden files
      /script/i, // Script files
      /php/i, // PHP files
      /exe/i, // Executables
    ];

    if (suspiciousPatterns.some((pattern) => pattern.test(file.originalname))) {
      throw new Error('SUSPICIOUS_FILENAME');
    }

    // 6. Vérifier la signature du fichier (magic bytes)
    this.validateFileSignature(file.buffer, file.mimetype);

    // 7. Pour les images, vérifier les dimensions (nécessite une lib comme sharp)
    // Note: Dans un vrai projet, utiliser sharp ou similar pour vérifier les dimensions
    // Pour l'instant, on se contente de vérifier que c'est une vraie image
    if (!this.isValidImageBuffer(file.buffer)) {
      throw new Error('INVALID_IMAGE_CONTENT');
    }
  }

  /**
   * Valide la signature du fichier (magic bytes)
   */
  private static validateFileSignature(buffer: Buffer, mimetype: string): void {
    const signatures: Record<string, (number | null)[][]> = {
      'image/jpeg': [[0xff, 0xd8, 0xff]],
      'image/png': [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
      'image/gif': [
        [0x47, 0x49, 0x46, 0x38, 0x37, 0x61],
        [0x47, 0x49, 0x46, 0x38, 0x39, 0x61],
      ],
      'image/webp': [[0x52, 0x49, 0x46, 0x46, null, null, null, null, 0x57, 0x45, 0x42, 0x50]],
    };

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const fileSignatures = signatures[mimetype];
    if (!fileSignatures) {
      throw new Error('UNSUPPORTED_FILE_TYPE');
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const isValid = fileSignatures.some((signature) => {
      return signature.every((byte, index) => {
        return byte === null || buffer[index] === byte;
      });
    });

    if (!isValid) {
      throw new Error('INVALID_FILE_SIGNATURE');
    }
  }

  /**
   * Vérifie que le buffer contient une image valide
   */
  private static isValidImageBuffer(buffer: Buffer): boolean {
    try {
      // Vérifier que le buffer n'est pas vide
      if (buffer.length < 10) return false;

      // Pour une validation plus poussée, on pourrait utiliser une lib comme image-size
      // Pour l'instant, on se contente de vérifier que ça commence par une signature connue

      // Signatures de base pour JPEG, PNG, GIF, WebP
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const validStarts = [
        [0xff, 0xd8, 0xff], // JPEG
        [0x89, 0x50, 0x4e, 0x47], // PNG
        [0x47, 0x49, 0x46], // GIF
        [0x52, 0x49, 0x46, 0x46], // WebP
      ];

      return validStarts.some((signature) => {
        return signature.every((byte, index) => buffer[index] === byte);
      });
    } catch (error) {
      return false;
    }
  }

  /**
   * Nettoie le nom de fichier pour éviter les problèmes de sécurité
   */
  static sanitizeFilename(filename: string): string {
    return filename
      .replace(/[^a-zA-Z0-9._-]/g, '_') // Remplacer les caractères spéciaux
      .replace(/_{2,}/g, '_') // Éviter les underscores multiples
      .replace(/^_+|_+$/g, '') // Supprimer les underscores au début/fin
      .toLowerCase();
  }
}
