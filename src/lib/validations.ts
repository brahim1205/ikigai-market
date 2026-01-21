import { z } from 'zod';

// Email validation
export const emailSchema = z.string().email('Veuillez entrer une adresse email valide');

// Password validation
export const passwordSchema = z
  .string()
  .min(8, 'Le mot de passe doit contenir au moins 8 caractères')
  .regex(/[A-Z]/, 'Le mot de passe doit contenir au moins une lettre majuscule')
  .regex(/[a-z]/, 'Le mot de passe doit contenir au moins une lettre minuscule')
  .regex(/[0-9]/, 'Le mot de passe doit contenir au moins un chiffre');

// Full name validation
export const fullNameSchema = z
  .string()
  .min(2, 'Le nom doit contenir au moins 2 caractères')
  .max(50, 'Le nom ne peut pas dépasser 50 caractères');

// Phone number validation (Senegal format)
export const phoneSchema = z
  .string()
  .regex(/^(\+221)?[0-9]{9}$/, 'Veuillez entrer un numéro de téléphone valide');

// Login form
export const loginSchema = z.object({
  phone: phoneSchema,
  password: z.string().min(1, 'Le mot de passe est requis'),
  rememberMe: z.boolean().optional(),
});

export type LoginFormData = z.infer<typeof loginSchema>;

// Register form
export const registerSchema = z
  .object({
    firstName: fullNameSchema,
    lastName: fullNameSchema,
    phone: phoneSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
    acceptTerms: z.boolean().refine((val) => val === true, {
      message: 'Vous devez accepter les conditions générales',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Les mots de passe ne correspondent pas',
    path: ['confirmPassword'],
  });

export type RegisterFormData = z.infer<typeof registerSchema>;

// Reset password form
export const resetPasswordSchema = z.object({
  email: emailSchema,
});

export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;

// New password form (after email link)
export const newPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Les mots de passe ne correspondent pas',
    path: ['confirmPassword'],
  });

export type NewPasswordFormData = z.infer<typeof newPasswordSchema>;

// Contact form
export const contactSchema = z.object({
  fullName: fullNameSchema,
  email: emailSchema,
  phone: phoneSchema.optional(),
  subject: z.string().min(5, 'Le sujet doit contenir au moins 5 caractères'),
  message: z.string().min(20, 'Le message doit contenir au least 20 caractères'),
});

export type ContactFormData = z.infer<typeof contactSchema>;

// Product review form
export const reviewSchema = z.object({
  rating: z.number().min(1, 'Veuillez sélectionner une note').max(5),
  title: z.string().max(100, 'Le titre ne peut pas dépasser 100 caractères').optional(),
  comment: z.string().min(10, 'L\'avis doit contenir au moins 10 caractères'),
});

export type ReviewFormData = z.infer<typeof reviewSchema>;

// Promo code form
export const promoCodeSchema = z.object({
  code: z.string().min(3, 'Le code promo doit contenir au moins 3 caractères'),
});

export type PromoCodeFormData = z.infer<typeof promoCodeSchema>;

// Checkout form
export const checkoutSchema = z.object({
  firstName: fullNameSchema,
  lastName: fullNameSchema,
  email: emailSchema,
  phone: phoneSchema,
  address: z.string().min(10, 'L\'adresse doit contenir au moins 10 caractères'),
  city: z.string().min(2, 'La ville est requise'),
  postalCode: z.string().min(4, 'Le code postal est requis'),
  notes: z.string().optional(),
});

export type CheckoutFormData = z.infer<typeof checkoutSchema>;

