import { z } from "npm:zod@3.23.8";

export const ANALYZE_RESPONSE_VERSION = "1.0";

export const assessmentStatusSchema = z.enum([
  "healthy",
  "possible_issue",
  "uncertain",
  "not_a_plant",
]);

/** Languages the app can ask the AI to answer in. */
export const SUPPORTED_LOCALES = ["en", "te", "hi"] as const;
export const localeSchema = z.enum(SUPPORTED_LOCALES);
export type Locale = z.infer<typeof localeSchema>;

/** Photos of the same plant sent with the main one. */
export const MAX_EXTRA_PHOTOS = 2;

export const analyzePlantRequestSchema = z.object({
  storagePath: z.string().min(3).max(512),
  additionalPaths: z.array(z.string().min(3).max(512)).max(MAX_EXTRA_PHOTOS).optional(),
  scanId: z.string().uuid().optional(),
  plantId: z.string().uuid().optional(),
  userNotes: z.string().max(2000).optional(),
  cropType: z.string().max(60).optional(),
  locale: localeSchema.optional(),
});

export const issueSchema = z.object({
  name: z.string().max(200),
  description: z.string().max(2000),
  severityHint: z.enum(["low", "medium", "high", "unknown"]).optional(),
  possibleCauses: z.array(z.string().max(500)).max(10).optional(),
});

/**
 * The eight required fields are the AI scan contract (AGENTS.md).
 * The optional fields below them are additive: results saved before they
 * existed still validate.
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
  imageQuality: z.enum(["good", "fair", "poor", "unknown"]).optional(),
  visibleSymptoms: z.array(z.string().max(500)).max(15).optional(),
  uncertaintyNote: z.string().max(1000).optional(),
  consultExpert: z.boolean().optional(),
});

export type AnalyzePlantResponse = z.infer<typeof analyzePlantResponseSchema>;

export const agriculturalAssistantRequestSchema = z.object({
  conversationId: z.string().uuid().optional(),
  message: z.string().min(1).max(4000),
  locale: localeSchema.optional(),
  plantContext: z
    .object({
      plantName: z.string().max(200).optional(),
      crop: z.string().max(100).optional(),
    })
    .optional(),
});

export const translateScanRequestSchema = z.object({
  scanId: z.string().uuid(),
  locale: localeSchema,
});

export const deleteScanRequestSchema = z.object({
  scanId: z.string().uuid(),
});

export const deleteAccountRequestSchema = z.object({
  confirm: z.literal(true),
});
