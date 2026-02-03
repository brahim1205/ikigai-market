import { prisma } from '../../../core/prisma/client';
import { User, UserRole } from '@prisma/client';
import { Encryption } from '../../../core/utils/encryption';

export class UserRepository {
  async findByPhone(phone: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { phone },
    });
  }

  async findByEmail(email: string): Promise<User | null> {
    // Recherche par hash pour la sécurité
    const emailHash = Encryption.hashForSearch(email);
    const user = await prisma.user.findFirst({
      where: { email_hash: emailHash },
    });

    if (user && user.encrypted_email) {
      // Déchiffre l'email pour vérification
      try {
        const decryptedEmail = Encryption.decrypt(user.encrypted_email);
        if (decryptedEmail === email) {
          return user;
        }
      } catch (error) {
        // En cas d'erreur de déchiffrement, ne retourne rien
        return null;
      }
    }

    return null;
  }

  async findById(id: string): Promise<User | null> {
    return prisma.user.findUnique({
      where: { id },
    });
  }

  async create(data: {
    phone: string;
    full_name?: string;
    email?: string;
    password: string;
    role?: UserRole;
  }): Promise<User> {
    return prisma.user.create({
      data: {
        id: crypto.randomUUID(),
        phone: data.phone,
        full_name: data.full_name,
        email: data.email,
        password: data.password,
        role: data.role || UserRole.client,
      },
    });
  }

  async update(id: string, data: Partial<User>): Promise<User> {
    return prisma.user.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<User> {
    return prisma.user.delete({
      where: { id },
    });
  }
}
