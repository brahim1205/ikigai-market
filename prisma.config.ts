import { config } from './src/core/config/index';

export default {
  schema: './prisma/schema.prisma',
  db: {
    url: config.databaseUrl,
  },
};
