-- @updatedAt est géré par Prisma : pas de valeur par défaut en base
ALTER TABLE "newsletter_subscribers" ALTER COLUMN "updated_at" DROP DEFAULT;
