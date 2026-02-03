import { Request, Response } from 'express';
import { prisma } from '../../../core/prisma/client';
import { successResponse } from '../../../core/utils/responseFormatter';

export class CampaignController {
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
      const { name, type, subject, content, target_audience, scheduled_at } = req.body;

      const campaign = await prisma.campaign.create({
        data: {
          name,
          type,
          subject,
          content,
          target_audience: target_audience ? JSON.stringify(target_audience) : null,
          scheduled_at: scheduled_at ? new Date(scheduled_at) : null,
          status: scheduled_at ? 'scheduled' : 'draft',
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
      const { name, type, status, subject, content, target_audience, scheduled_at } = req.body;

      const campaign = await prisma.campaign.update({
        where: { id },
        data: {
          name,
          type,
          status,
          subject,
          content,
          target_audience: target_audience ? JSON.stringify(target_audience) : null,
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

  // POST /api/v1/campaigns/:id/send - Envoyer une campagne
  sendCampaign = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;

      // Mettre à jour le statut et les dates
      const campaign = await prisma.campaign.update({
        where: { id },
        data: {
          status: 'sent',
          sent_at: new Date(),
          // Ici on simulerait l'envoi réel et mettrait à jour les compteurs
          sent_count: 100, // Simulation
          opened_count: 70, // Simulation
          clicked_count: 25, // Simulation
        },
      });

      res.json(
        successResponse({
          ...campaign,
          message: 'Campagne envoyée avec succès',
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
