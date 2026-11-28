import { Request, Response } from 'express';
import { BrevoService } from '../../../core/services/brevoService';
import { absoluteUrl, campaignEmail } from '../../../core/services/emailTemplates';
import { unsubscribeUrl } from '../../../core/utils/unsubscribe';
import { prisma } from '../../../core/prisma/client';
import { successResponse } from '../../../core/utils/responseFormatter';

interface HomePromoContent {
  description?: string;
  discount?: string;
  oldPrice?: string;
  newPrice?: string;
  code?: string;
  ctaLabel?: string;
}

function parseHomePromoContent(content?: string | null): HomePromoContent {
  if (!content) {
    return {};
  }

  try {
    const parsed = JSON.parse(content);
    if (parsed && typeof parsed === 'object') {
      return parsed as HomePromoContent;
    }
  } catch {
    return { description: content };
  }

  return {};
}

export class CampaignController {
  // GET /api/v1/campaigns/public/home - Campagnes publiques pour la page d'accueil
  getPublicHomeCampaigns = async (req: Request, res: Response) => {
    try {
      const parsedLimit = parseInt(req.query.limit as string, 10);
      const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 10) : 5;
      const now = new Date();

      const select = {
        id: true,
        name: true,
        type: true,
        status: true,
        subject: true,
        content: true,
        product_id: true,
        pack_id: true,
        link_url: true,
        scheduled_at: true,
        sent_at: true,
        created_at: true,
      } as const;

      // Seules les campagnes publiées (ou programmées et arrivées à échéance) sont visibles :
      // les brouillons restent privés. Un public cible vide (NULL) ne doit pas exclure la campagne.
      const campaigns = await prisma.campaign.findMany({
        where: {
          AND: [
            {
              OR: [
                { target_audience: null },
                { target_audience: { notIn: ['home_promo', '"home_promo"'] } },
              ],
            },
            {
              OR: [{ status: 'sent' }, { status: 'scheduled', scheduled_at: { lte: now } }],
            },
          ],
        },
        orderBy: [{ sent_at: 'desc' }, { scheduled_at: 'desc' }, { created_at: 'desc' }],
        take: limit,
        select,
      });

      res.json(successResponse({ campaigns }));
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // GET /api/v1/campaigns/public/home-promo - Bande promo publique pour la page d'accueil
  getPublicHomePromoCampaign = async (req: Request, res: Response) => {
    try {
      const now = new Date();

      const campaign = await prisma.campaign.findFirst({
        where: {
          target_audience: { in: ['home_promo', '"home_promo"'] },
          // Publiée uniquement (bouton « Publier » de l'admin) ; scheduled_at sert ici de date de fin
          status: { in: ['scheduled', 'sent'] },
          OR: [{ scheduled_at: null }, { scheduled_at: { gte: now } }],
        },
        orderBy: [{ updated_at: 'desc' }, { created_at: 'desc' }],
        select: {
          id: true,
          name: true,
          subject: true,
          content: true,
          link_url: true,
          scheduled_at: true,
          status: true,
          created_at: true,
          updated_at: true,
        },
      });

      if (!campaign) {
        return res.json(successResponse({ campaign: null }));
      }

      const content = parseHomePromoContent(campaign.content);

      return res.json(
        successResponse({
          campaign: {
            id: campaign.id,
            name: campaign.name,
            title: campaign.subject || campaign.name,
            description: content.description || 'Profitez d’une remise limitée sur une sélection du moment.',
            discount: content.discount || '',
            oldPrice: content.oldPrice || '',
            newPrice: content.newPrice || '',
            code: content.code || '',
            ctaLabel: content.ctaLabel || 'Voir l’offre',
            linkUrl: campaign.link_url || '/promotions',
            endsAt: campaign.scheduled_at,
            status: campaign.status,
          },
        })
      );
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // GET /api/v1/campaigns - Récupérer toutes les campagnes
  getCampaigns = async (req: Request, res: Response) => {
    try {
      const { page = 1, limit = 20, search, status, type } = req.query;

      const pageNum = parseInt(page as string, 10);
      const limitNum = parseInt(limit as string, 10);
      const skip = (pageNum - 1) * limitNum;

      // Construire les conditions de filtrage
      const where: any = {};

      if (search) {
        where.name = {
          contains: search as string,
          mode: 'insensitive',
        };
      }

      if (status && status !== 'all') {
        where.status = status;
      }

      if (type && type !== 'all') {
        where.type = type;
      }

      // Récupérer les campagnes
      const campaigns = await prisma.campaign.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: {
          created_at: 'desc',
        },
      });

      const total = await prisma.campaign.count({ where });

      res.json(
        successResponse({
          campaigns,
          pagination: {
            page: pageNum,
            limit: limitNum,
            total,
            total_pages: Math.ceil(total / limitNum),
            has_next: pageNum * limitNum < total,
            has_prev: pageNum > 1,
          },
        })
      );
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // GET /api/v1/campaigns/stats - Statistiques des campagnes
  getCampaignStats = async (req: Request, res: Response) => {
    try {
      const totalCampaigns = await prisma.campaign.count();
      const sentCampaigns = await prisma.campaign.count({
        where: { status: 'sent' },
      });
      const draftCampaigns = await prisma.campaign.count({
        where: { status: 'draft' },
      });
      const scheduledCampaigns = await prisma.campaign.count({
        where: { status: 'scheduled' },
      });

      // Calculer le taux de succès moyen
      const sentCampaignsData = await prisma.campaign.findMany({
        where: { status: 'sent', sent_count: { gt: 0 } },
        select: { sent_count: true, clicked_count: true },
      });

      let averageSuccessRate = 0;
      if (sentCampaignsData.length > 0) {
        const totalRate = sentCampaignsData.reduce((sum, campaign) => {
          return sum + campaign.clicked_count / campaign.sent_count;
        }, 0);
        averageSuccessRate = Math.round((totalRate / sentCampaignsData.length) * 100);
      }

      res.json(
        successResponse({
          totalCampaigns,
          sentCampaigns,
          draftCampaigns,
          scheduledCampaigns,
          averageSuccessRate,
        })
      );
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // POST /api/v1/campaigns - Créer une campagne
  createCampaign = async (req: Request, res: Response) => {
    try {
      const { name, type, subject, content, target_audience, scheduled_at, link_url, status } = req.body;

      const campaign = await prisma.campaign.create({
        data: {
          name,
          type,
          status: status || (scheduled_at ? 'scheduled' : 'draft'),
          subject,
          content,
          link_url,
          target_audience: target_audience || null,
          scheduled_at: scheduled_at ? new Date(scheduled_at) : null,
        },
      });

      res.status(201).json(successResponse(campaign));
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // PUT /api/v1/campaigns/:id - Mettre à jour une campagne
  updateCampaign = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const { name, type, status, subject, content, target_audience, scheduled_at, link_url } = req.body;

      const campaign = await prisma.campaign.update({
        where: { id },
        data: {
          name,
          type,
          status,
          subject,
          content,
          link_url,
          target_audience: target_audience || null,
          scheduled_at: scheduled_at ? new Date(scheduled_at) : null,
          updated_at: new Date(),
        },
      });

      res.json(successResponse(campaign));
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // DELETE /api/v1/campaigns/:id - Supprimer une campagne
  deleteCampaign = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;

      await prisma.campaign.delete({
        where: { id },
      });

      res.json(successResponse({ message: 'Campagne supprimée avec succès' }));
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // POST /api/v1/campaigns/:id/send - Publier une campagne
  // - type « email » : envoi réel aux abonnés actifs de la newsletter (Brevo), puis publication
  // - autres types : publication sur la page d'accueil uniquement
  sendCampaign = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const campaign = await prisma.campaign.findUnique({ where: { id } });
      if (!campaign) {
        return res.status(404).json({ success: false, message: 'Campagne introuvable' });
      }

      const isEmail = campaign.type === 'email' && !String(campaign.target_audience ?? '').includes('home_promo');
      let sentCount = campaign.sent_count;
      let failed = 0;

      if (isEmail) {
        if (!BrevoService.isConfigured()) {
          return res.status(503).json({
            success: false,
            message: 'Envoi d’emails indisponible : la clé Brevo (BREVO_API_KEY) n’est pas configurée sur le serveur.',
          });
        }
        if (!campaign.subject?.trim() || !campaign.content?.trim()) {
          return res.status(400).json({ success: false, message: 'Un objet et un message sont nécessaires pour envoyer un email.' });
        }
        const subscribers = await prisma.newsletterSubscriber.findMany({
          where: { is_active: true },
          select: { email: true },
        });
        if (subscribers.length === 0) {
          return res.status(400).json({ success: false, message: 'Aucun abonné actif à la newsletter.' });
        }
        const ctaUrl = absoluteUrl(campaign.link_url);
        const result = await BrevoService.sendPersonalizedEmails({
          subject: campaign.subject,
          tags: ['newsletter', `campaign-${campaign.id}`],
          recipients: subscribers.map(({ email }) => ({
            email,
            htmlContent: campaignEmail({
              title: campaign.subject!,
              content: campaign.content!,
              ctaUrl,
              unsubscribeUrl: unsubscribeUrl(email),
            }),
          })),
        });
        sentCount = result.sent;
        failed = result.failed;
        if (result.sent === 0) {
          return res.status(502).json({ success: false, message: 'Brevo a refusé l’envoi. Vérifiez la clé API et l’expéditeur validé.' });
        }
      }

      const updated = await prisma.campaign.update({
        where: { id },
        data: { status: 'sent', sent_at: new Date(), sent_count: sentCount },
      });

      res.json(
        successResponse({
          ...updated,
          emails_sent: isEmail ? sentCount : 0,
          emails_failed: failed,
          message: isEmail
            ? `Email envoyé à ${sentCount} abonné(s)${failed ? `, ${failed} échec(s)` : ''}`
            : 'Campagne publiée sur l’accueil',
        })
      );
    } catch (error) {
      this.handleError(error, res);
    }
  };


  private handleError = (error: any, res: Response) => {
    console.error('CampaignController error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur interne du serveur',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  };
}
