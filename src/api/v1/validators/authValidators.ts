import { z } from 'zod';

export const registerSchema = z.object({
  phone: z
    .string()
    .min(9, 'Le numéro de téléphone doit contenir au moins 9 caractères')
    .max(20, 'Le numéro de téléphone ne peut pas dépasser 20 caractères'),
  full_name: z
    .string()
    .min(2, 'Le nom complet doit contenir au moins 2 caractères')
    .max(255, 'Le nom complet ne peut pas dépasser 255 caractères'),
  email: z.string().email("L'adresse email n'est pas valide").optional(),
  password: z
    .string()
    .min(12, 'Le mot de passe doit contenir au moins 12 caractères')
    .max(100, 'Le mot de passe ne peut pas dépasser 100 caractères')
    .regex(/[A-Z]/, 'Le mot de passe doit contenir au moins une majuscule')
    .regex(/[a-z]/, 'Le mot de passe doit contenir au moins une minuscule')
    .regex(/[0-9]/, 'Le mot de passe doit contenir au moins un chiffre')
    .regex(/[^A-Za-z0-9]/, 'Le mot de passe doit contenir au moins un caractère spécial'),
});

export const loginSchema = z
  .object({
    phone: z.string().optional(),
    email: z.string().email("L'adresse email n'est pas valide").optional(),
    password: z.string().min(1, 'Le mot de passe est requis'),
  })
  .refine((data) => data.phone || data.email, {
    message: "Le numéro de téléphone ou l'email est requis",
  });

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Le token de rafraîchissement est requis'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
