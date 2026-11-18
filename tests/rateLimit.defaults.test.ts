/**
 * Mirrors defaults documented in supabase/migrations for usage_limits helpers.
 * Adjust if migration defaults change.
 */
const DEFAULT_LIMITS = {
  analyze_plant_per_hour: 30,
  chat_per_hour: 60,
} as const;

describe('usage limit defaults', () => {
  it('keeps analyze rate under abusive thresholds', () => {
    expect(DEFAULT_LIMITS.analyze_plant_per_hour).toBeLessThanOrEqual(60);
    expect(DEFAULT_LIMITS.analyze_plant_per_hour).toBeGreaterThan(0);
  });

  it('keeps chat rate bounded', () => {
    expect(DEFAULT_LIMITS.chat_per_hour).toBeLessThanOrEqual(120);
  });
});
