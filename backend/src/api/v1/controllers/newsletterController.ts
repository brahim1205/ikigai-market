import { Request, Response } from 'express';
import { prisma } from '../../../core/prisma/client';
import { successResponse } from '../../../core/utils/responseFormatter';
import { isValidUnsubscribeToken } from '../../../core/utils/unsubscribe';

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export class NewsletterController {
  subscribe = async (req: Request, res: Response) => {
    try {
      const email = String(req.body.email || '')
        .trim()
        .toLowerCase();
      const source = String(req.body.source || 'home_popup').trim() || 'home_popup';

      if (!email || !isValidEmail(email)) {
        return res.status(400).json({
          success: false,
          message: 'Veuillez fournir une adresse email valide.',
        });
      }

      const subscriber = await prisma.newsletterSubscriber.upsert({
        where: { email },
        update: {
          source,
          is_active: true,
          subscribed_at: new Date(),
          unsubscribed_at: null,
        },
        create: {
          email,
          source,
          is_active: true,
        },
      });

      return res.status(201).json(
        successResponse(
          {
            id: subscriber.id,
            email: subscriber.email,
            subscribed_at: subscriber.subscribed_at,
          },
          undefined,
          'Inscription newsletter enregistrée avec succès'
        )
      );
    } catch (error) {
      return this.handleError(error, res);
    }
  };

  /** POST /newsletter/unsubscribe { email, token } : lien signé reçu dans chaque email. */
  unsubscribe = async (req: Request, res: Response) => {
    try {
      const email = String(req.body.email || '').trim().toLowerCase();
      const token = String(req.body.token || '');
      if (!email || !token || !isValidUnsubscribeToken(email, token)) {
        return res.status(400).json({ success: false, message: 'Lien de désinscription invalide.' });
      }
      await prisma.newsletterSubscriber.updateMany({
        where: { email, is_active: true },
        data: { is_active: false, unsubscribed_at: new Date() },
      });
      return res.json(successResponse({ email }, undefined, 'Désinscription enregistrée'));
    } catch (error) {
      return this.handleError(error, res);
    }
  };

  getSubscribers = async (req: Request, res: Response) => {
    try {
      const search = String(req.query.search || '').trim().toLowerCase();
      const status = String(req.query.status || 'active');
      const page = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1);
      const limit = Math.min(100, Math.max(1, Number.parseInt(String(req.query.limit || '20'), 10) || 20));
      const skip = (page - 1) * limit;

      const where: Record<string, unknown> = {};

      if (search) {
        where.email = {
          contains: search,
          mode: 'insensitive',
        };
      }

      if (status === 'active') {
        where.is_active = true;
      } else if (status === 'inactive') {
        where.is_active = false;
      }

      const [subscribers, total, activeCount] = await Promise.all([
        prisma.newsletterSubscriber.findMany({
          where,
          orderBy: { subscribed_at: 'desc' },
          skip,
          take: limit,
        }),
        prisma.newsletterSubscriber.count({ where }),
        prisma.newsletterSubscriber.count({ where: { is_active: true } }),
      ]);

      return res.json(
        successResponse({
          subscribers,
          stats: {
            total,
            active: activeCount,
          },
          pagination: {
            page,
            limit,
            total,
            total_pages: Math.ceil(total / limit),
            has_next: page * limit < total,
            has_prev: page > 1,
          },
        })
      );
    } catch (error) {
      return this.handleError(error, res);
    }
  };

  private handleError(error: unknown, res: Response) {
    console.error('[NewsletterController]', error);
    return res.status(500).json({
      success: false,
      message: 'Erreur serveur lors du traitement de la newsletter.',
    });
  }
}
