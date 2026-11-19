import { z } from 'zod';

export const ANALYZE_RESPONSE_VERSION = '1.0' as const;

export const assessmentStatusSchema = z.enum([
  'healthy',
  'possible_issue',
  'uncertain',
  'not_a_plant',
]);

export const issueSchema = z.object({
  name: z.string().max(200),
  description: z.string().max(2000),
  severityHint: z.enum(['low', 'medium', 'high', 'unknown']).optional(),
  possibleCauses: z.array(z.string().max(500)).max(10).optional(),
});

/**
 * Mirrors supabase/functions/_shared/schemas.ts. The first eight fields are the
 * required AI scan contract; the optional ones are additive.
 */
export const analyzePlantResponseSchema = z.object({
  schemaVersion: z.literal(ANALYZE_RESPONSE_VERSION),
  plantName: z.string().max(200).nullable(),
  assessmentStatus: assessmentStatusSchema,
  issues: z.array(issueSchema).max(10),
  educationalNotes: z.string().max(4000),
  careSuggestions: z.array(z.string().max(500)).max(15),
  disclaimer: z.string().max(2000),
  sourcesSuggested: z.array(z.string().max(300)).max(10),
  imageQuality: z.enum(['good', 'fair', 'poor', 'unknown']).optional(),
  visibleSymptoms: z.array(z.string().max(500)).max(15).optional(),
  uncertaintyNote: z.string().max(1000).optional(),
  consultExpert: z.boolean().optional(),
});

export type AnalyzePlantResponseParsed = z.infer<typeof analyzePlantResponseSchema>;