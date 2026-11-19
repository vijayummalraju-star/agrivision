import { isValidPastDate, plantSchema } from '@/src/schemas/plant';

const TODAY = new Date(2026, 5, 15, 10, 0, 0); // 15 June 2026, local time

describe('isValidPastDate', () => {
  it('accepts today and earlier dates', () => {
    expect(isValidPastDate('2026-06-15', TODAY)).toBe(true);
    expect(isValidPastDate('2026-06-14', TODAY)).toBe(true);
    expect(isValidPastDate('2024-02-29', TODAY)).toBe(true);
    expect(isValidPastDate('1999-12-31', TODAY)).toBe(true);
  });

  it('rejects future dates', () => {
    expect(isValidPastDate('2026-06-16', TODAY)).toBe(false);
    expect(isValidPastDate('2027-01-01', TODAY)).toBe(false);
  });

  it('rejects dates that do not exist', () => {
    expect(isValidPastDate('2025-02-29', TODAY)).toBe(false);
    expect(isValidPastDate('2025-02-30', TODAY)).toBe(false);
    expect(isValidPastDate('2025-13-01', TODAY)).toBe(false);
    expect(isValidPastDate('2025-00-10', TODAY)).toBe(false);
    expect(isValidPastDate('2025-04-31', TODAY)).toBe(false);
  });

  it('rejects other formats', () => {
    for (const value of ['15-06-2025', '2025/06/15', '2025-6-5', '20250615', 'yesterday', '', ' 2025-06-15']) {
      expect(isValidPastDate(value, TODAY)).toBe(false);
    }
  });
});

describe('plantSchema', () => {
  it('needs only a name', () => {
    const result = plantSchema.safeParse({ name: '  Tomato bed 1  ' });
    expect(result.success).toBe(true);
    expect(result.success && result.data.name).toBe('Tomato bed 1');
  });

  it('rejects an empty name with a translatable message', () => {
    const result = plantSchema.safeParse({ name: '   ' });
    expect(result.success).toBe(false);
    expect(!result.success && result.error.issues[0].message).toBe('validation.plantNameRequired');
  });

  it('allows an empty planting date and rejects a wrong one', () => {
    expect(plantSchema.safeParse({ name: 'Rice', plantingDate: '' }).success).toBe(true);
    expect(plantSchema.safeParse({ name: 'Rice', plantingDate: '2020-01-31' }).success).toBe(true);
    const result = plantSchema.safeParse({ name: 'Rice', plantingDate: '31-01-2020' });
    expect(result.success).toBe(false);
    expect(!result.success && result.error.issues[0].message).toBe('validation.dateFormat');
  });

  it('limits the length of the name and notes', () => {
    expect(plantSchema.safeParse({ name: 'p'.repeat(121) }).success).toBe(false);
    expect(plantSchema.safeParse({ name: 'Rice', notes: 'n'.repeat(2001) }).success).toBe(false);
  });
});
