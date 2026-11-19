import {
  cropEnglishName,
  CROPS,
  isCropKey,
  TIP_COUNT,
  tipIndexForDate,
} from '@/src/constants/crops';
import { sanitizeSearchTerm, scanSearchFilter } from '@/src/services/scans';
import { cropKeyFromValue, formatDate, validationKey } from '@/src/utils/format';

describe('sanitizeSearchTerm', () => {
  it('keeps ordinary words, including Telugu and Hindi', () => {
    expect(sanitizeSearchTerm('  tomato   leaf ')).toBe('tomato leaf');
    expect(sanitizeSearchTerm('టమాటా')).toBe('టమాటా');
    expect(sanitizeSearchTerm('टमाटर')).toBe('टमाटर');
  });

  it('removes characters with a special meaning in a search filter', () => {
    expect(sanitizeSearchTerm('50%_off')).toBe('50 off');
    expect(sanitizeSearchTerm('a,b(c)d')).toBe('a b c d');
    expect(sanitizeSearchTerm(`x"y'z\\w*:`)).toBe('x y z w');
    expect(sanitizeSearchTerm('%%%')).toBe('');
  });

  it('limits the length', () => {
    expect(sanitizeSearchTerm('a'.repeat(200))).toHaveLength(60);
  });

  it('keeps a period inside a quoted filter so it cannot change the query', () => {
    expect(sanitizeSearchTerm('leaf.spot')).toBe('leaf.spot');
    expect(scanSearchFilter('leaf.spot')).toBe(
      'plant_name.ilike."%leaf.spot%",summary.ilike."%leaf.spot%",crop_type.ilike."%leaf.spot%"',
    );
    expect(scanSearchFilter('a,b.or(id.eq.1)')).toBe(
      'plant_name.ilike."%a b.or id.eq.1%",summary.ilike."%a b.or id.eq.1%",crop_type.ilike."%a b.or id.eq.1%"',
    );
    expect(scanSearchFilter('%%%')).toBeNull();
  });
});

describe('tipIndexForDate', () => {
  it('always points at an existing tip', () => {
    for (let day = 0; day < 400; day++) {
      const index = tipIndexForDate(new Date(2026, 0, 1 + day));
      expect(Number.isInteger(index)).toBe(true);
      expect(index).toBeGreaterThanOrEqual(0);
      expect(index).toBeLessThan(TIP_COUNT);
    }
  });

  it('stays the same during a day and moves on the next day', () => {
    const morning = tipIndexForDate(new Date(2026, 5, 15, 0, 5));
    const night = tipIndexForDate(new Date(2026, 5, 15, 23, 55));
    const tomorrow = tipIndexForDate(new Date(2026, 5, 16, 0, 5));
    expect(night).toBe(morning);
    expect(tomorrow).toBe((morning + 1) % TIP_COUNT);
  });

  it('shows every tip within one week', () => {
    const seen = new Set<number>();
    for (let day = 0; day < TIP_COUNT; day++) seen.add(tipIndexForDate(new Date(2026, 5, 1 + day)));
    expect(seen.size).toBe(TIP_COUNT);
  });

  it('handles dates before 1970', () => {
    const index = tipIndexForDate(new Date(1960, 0, 1));
    expect(index).toBeGreaterThanOrEqual(0);
    expect(index).toBeLessThan(TIP_COUNT);
  });
});

describe('crops', () => {
  it('gives the English name that is sent to the AI', () => {
    expect(cropEnglishName('chili')).toBe('Chilli');
    expect(cropEnglishName('unknown')).toBeUndefined();
    expect(cropEnglishName(null)).toBeUndefined();
  });

  it('recognises crop keys', () => {
    expect(isCropKey('rice')).toBe(true);
    expect(isCropKey('Rice')).toBe(false);
    expect(isCropKey(undefined)).toBe(false);
  });

  it('finds the crop from a stored key or English name', () => {
    expect(cropKeyFromValue('chili')).toBe('chili');
    expect(cropKeyFromValue('Chilli')).toBe('chili');
    expect(cropKeyFromValue(' TOMATO ')).toBe('tomato');
    expect(cropKeyFromValue('Dragon fruit')).toBeNull();
    expect(cropKeyFromValue(null)).toBeNull();
    for (const crop of CROPS) {
      expect(cropKeyFromValue(crop.en)).toBe(crop.key);
    }
  });
});

describe('format helpers', () => {
  it('turns form messages into translation keys', () => {
    expect(validationKey('validation.email')).toBe('validation.email');
    expect(validationKey('errors.sessionExpired')).toBe('errors.sessionExpired');
    expect(validationKey('Too small: expected string to have >=1 characters')).toBe('validation.invalid');
    expect(validationKey(undefined)).toBeUndefined();
  });

  it('formats dates and tolerates missing or invalid values', () => {
    expect(formatDate('2026-06-15', 'en')).toContain('2026');
    expect(formatDate('2026-06-15', 'en')).toContain('15');
    expect(formatDate(null, 'en')).toBe('');
    expect(formatDate('not a date', 'en')).toBe('');
  });
});
