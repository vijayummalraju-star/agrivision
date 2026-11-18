import { analyzePlantResponseSchema } from '@/src/schemas/aiResult';
import { EDUCATIONAL_DISCLAIMER } from '@/src/constants/disclaimer';

describe('analyzePlantResponseSchema', () => {
  const valid = {
    schemaVersion: '1.0' as const,
    plantName: 'Tomato',
    assessmentStatus: 'possible_issue' as const,
    issues: [
      {
        name: 'Early blight pattern',
        description: 'Concentric rings on older leaves',
        severityHint: 'medium' as const,
      },
    ],
    educationalNotes: 'Compare with extension photos before treating.',
    careSuggestions: ['Improve airflow', 'Avoid wet foliage overnight'],
    disclaimer: EDUCATIONAL_DISCLAIMER,
    sourcesSuggested: ['Local agricultural extension office'],
  };

  it('accepts a complete educational analysis payload', () => {
    expect(analyzePlantResponseSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects unknown assessment statuses', () => {
    const result = analyzePlantResponseSchema.safeParse({
      ...valid,
      assessmentStatus: 'diseased',
    });
    expect(result.success).toBe(false);
  });

  it('rejects wrong schema versions', () => {
    const result = analyzePlantResponseSchema.safeParse({
      ...valid,
      schemaVersion: '2.0',
    });
    expect(result.success).toBe(false);
  });

  it('does not require a confidence percentage field', () => {
    const parsed = analyzePlantResponseSchema.parse(valid);
    expect('confidence' in parsed).toBe(false);
    expect('confidencePercent' in parsed).toBe(false);
  });
});
