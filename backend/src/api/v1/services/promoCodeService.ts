import { PromoCodeRepository, PromoCodeFilters } from '../repositories/promoCodeRepository';
import { AppError } from '../../../core/errors/AppError';
import { ResponseCodes } from '../../../core/enums/responseCodes';
import {
  successResponse,
  paginatedResponse,
  generatePaginationLinks,
} from '../../../core/utils/responseFormatter';

export interface CreatePromoCodeData {
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  minimum_amount?: number;
  maximum_discount?: number;
  usage_limit?: number;
  valid_from: Date;
  valid_until: Date;
  is_active?: boolean;
}

export interface UpdatePromoCodeData {
  code?: string;
  discount_type?: 'percentage' | 'fixed';
  discount_value?: number;
  minimum_amount?: number;
  maximum_discount?: number;
  usage_limit?: number;
  valid_from?: Date;
  valid_until?: Date;
  is_active?: boolean;
}

export class PromoCodeService {
  private promoCodeRepository = new PromoCodeRepository();

  async getPromoCodes(filters: PromoCodeFilters = {}, page = 1, limit = 20) {
    // Validation des paramètres
    if (page < 1) page = 1;
    if (limit < 1 || limit > 100) limit = 20;

    const result = await this.promoCodeRepository.findAll(filters, page, limit);

    return paginatedResponse(
      result.promo_codes,
      result.pagination,
      generatePaginationLinks(page, limit, result.pagination.total_pages)
    );
  }

  async getPromoCodeById(id: number) {
    const promoCode = await this.promoCodeRepository.findById(id);

    if (!promoCode) {
      throw new AppError("Le code promo demandé n'existe pas", ResponseCodes.NOT_FOUND, 404);
    }

    return successResponse(promoCode, {
      self: { href: `/api/v1/admin/promo-codes/${id}` },
      update: { href: `/api/v1/admin/promo-codes/${id}`, method: 'PUT' },
      delete: { href: `/api/v1/admin/promo-codes/${id}`, method: 'DELETE' },
    });
  }

  async createPromoCode(data: CreatePromoCodeData) {
    // Validation des données
    await this.validatePromoCodeData(data);

    // Vérifier l'unicité du code
    const isUnique = await this.promoCodeRepository.isCodeUnique(data.code);
    if (!isUnique) {
      throw new AppError(
        'Un code promo avec ce nom existe déjà',
        ResponseCodes.VALIDATION_ERROR,
        409
      );
    }

    const promoCode = await this.promoCodeRepository.create(data);

    return successResponse(promoCode, {
      self: { href: `/api/v1/admin/promo-codes/${promoCode.id}` },
      update: { href: `/api/v1/admin/promo-codes/${promoCode.id}`, method: 'PUT' },
      delete: { href: `/api/v1/admin/promo-codes/${promoCode.id}`, method: 'DELETE' },
    });
  }

  async updatePromoCode(id: number, data: UpdatePromoCodeData) {
    // Vérifier que le code promo existe
    const existingPromoCode = await this.promoCodeRepository.findById(id);
    if (!existingPromoCode) {
      throw new AppError("Le code promo demandé n'existe pas", ResponseCodes.NOT_FOUND, 404);
    }

    // Validation des données
    await this.validatePromoCodeData(data, id);

    // Vérifier l'unicité du code si modifié
    if (data.code && data.code !== existingPromoCode.code) {
      const isUnique = await this.promoCodeRepository.isCodeUnique(data.code, id);
      if (!isUnique) {
        throw new AppError(
          'Un code promo avec ce nom existe déjà',
          ResponseCodes.VALIDATION_ERROR,
          409
        );
      }
    }

    const promoCode = await this.promoCodeRepository.update(id, data);

    return successResponse(promoCode, {
      self: { href: `/api/v1/admin/promo-codes/${id}` },
      update: { href: `/api/v1/admin/promo-codes/${id}`, method: 'PUT' },
      delete: { href: `/api/v1/admin/promo-codes/${id}`, method: 'DELETE' },
    });
  }

  async deletePromoCode(id: number) {
    // Vérifier que le code promo existe
    const promoCode = await this.promoCodeRepository.findById(id);
    if (!promoCode) {
      throw new AppError("Le code promo demandé n'existe pas", ResponseCodes.NOT_FOUND, 404);
    }

    await this.promoCodeRepository.delete(id);

    return successResponse(null, undefined, 'Code promo supprimé avec succès');
  }

  async validatePromoCode(code: string, orderAmount: number) {
    const promoCode = await this.promoCodeRepository.getValidCode(code, orderAmount);

    if (!promoCode) {
      throw new AppError('Code promo invalide ou expiré', ResponseCodes.BAD_REQUEST, 400);
    }

    // Calculer la remise
    let discount = 0;
    if (promoCode.discount_type === 'percentage') {
      discount = (orderAmount * Number(promoCode.discount_value)) / 100;
      if (promoCode.maximum_discount && discount > Number(promoCode.maximum_discount)) {
        discount = Number(promoCode.maximum_discount);
      }
    } else {
      discount = Number(promoCode.discount_value);
    }

    return {
      promo_code: promoCode,
      discount_amount: discount,
      final_amount: orderAmount - discount,
    };
  }

  async applyPromoCode(code: string, orderAmount: number) {
    const validation = await this.validatePromoCode(code, orderAmount);

    // Incrémenter le compteur d'utilisation
    await this.promoCodeRepository.incrementUsage(code);

    return validation;
  }

  async getPromoCodeStats() {
    const stats = await this.promoCodeRepository.getStats();

    return successResponse(stats, {
      promo_codes: { href: '/api/v1/admin/promo-codes' },
    });
  }

  private async validatePromoCodeData(
    data: Partial<CreatePromoCodeData & UpdatePromoCodeData>,
    excludeId?: number
  ) {
    const errors: string[] = [];

    // Validation du code
    if (data.code !== undefined) {
      if (!data.code || data.code.trim().length === 0) {
        errors.push('Le code promo est requis');
      } else if (data.code.length > 50) {
        errors.push('Le code promo ne peut pas dépasser 50 caractères');
      } else if (!/^[A-Z0-9_-]+$/i.test(data.code)) {
        errors.push(
          'Le code promo ne peut contenir que des lettres, chiffres, tirets et underscores'
        );
      }
    }

    // Validation du type de remise
    if (data.discount_type !== undefined) {
      if (!['percentage', 'fixed'].includes(data.discount_type)) {
        errors.push('Le type de remise doit être "percentage" ou "fixed"');
      }
    }

    // Validation de la valeur de remise
    if (data.discount_value !== undefined) {
      if (data.discount_value <= 0) {
        errors.push('La valeur de remise doit être positive');
      }

      if (data.discount_type === 'percentage' && data.discount_value > 100) {
        errors.push('La remise en pourcentage ne peut pas dépasser 100%');
      }
    }

    // Validation du montant minimum
    if (data.minimum_amount !== undefined && data.minimum_amount < 0) {
      errors.push('Le montant minimum ne peut pas être négatif');
    }

    // Validation de la remise maximum
    if (data.maximum_discount !== undefined && data.maximum_discount < 0) {
      errors.push('La remise maximum ne peut pas être négative');
    }

    // Validation de la limite d'utilisation
    if (data.usage_limit !== undefined && data.usage_limit < 0) {
      errors.push("La limite d'utilisation ne peut pas être négative");
    }

    // Validation des dates
    if (data.valid_from && data.valid_until) {
      if (data.valid_from >= data.valid_until) {
        errors.push('La date de début doit être antérieure à la date de fin');
      }
    }

    if (errors.length > 0) {
      throw new AppError(
        'Données invalides: ' + errors.join(', '),
        ResponseCodes.VALIDATION_ERROR,
        400
      );
    }
  }
}
