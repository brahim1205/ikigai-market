import { PrismaClient, CampaignType } from '@prisma/client';

const prisma = new PrismaClient();

const HOME_CAMPAIGN_NAME = process.env.HOME_CAMPAIGN_NAME || 'Promo Accueil IKIGAI';
const HOME_CAMPAIGN_SUBJECT = process.env.HOME_CAMPAIGN_SUBJECT || 'Offres spéciales cette semaine';
const HOME_CAMPAIGN_CONTENT =
  process.env.HOME_CAMPAIGN_CONTENT ||
  'Profitez de nos meilleures offres sur les produits frais et bio. Livraison rapide sur Dakar.';
const HOME_CAMPAIGN_TYPE = (process.env.HOME_CAMPAIGN_TYPE || 'social') as CampaignType;

const allowedTypes: CampaignType[] = ['email', 'sms', 'push', 'social'];
const campaignType: CampaignType = allowedTypes.includes(HOME_CAMPAIGN_TYPE)
  ? HOME_CAMPAIGN_TYPE
  : 'social';

async function ensureHomeCampaign() {
  console.log('📣 Vérification/Création de la campagne homepage...');

  const existing = await prisma.campaign.findFirst({
    where: { name: HOME_CAMPAIGN_NAME },
  });

  if (existing) {
    const updated = await prisma.campaign.update({
      where: { id: existing.id },
      data: {
        type: campaignType,
        status: 'sent',
        subject: HOME_CAMPAIGN_SUBJECT,
        content: HOME_CAMPAIGN_CONTENT,
        target_audience: JSON.stringify({ segment: 'all', placement: 'homepage' }),
        scheduled_at: null,
        sent_at: new Date(),
        sent_count: existing.sent_count > 0 ? existing.sent_count : 100,
        opened_count: existing.opened_count > 0 ? existing.opened_count : 60,
        clicked_count: existing.clicked_count > 0 ? existing.clicked_count : 20,
      },
    });

    console.log(`♻️  Campagne mise à jour: ${updated.name} (${updated.id})`);
    return;
  }

  const created = await prisma.campaign.create({
    data: {
      name: HOME_CAMPAIGN_NAME,
      type: campaignType,
      status: 'sent',
      subject: HOME_CAMPAIGN_SUBJECT,
      content: HOME_CAMPAIGN_CONTENT,
      target_audience: JSON.stringify({ segment: 'all', placement: 'homepage' }),
      scheduled_at: null,
      sent_at: new Date(),
      sent_count: 100,
      opened_count: 60,
      clicked_count: 20,
    },
  });

  console.log(`✅ Campagne créée: ${created.name} (${created.id})`);
}

ensureHomeCampaign()
  .catch((error) => {
    console.error('❌ Erreur création campagne homepage:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
