import { AdminSettings } from '@prisma/client';
import { prisma } from '../../../core/prisma/client';

export const adminSettingsRepository = {
  async findByKey(key: string): Promise<AdminSettings | null> {
    return prisma.adminSettings.findUnique({
      where: { key },
    });
  },

  async findAll(): Promise<AdminSettings[]> {
    return prisma.adminSettings.findMany({
      orderBy: { category: 'asc' },
    });
  },

  async findByCategory(category: string): Promise<AdminSettings[]> {
    return prisma.adminSettings.findMany({
      where: { category },
      orderBy: { key: 'asc' },
    });
  },

  async upsert(
    key: string,
    value: string,
    description?: string,
    category?: string
  ): Promise<AdminSettings> {
    return prisma.adminSettings.upsert({
      where: { key },
      update: { value, description, category },
      create: { key, value, description, category: category || 'general' },
    });
  },

  async delete(key: string): Promise<boolean> {
    const result = await prisma.adminSettings.delete({
      where: { key },
    });
    return !!result;
  },
};
