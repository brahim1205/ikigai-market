import { Request, Response, NextFunction } from 'express';
import { PromoCodeService } from '../services/promoCodeService';
import { ResponseCodes } from '../../../core/enums/responseCodes';

export class PromoCodeController {
  private promoCodeService = new PromoCodeService();

  // GET /api/v1/admin/promo-codes
  getPromoCodes = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const search = req.query.search as string;
      const is_active = req.query.is_active ? req.query.is_active === 'true' : undefined;
      const discount_type = req.query.discount_type as string;

      const result = await this.promoCodeService.getPromoCodes(
        {
          search,
          is_active,
          discount_type,
        },
        page,
        limit
      );

      res.json(result);
    } catch (error) {
      next(error);
    }
  };

  // GET /api/v1/admin/promo-codes/:id
  getPromoCodeById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        throw new Error('ID de code promo invalide');
      }

      const result = await this.promoCodeService.getPromoCodeById(id);
      res.json(result);
    } catch (error) {
      next(error);
    }
  };

  // POST /api/v1/admin/promo-codes
  createPromoCode = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.promoCodeService.createPromoCode(req.body);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };

  // PUT /api/v1/admin/promo-codes/:id
  updatePromoCode = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        throw new Error('ID de code promo invalide');
      }

      const result = await this.promoCodeService.updatePromoCode(id, req.body);
      res.json(result);
    } catch (error) {
      next(error);
    }
  };

  // DELETE /api/v1/admin/promo-codes/:id
  deletePromoCode = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        throw new Error('ID de code promo invalide');
      }

      const result = await this.promoCodeService.deletePromoCode(id);
      res.json(result);
    } catch (error) {
      next(error);
    }
  };

  // GET /api/v1/admin/promo-codes/stats
  getPromoCodeStats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await this.promoCodeService.getPromoCodeStats();
      res.json(result);
    } catch (error) {
      next(error);
    }
  };

  // POST /api/v1/client/promo-codes/validate
  validatePromoCode = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { code, order_amount } = req.body;

      if (!code || typeof order_amount !== 'number') {
        throw new Error('Code promo et montant de commande requis');
      }

      const result = await this.promoCodeService.validatePromoCode(code, order_amount);
      res.json({
        success: true,
        code: 'PROMO_CODE_VALID',
        message: 'Code promo valide',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  };
}
