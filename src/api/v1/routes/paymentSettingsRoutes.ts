import { Router } from 'express';
import { prisma } from '../../../core/prisma/client';

const router = Router();

// Route publique pour récupérer les méthodes de paiement activées
router.get('/', async (req, res) => {
  try {
    // Récupérer les paramètres de paiement depuis la base de données
    const settings = await prisma.adminSettings.findFirst({
      where: { key: 'payment_settings' }
    });

    // Valeurs par défaut si pas de paramètres
    const defaultSettings = {
      stripeEnabled: false,
      paypalEnabled: false,
      bankTransferEnabled: false,
      cashEnabled: true,
      orangeMoneyEnabled: true,
      waveEnabled: true
    };

    let parsedSettings = defaultSettings;
    
    if (settings && settings.value) {
      try {
        parsedSettings = { ...defaultSettings, ...JSON.parse(settings.value) };
      } catch (e) {
        console.error('Error parsing payment settings:', e);
      }
    }

    // Retourner seulement les méthodes activées
    const enabledMethods = [];
    
    if (parsedSettings.stripeEnabled) {
      enabledMethods.push({
        id: 'stripe',
        name: 'Carte bancaire',
        description: 'Paiement par carte bancaire (Stripe)',
        icon: 'ri-bank-card-line'
      });
    }
    
    if (parsedSettings.paypalEnabled) {
      enabledMethods.push({
        id: 'paypal',
        name: 'PayPal',
        description: 'Paiement via PayPal',
        icon: 'ri-paypal-line'
      });
    }
    
    if (parsedSettings.bankTransferEnabled) {
      enabledMethods.push({
        id: 'bank_transfer',
        name: 'Virement bancaire',
        description: 'Paiement par virement bancaire',
        icon: 'ri-bank-line'
      });
    }
    
    if (parsedSettings.cashEnabled) {
      enabledMethods.push({
        id: 'cash',
        name: 'Espèces',
        description: 'Paiement à la livraison',
        icon: 'ri-money-dollar-circle-line'
      });
    }
    
    if (parsedSettings.orangeMoneyEnabled) {
      enabledMethods.push({
        id: 'orange_money',
        name: 'Orange Money',
        description: 'Paiement mobile sécurisé',
        icon: 'ri-mobile-line',
        image: '/images/om.png'
      });
    }
    
    if (parsedSettings.waveEnabled) {
      enabledMethods.push({
        id: 'wave',
        name: 'Wave',
        description: 'Paiement mobile instantané',
        icon: 'ri-pay-fill',
        image: '/images/wave.png'
      });
    }

    res.json({
      success: true,
      data: {
        methods: enabledMethods,
        settings: parsedSettings
      }
    });
  } catch (error) {
    console.error('Error fetching payment settings:', error);
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des paramètres de paiement'
    });
  }
});

export default router;
