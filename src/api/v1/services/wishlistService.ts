import { WishlistRepository } from '../repositories/wishlistRepository';
import { AppError } from '../../../core/errors/AppError';
import { ResponseCodes } from '../../../core/enums/responseCodes';
import {
  successResponse,
  paginatedResponse,
  generatePaginationLinks,
} from '../../../core/utils/responseFormatter';

export class WishlistService {
  private wishlistRepository = new WishlistRepository();

  async addToWishlist(userId: string, productId: number) {
    // Vérifier si le produit existe déjà dans la wishlist
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const existingItem = await this.wishlistRepository.findByUserAndProduct(userId, productId);
    if (existingItem) {
      throw new AppError('Ce produit est déjà dans votre wishlist', ResponseCodes.BAD_REQUEST, 400);
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const wishlistItem = await this.wishlistRepository.create({
      user_id: userId,
      product_id: productId,
    });

    return successResponse(wishlistItem, {
      message: 'Produit ajouté à la wishlist',
    });
  }

  async removeFromWishlist(userId: string, productId: number) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const existingItem = await this.wishlistRepository.findByUserAndProduct(userId, productId);
    if (!existingItem) {
      throw new AppError("Ce produit n'est pas dans votre wishlist", ResponseCodes.NOT_FOUND, 404);
    }

    await this.wishlistRepository.delete(userId, productId);

    return successResponse(null, undefined, 'Produit retiré de la wishlist');
  }

  async getUserWishlist(userId: string, page = 1, limit = 20) {
    if (page < 1) page = 1;
    if (limit < 1 || limit > 100) limit = 20;

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const result = await this.wishlistRepository.findByUser(userId, page, limit);

    return paginatedResponse(
      result.items,
      result.pagination,
      generatePaginationLinks(page, limit, result.pagination.total_pages)
    );
  }

  async isInWishlist(userId: string, productId: number): Promise<boolean> {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const item = await this.wishlistRepository.findByUserAndProduct(userId, productId);
    return !!item;
  }

  async toggleWishlist(userId: string, productId: number) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const existingItem = await this.wishlistRepository.findByUserAndProduct(userId, productId);

    if (existingItem) {
      await this.removeFromWishlist(userId, productId);
      return successResponse(
        { in_wishlist: false },
        {
          message: 'Produit retiré de la wishlist',
        }
      );
    } else {
      await this.addToWishlist(userId, productId);
      return successResponse(
        { in_wishlist: true },
        {
          message: 'Produit ajouté à la wishlist',
        }
      );
    }
  }
}
