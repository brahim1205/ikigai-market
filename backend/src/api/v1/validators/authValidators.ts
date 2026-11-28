import { z } from 'zod';

export const registerSchema = z.object({
  phone: z
    .string()
    .min(1, 'Le numéro de téléphone est requis')
    .max(20, 'Le numéro de téléphone ne peut pas dépasser 20 caractères'),
  full_name: z
    .string()
    .min(1, 'Le nom complet est requis')
    .max(255, 'Le nom complet ne peut pas dépasser 255 caractères'),
  email: z.string().email("L'adresse email n'est pas valide").optional().or(z.literal('')),
  password: z
    .string()
    .min(1, 'Le mot de passe est requis')
    .max(100, 'Le mot de passe ne peut pas dépasser 100 caractères'),
});

export const loginSchema = z
  .object({
    phone: z.string().optional(),
    email: z.string().email("L'adresse email n'est pas valide").optional().or(z.literal('')),
    password: z.string().min(1, 'Le mot de passe est requis'),
  })
  .refine((data) => data.phone || data.email, {
    message: "Le numéro de téléphone ou l'email est requis",
  });

// Le refresh token est normalement lu depuis le cookie httpOnly (inaccessible au JS) :
// le corps est donc optionnel. Le contrôleur rejette la requête si aucun des deux n'est fourni.
export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1).optional(),
});

// Schema for requesting password reset (by phone)
export const forgotPasswordSchema = z.object({
  phone: z
    .string()
    .min(9, 'Le numéro de téléphone doit contenir au moins 9 caractères')
    .max(20, 'Le numéro de téléphone ne peut pas dépasser 20 caractères'),
});

// Schema for resetting password with verification code
export const resetPasswordSchema = z.object({
  phone: z
    .string()
    .min(9, 'Le numéro de téléphone doit contenir au moins 9 caractères')
    .max(20, 'Le numéro de téléphone ne peut pas dépasser 20 caractères'),
  verificationCode: z.string().min(6, 'Le code de vérification doit contenir 6 caractères').max(6, 'Le code de vérification doit contenir 6 caractères'),
  newPassword: z
    .string()
    .min(8, 'Le mot de passe doit contenir au moins 8 caractères')
    .max(100, 'Le mot de passe ne peut pas dépasser 100 caractères')
    .regex(/[A-Z]/, 'Le mot de passe doit contenir au moins une majuscule')
    .regex(/[a-z]/, 'Le mot de passe doit contenir au moins une minuscule')
    .regex(/[0-9]/, 'Le mot de passe doit contenir au moins un chiffre')
    .regex(/[^A-Za-z0-9]/, 'Le mot de passe doit contenir au moins un caractère spécial'),
});

// Changement de mot de passe d'un utilisateur connecté (mêmes règles que la réinitialisation)
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Le mot de passe actuel est requis'),
  newPassword: resetPasswordSchema.shape.newPassword,
});

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
