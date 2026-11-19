import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  profileSchema,
  registerSchema,
  resetPasswordSchema,
  verifyOtpSchema,
} from '@/src/schemas/auth';

function firstMessage(result: { success: boolean; error?: { issues: { message: string }[] } }) {
  return result.success ? null : result.error?.issues[0]?.message;
}

const validRegistration = {
  displayName: 'Ravi',
  email: 'ravi@example.com',
  password: 'securepass',
  confirmPassword: 'securepass',
  acceptTerms: true,
};

describe('auth schemas', () => {
  it('accepts a valid login and trims the email', () => {
    const result = loginSchema.safeParse({ email: '  farmer@example.com ', password: 'x' });
    expect(result.success).toBe(true);
    expect(result.success && result.data.email).toBe('farmer@example.com');
  });

  it('does not apply the sign-up length rule to an existing password', () => {
    expect(loginSchema.safeParse({ email: 'farmer@example.com', password: 'short' }).success).toBe(true);
  });

  it('requires an email and a password to sign in', () => {
    expect(firstMessage(loginSchema.safeParse({ email: 'not-an-email', password: 'x' }))).toBe(
      'validation.email',
    );
    expect(firstMessage(loginSchema.safeParse({ email: 'farmer@example.com', password: '' }))).toBe(
      'validation.passwordRequired',
    );
  });

  it('accepts a complete registration', () => {
    expect(registerSchema.safeParse(validRegistration).success).toBe(true);
  });

  it('requires matching passwords on register', () => {
    const result = registerSchema.safeParse({ ...validRegistration, confirmPassword: 'different' });
    expect(firstMessage(result)).toBe('validation.passwordMismatch');
  });

  it('requires the terms to be accepted', () => {
    const result = registerSchema.safeParse({ ...validRegistration, acceptTerms: false });
    expect(firstMessage(result)).toBe('validation.acceptTerms');
  });

  it('rejects short passwords and short names on register', () => {
    expect(
      firstMessage(
        registerSchema.safeParse({ ...validRegistration, password: 'short', confirmPassword: 'short' }),
      ),
    ).toBe('validation.passwordMin');
    expect(firstMessage(registerSchema.safeParse({ ...validRegistration, displayName: ' R ' }))).toBe(
      'validation.nameShort',
    );
  });

  it('accepts forgot-password email', () => {
    expect(forgotPasswordSchema.safeParse({ email: 'a@b.com' }).success).toBe(true);
  });

  it('validates reset password match', () => {
    expect(
      resetPasswordSchema.safeParse({ password: 'newpassword', confirmPassword: 'newpassword' }).success,
    ).toBe(true);
    expect(
      firstMessage(resetPasswordSchema.safeParse({ password: 'newpassword', confirmPassword: 'other' })),
    ).toBe('validation.passwordMismatch');
  });

  it('requires the current password when changing it', () => {
    const base = { currentPassword: 'oldpassword', password: 'newpassword', confirmPassword: 'newpassword' };
    expect(changePasswordSchema.safeParse(base).success).toBe(true);
    expect(firstMessage(changePasswordSchema.safeParse({ ...base, currentPassword: '' }))).toBe(
      'validation.passwordRequired',
    );
  });

  it('accepts 6 to 8 digit email codes only', () => {
    const email = 'a@b.com';
    expect(verifyOtpSchema.safeParse({ email, token: '123456' }).success).toBe(true);
    expect(verifyOtpSchema.safeParse({ email, token: ' 12345678 ' }).success).toBe(true);
    expect(firstMessage(verifyOtpSchema.safeParse({ email, token: '12345' }))).toBe('validation.code');
    expect(firstMessage(verifyOtpSchema.safeParse({ email, token: '12a456' }))).toBe('validation.code');
  });

  it('limits the display name to 80 characters', () => {
    expect(profileSchema.safeParse({ displayName: 'x'.repeat(80) }).success).toBe(true);
    expect(firstMessage(profileSchema.safeParse({ displayName: 'x'.repeat(81) }))).toBe(
      'validation.nameLong',
    );
  });

  it('uses translation keys for every message', () => {
    const result = registerSchema.safeParse({
      displayName: '',
      email: '',
      password: '',
      confirmPassword: 'x',
      acceptTerms: false,
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      for (const issue of result.error.issues) {
        expect(issue.message).toMatch(/^validation\.[a-zA-Z]+$/);
      }
    }
  });
});
