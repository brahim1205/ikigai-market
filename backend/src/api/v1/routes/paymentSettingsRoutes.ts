import { Router } from 'express';
import { prisma } from '../../../core/prisma/client';

const router = Router();

/**
 * Méthodes de paiement réellement prises en charge par le backend
 * (cf. enum PaymentMethod du schéma Prisma et orderValidators).
 */
const SUPPORTED_METHODS = [
  {
    id: 'orange_money',
    flag: 'orangeMoneyEnabled',
    name: 'Orange Money',
    description: 'Paiement mobile sécurisé',
    icon: 'ri-mobile-line',
    image: '/images/om.png',
  },
  {
    id: 'wave',
    flag: 'waveEnabled',
    name: 'Wave',
    description: 'Paiement mobile instantané',
    icon: 'ri-pay-fill',
    image: '/images/wave.png',
  },
  {
    id: 'cash_on_delivery',
    flag: 'cashEnabled',
    name: 'Espèces',
    description: 'Paiement à la livraison',
    icon: 'ri-money-dollar-circle-line',
  },
] as const;

type Flag = (typeof SUPPORTED_METHODS)[number]['flag'];

const DEFAULT_FLAGS: Record<Flag, boolean> = {
  orangeMoneyEnabled: true,
  waveEnabled: true,
  cashEnabled: true,
};

/**
 * Route PUBLIQUE : ne renvoie que des booléens d'activation.
 * Le contenu brut du réglage `payment_settings` n'est jamais exposé
 * (il a pu contenir des clés API saisies dans l'admin).
 */
router.get('/', async (_req, res) => {
  try {
    const settings = await prisma.adminSettings.findFirst({ where: { key: 'payment_settings' } });

    const flags = { ...DEFAULT_FLAGS };
    if (settings?.value) {
      try {
        const stored = JSON.parse(settings.value) as Record<string, unknown>;
        for (const key of Object.keys(flags) as Flag[]) {
          if (typeof stored[key] === 'boolean') flags[key] = stored[key] as boolean;
        }
      } catch (e) {
        console.error('Error parsing payment settings:', e);
      }
    }

    const methods = SUPPORTED_METHODS.filter((m) => flags[m.flag]).map(
      ({ flag: _flag, ...method }) => method
    );

    res.json({ success: true, data: { methods, settings: flags } });
  } catch (error) {
    console.error('Error fetching payment settings:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des paramètres de paiement',
    });
  }
});

export default router;
