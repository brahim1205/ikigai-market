import { Request, Response } from 'express';
import { adminSettingsRepository } from '../repositories/adminSettingsRepository';

export const adminSettingsController = {
  async getPublicMaintenanceStatus(req: Request, res: Response) {
    try {
      const setting = await adminSettingsRepository.findByKey('store_settings');
      let parsed: Record<string, unknown> = {};

      if (setting?.value) {
        try {
          parsed = JSON.parse(setting.value);
        } catch {
          parsed = {};
        }
      }

      res.status(200).json({
        success: true,
        data: {
          maintenance: parsed.maintenance === true,
          message:
            typeof parsed.maintenanceMessage === 'string' && parsed.maintenanceMessage.trim()
              ? parsed.maintenanceMessage
              : 'Le site est actuellement en mode maintenance. Nous revenons très bientôt.',
        },
      });
    } catch (error) {
      console.error('Error fetching maintenance status:', error);
      res.status(200).json({
        success: true,
        data: {
          maintenance: false,
          message: 'Le site est actuellement en mode maintenance. Nous revenons très bientôt.',
        },
      });
    }
  },

  async getAllSettings(req: Request, res: Response) {
    try {
      const settings = await adminSettingsRepository.findAll();

      // Convertir en objet clé-valeur pour le frontend
      const settingsObject: Record<string, string> = {};
      settings.forEach((setting) => {
        settingsObject[setting.key] = setting.value;
      });

      res.status(200).json({
        success: true,
        data: settingsObject,
      });
    } catch (error) {
      console.error('Error fetching admin settings:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération des paramètres',
      });
    }
  },

  async getSettingsByKey(req: Request, res: Response) {
    try {
      const { key } = req.params;
      const setting = await adminSettingsRepository.findByKey(key);

      if (!setting) {
        return res.status(404).json({
          success: false,
          message: 'Paramètre non trouvé',
        });
      }

      res.status(200).json({
        success: true,
        data: setting,
      });
    } catch (error) {
      console.error('Error fetching admin setting:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération du paramètre',
      });
    }
  },

  async updateSettings(req: Request, res: Response) {
    try {
      const { key, value, description, category } = req.body;

      if (!key || value === undefined) {
        return res.status(400).json({
          success: false,
          message: 'Clé et valeur sont requis',
        });
      }

      const setting = await adminSettingsRepository.upsert(key, value, description, category);

      res.status(200).json({
        success: true,
        data: setting,
        message: 'Paramètre mis à jour avec succès',
      });
    } catch (error) {
      console.error('Error updating admin setting:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la mise à jour du paramètre',
      });
    }
  },

  async deleteSettings(req: Request, res: Response) {
    try {
      const { key } = req.params;

      const deleted = await adminSettingsRepository.delete(key);

      if (!deleted) {
        return res.status(404).json({
          success: false,
          message: 'Paramètre non trouvé',
        });
      }

      res.status(200).json({
        success: true,
        message: 'Paramètre supprimé avec succès',
      });
    } catch (error) {
      console.error('Error deleting admin setting:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la suppression du paramètre',
      });
    }
  },
};
