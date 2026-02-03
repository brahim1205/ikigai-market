import { randomUUID } from 'crypto'
import { prisma } from '../../../core/prisma/client'
import { RefreshToken } from '@prisma/client'
import bcrypt from 'bcryptjs'

export class RefreshTokenRepository {
  async create(data: {
    user_id: string
    token_hash: string
    expires_at: Date
  }): Promise<RefreshToken> {
    return prisma.refreshToken.create({
      data: {
        id: randomUUID(),
        user_id: data.user_id,
        token_hash: data.token_hash,
        expires_at: data.expires_at,
      },
    })
  }

  async findByTokenHash(tokenHash: string): Promise<RefreshToken | null> {
    return prisma.refreshToken.findUnique({
      where: { token_hash: tokenHash },
    })
  }

  async deleteByUserId(userId: string): Promise<void> {
    await prisma.refreshToken.deleteMany({
      where: { user_id: userId },
    })
  }

  async deleteByTokenHash(tokenHash: string): Promise<void> {
    await prisma.refreshToken.deleteMany({
      where: { token_hash: tokenHash },
    })
  }

  async hashToken(token: string): Promise<string> {
    return bcrypt.hash(token, 12)
  }

  async verifyTokenHash(token: string, hash: string): Promise<boolean> {
    return bcrypt.compare(token, hash)
  }
}