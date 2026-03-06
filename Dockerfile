# ======================
# Build stage
# ======================
FROM node:22-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install ALL deps (including dev)
RUN npm install --ignore-scripts

# Copy Prisma schema
COPY prisma ./prisma/

# Generate Prisma client
RUN npx prisma generate

# Copy remaining source files
COPY . .

# Build TypeScript
RUN npm run build


# ======================
# Production stage
# ======================
FROM node:22-alpine AS production

WORKDIR /app

ENV NODE_ENV=production

# Copy only production deps
COPY package*.json ./
RUN npm install --omit=dev --ignore-scripts

# Generate Prisma client after schema is available
COPY prisma ./prisma/
RUN npx prisma generate

# Copy Prisma client from builder
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma

# Copy built files from builder
COPY --from=builder /app/dist ./dist

# Install curl and OpenSSL 1.1 for Prisma
RUN apk add --no-cache curl openssl

# Create non-root user
RUN addgroup -S nodejs && adduser -S nodejs -G nodejs

# Create logs directory with proper permissions
RUN mkdir -p logs && chown -R nodejs:nodejs logs

USER nodejs

EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:3000/health || exit 1

# Start app
CMD ["node", "dist/server.js"]
