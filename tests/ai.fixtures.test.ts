/// <reference types="node" />
import fs from 'node:fs';
import path from 'node:path';
import { analyzePlantResponseSchema } from '@/src/schemas/aiResult';

/** Same fixtures the Edge Function tests use, so app + backend contracts stay in sync. */
const FIXTURES = path.resolve(__dirname, '../supabase/functions/tests/fixtures/ai');
const load = (name: string): unknown => JSON.parse(fs.readFileSync(path.join(FIXTURES, name), 'utf8'));

describe('AI response fixtures against the app schema', () => {
  it.each([
    'healthy.json',
    'possible-issue.json',
    'blurry-inconclusive.json',
    'non-plant.json',
    'multiple-conditions.json',
  ])('accepts %s', (name) => {
    const result = analyzePlantResponseSchema.safeParse(load(name));
    expect(result.success).toBe(true);
  });

  it('rejects an invented status with a confidence claim', () => {
    const result = analyzePlantResponseSchema.safeParse(load('invalid-status-with-confidence.json'));
    expect(result.success).toBe(false);
  });

  it('drops unexpected confidence fields when parsing', () => {
    const parsed = analyzePlantResponseSchema.parse({
      ...(load('possible-issue.json') as object),
      confidence: '93%',
    });
    expect('confidence' in parsed).toBe(false);
  });
});
