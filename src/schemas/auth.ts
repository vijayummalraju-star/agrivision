import { z } from 'zod';

// Messages are i18n keys; screens translate them with t().
const email = z.string().trim().email('validation.email');
const password = z.string().min(8, 'validation.passwordMin').max(128, 'validation.passwordMax');

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'validation.passwordRequired'),
});

export const registerSchema = z
  .object({
    displayName: z.string().trim().min(2, 'validation.nameShort').max(80, 'validation.nameLong'),
    email,
    password,
    confirmPassword: z.string(),
    acceptTerms: z.boolean().refine((value) => value, 'validation.acceptTerms'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'validation.passwordMismatch',
    path: ['confirmPassword'],
  });

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({
    password,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'validation.passwordMismatch',
    path: ['confirmPassword'],
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'validation.passwordRequired'),
    password,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'validation.passwordMismatch',
    path: ['confirmPassword'],
  });

export const verifyOtpSchema = z.object({
  email,
  token: z
    .string()
    .trim()
    .regex(/^\d{6,8}$/, 'validation.code'),
});

export const profileSchema = z.object({
  displayName: z.string().trim().min(2, 'validation.nameShort').max(80, 'validation.nameLong'),
});

export const changeEmailSchema = z.object({ email });

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type ChangeEmailInput = z.infer<typeof changeEmailSchema>;
