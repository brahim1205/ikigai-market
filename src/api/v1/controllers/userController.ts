import { Request, Response } from 'express';
import { prisma } from '../../../core/prisma/client';
import { successResponse } from '../../../core/utils/responseFormatter';

export class UserController {
  // GET /api/v1/users/profile - Récupérer le profil de l'utilisateur connecté
  getUserProfile = async (req: Request, res: Response) => {
    try {
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Utilisateur non authentifié',
        });
      }

      // Récupérer l'utilisateur
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          phone: true,
          full_name: true,
          email: true,
          role: true,
          created_at: true,
          _count: {
            select: {
              orders: true,
            },
          },
        },
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'Utilisateur non trouvé',
        });
      }

      // Calculer les statistiques de l'utilisateur
      const orderStats = await prisma.order.aggregate({
        where: { user_id: userId },
        _sum: { total: true },
        _count: true,
      });

      const profile = {
        id: user.id,
        phone: user.phone,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
        created_at: user.created_at.toISOString(),
        order_count: orderStats._count,
        total_spent: Number(orderStats._sum.total || 0),
      };

      res.json(successResponse(profile));
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // GET /api/v1/client/reviews - Avis du client connecté
  getMyReviews = async (req: Request, res: Response) => {
    try {
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Utilisateur non authentifié',
        });
      }

      const reviews = await prisma.productReview.findMany({
        where: {
          user_id: userId,
        },
        orderBy: {
          created_at: 'desc',
        },
        select: {
          id: true,
          rating: true,
          title: true,
          comment: true,
          is_verified: true,
          created_at: true,
          product: {
            select: {
              id: true,
              name: true,
              image: true,
            },
          },
        },
      });

      res.json(
        successResponse(
          reviews.map((review) => ({
            id: review.id,
            rating: review.rating,
            title: review.title,
            comment: review.comment,
            is_verified: review.is_verified,
            created_at: review.created_at,
            product: review.product,
          }))
        )
      );
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // DELETE /api/v1/client/reviews/:id - Supprimer un avis du client connecté
  deleteMyReview = async (req: Request, res: Response) => {
    try {
      const userId = req.user?.id;
      const reviewId = req.params.id;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'Utilisateur non authentifié',
        });
      }

      const review = await prisma.productReview.findFirst({
        where: {
          id: reviewId,
          user_id: userId,
        },
        select: { id: true },
      });

      if (!review) {
        return res.status(404).json({
          success: false,
          message: 'Avis introuvable',
        });
      }

      await prisma.productReview.delete({
        where: {
          id: reviewId,
        },
      });

      res.json(
        successResponse({
          deleted: true,
          id: reviewId,
        })
      );
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // GET /api/v1/users - Récupérer tous les utilisateurs avec statistiques
  getUsersWithStats = async (req: Request, res: Response) => {
    try {
      const { page = 1, limit = 20, search, status } = req.query;

      const pageNum = parseInt(page as string, 10);
      const limitNum = parseInt(limit as string, 10);
      const skip = (pageNum - 1) * limitNum;

      // Construire les conditions de filtrage
      const where: any = {};

      if (search) {
        where.OR = [
          { full_name: { contains: search as string, mode: 'insensitive' } },
          { email: { contains: search as string, mode: 'insensitive' } },
          { phone: { contains: search as string } },
        ];
      }

      if (status && status !== 'all') {
        // Pour l'instant, on considère tous les utilisateurs comme actifs
        // Plus tard, on pourra ajouter un champ status dans le modèle User
      }

      // Récupérer les utilisateurs avec leurs statistiques de commandes en une seule requête optimisée
      const users = await prisma.user.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: {
          created_at: 'desc',
        },
      });

      // Récupérer toutes les statistiques de commandes en une seule requête
      const userIds = users.map((user) => user.id);
      const orderStats = await prisma.order.groupBy({
        by: ['user_id'],
        where: {
          user_id: { in: userIds },
        },
        _sum: {
          total: true,
        },
        _count: true,
      });

      // Récupérer les dernières commandes pour chaque utilisateur
      const lastOrders = await prisma.order.findMany({
        where: {
          user_id: { in: userIds },
        },
        select: {
          user_id: true,
          created_at: true,
        },
        orderBy: {
          created_at: 'desc',
        },
        distinct: ['user_id'],
      });

      // Créer une map pour un accès rapide aux statistiques
      const statsMap = new Map();
      orderStats.forEach((stat) => {
        statsMap.set(stat.user_id, {
          order_count: stat._count,
          total_spent: Number(stat._sum.total || 0),
        });
      });

      const lastOrderMap = new Map();
      lastOrders.forEach((order) => {
        lastOrderMap.set(order.user_id, order.created_at);
      });

      // Construire la réponse avec les statistiques
      const usersWithStats = users.map((user) => {
        const stats = statsMap.get(user.id) || { order_count: 0, total_spent: 0 };
        const lastOrderDate = lastOrderMap.get(user.id);

        return {
          id: user.id,
          email: user.email,
          full_name: user.full_name,
          phone: user.phone,
          created_at: user.created_at.toISOString(),
          last_login: lastOrderDate?.toISOString() || null,
          order_count: stats.order_count,
          total_spent: stats.total_spent,
          status: 'active', // Pour l'instant, tous les utilisateurs sont actifs
        };
      });

      // Statistiques globales
      const totalUsers = await prisma.user.count({ where });
      const activeUsers = totalUsers; // Pour l'instant
      const totalOrders = await prisma.order.count();
      const totalRevenue = await prisma.order.aggregate({
        _sum: { total: true },
      });

      res.json(
        successResponse({
          users: usersWithStats,
          stats: {
            totalUsers,
            activeUsers,
            totalOrders,
            totalRevenue: Number(totalRevenue._sum.total || 0),
          },
          pagination: {
            page: pageNum,
            limit: limitNum,
            total: totalUsers,
            total_pages: Math.ceil(totalUsers / limitNum),
            has_next: pageNum * limitNum < totalUsers,
            has_prev: pageNum > 1,
          },
        })
      );
    } catch (error) {
      this.handleError(error, res);
    }
  };

  // GET /api/v1/users/stats - Statistiques générales des utilisateurs
  getUserStats = async (req: Request, res: Response) => {
    try {
      const totalUsers = await prisma.user.count();
      const activeUsers = totalUsers; // Pour l'instant

      // Statistiques des commandes
      const totalOrders = await prisma.order.count();
      const totalRevenue = await prisma.order.aggregate({
        _sum: { total: true },
      });

      // Répartition par période (7 derniers jours)
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const newUsersLastWeek = await prisma.user.count({
        where: {
          created_at: {
            gte: sevenDaysAgo,
          },
        },
      });

      res.json(
        successResponse({
          totalUsers,
          activeUsers,
          totalOrders,
          totalRevenue: Number(totalRevenue._sum.total || 0),
          newUsersLastWeek,
        })
      );
    } catch (error) {
      this.handleError(error, res);
    }
  };

  private handleError = (error: any, res: Response) => {
    console.error('UserController error:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur interne du serveur',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  };
}
