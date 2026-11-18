import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '@/src/schemas/auth';

describe('auth schemas', () => {
  it('accepts a valid login payload', () => {
    const result = loginSchema.safeParse({
      email: 'farmer@example.com',
      password: 'securepass',
    });
    expect(result.success).toBe(true);
  });

  it('rejects short passwords on login', () => {
    const result = loginSchema.safeParse({
      email: 'farmer@example.com',
      password: 'short',
    });
    expect(result.success).toBe(false);
  });

  it('requires matching passwords on register', () => {
    const result = registerSchema.safeParse({
      displayName: 'Ravi',
      email: 'ravi@example.com',
      password: 'securepass',
      confirmPassword: 'different',
    });
    expect(result.success).toBe(false);
  });

  it('accepts forgot-password email', () => {
    expect(forgotPasswordSchema.safeParse({ email: 'a@b.com' }).success).toBe(true);
  });

  it('validates reset password match', () => {
    expect(
      resetPasswordSchema.safeParse({
        password: 'newpassword',
        confirmPassword: 'newpassword',
      }).success,
    ).toBe(true);
  });
});
